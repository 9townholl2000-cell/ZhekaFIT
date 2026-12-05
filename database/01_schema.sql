-- ZhekaFit: схема базы данных (PostgreSQL / Supabase)

-- Зоны клуба
create table public.zones (
  id           smallserial primary key,
  slug         text not null unique,
  name         text not null,
  description  text not null,
  area_m2      integer not null check (area_m2 > 0),
  floor        smallint not null default 1,
  features     text[] not null default '{}',
  plan_x       smallint not null,  -- координаты на схеме клуба (сетка 12x8)
  plan_y       smallint not null,
  plan_w       smallint not null,
  plan_h       smallint not null
);

-- Тренеры
create table public.trainers (
  id               smallserial primary key,
  full_name        text not null,
  specialization   text not null,
  experience_years smallint not null check (experience_years >= 0),
  bio              text not null,
  certificates     text[] not null default '{}',
  rating           numeric(2,1) not null default 5.0 check (rating between 0 and 5),
  personal_price   integer not null check (personal_price > 0),  -- цена персональной тренировки, ₽
  zone_id          smallint references public.zones(id) on delete set null,
  is_active        boolean not null default true
);

-- Абонементы
create table public.memberships (
  id              smallserial primary key,
  slug            text not null unique,
  name            text not null,
  tagline         text not null,
  description     text not null,
  duration_months smallint not null check (duration_months > 0),
  price           integer not null check (price > 0),       -- полная стоимость, ₽
  access_hours    text not null,                             -- например «07:00–23:00»
  freeze_days     smallint not null default 0,
  guest_visits    smallint not null default 0,
  personal_sessions smallint not null default 0,
  features        text[] not null default '{}',
  is_popular      boolean not null default false,
  sort_order      smallint not null default 0
);

-- Какие зоны входят в абонемент (многие-ко-многим)
create table public.membership_zones (
  membership_id smallint not null references public.memberships(id) on delete cascade,
  zone_id       smallint not null references public.zones(id) on delete cascade,
  primary key (membership_id, zone_id)
);

-- Виды групповых тренировок
create table public.group_classes (
  id               smallserial primary key,
  slug             text not null unique,
  title            text not null,
  description      text not null,
  intensity        smallint not null check (intensity between 1 and 4),
  duration_min     smallint not null check (duration_min > 0),
  max_participants smallint not null check (max_participants > 0),
  zone_id          smallint not null references public.zones(id)
);

-- Расписание групповых тренировок на неделю
create table public.schedule (
  id          serial primary key,
  class_id    smallint not null references public.group_classes(id) on delete cascade,
  trainer_id  smallint not null references public.trainers(id),
  day_of_week smallint not null check (day_of_week between 1 and 7), -- 1 = понедельник
  start_time  time not null,
  unique (trainer_id, day_of_week, start_time)
);

-- Клиенты (создаются при первой заявке)
create table public.clients (
  id         uuid primary key default gen_random_uuid(),
  full_name  text not null check (char_length(full_name) between 2 and 100),
  phone      text not null unique check (phone ~ '^\+7\d{10}$'),
  email      text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);

-- Заявки и записи
create type public.booking_type as enum ('trial', 'group', 'personal', 'membership');
create type public.booking_status as enum ('new', 'confirmed', 'cancelled', 'done');

create table public.bookings (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique default upper(substr(md5(random()::text), 1, 6)),
  client_id      uuid not null references public.clients(id) on delete cascade,
  type           public.booking_type not null,
  status         public.booking_status not null default 'new',
  schedule_id    integer references public.schedule(id) on delete set null,
  trainer_id     smallint references public.trainers(id) on delete set null,
  membership_id  smallint references public.memberships(id) on delete set null,
  preferred_date date not null,
  comment        text check (comment is null or char_length(comment) <= 500),
  created_at     timestamptz not null default now(),
  constraint booking_target check (
    (type = 'group'      and schedule_id   is not null) or
    (type = 'personal'   and trainer_id    is not null) or
    (type = 'membership' and membership_id is not null) or
    (type = 'trial')
  )
);

create index bookings_client_idx   on public.bookings(client_id);
create index bookings_schedule_idx on public.bookings(schedule_id, preferred_date);
create index schedule_day_idx      on public.schedule(day_of_week, start_time);
create index trainers_zone_idx     on public.trainers(zone_id);
create index group_classes_zone_idx on public.group_classes(zone_id);
create index membership_zones_zone_idx on public.membership_zones(zone_id);
create index schedule_class_idx    on public.schedule(class_id);
create index bookings_trainer_idx  on public.bookings(trainer_id);
create index bookings_membership_idx on public.bookings(membership_id);

-- Представление: расписание вместе с названиями занятий, зон и тренеров
create view public.schedule_view with (security_invoker = true) as
select s.id,
       s.day_of_week,
       to_char(s.start_time, 'HH24:MI') as start_time,
       c.slug as class_slug,
       c.title,
       c.intensity,
       c.duration_min,
       c.max_participants,
       z.slug as zone_slug,
       z.name as zone_name,
       t.id as trainer_id,
       t.full_name as trainer_name
from public.schedule s
join public.group_classes c on c.id = s.class_id
join public.zones z on z.id = c.zone_id
join public.trainers t on t.id = s.trainer_id;

-- Создание заявки одной транзакцией: находит или создаёт клиента и добавляет запись.
create or replace function public.create_booking(
  p_full_name text,
  p_phone text,
  p_email text,
  p_type public.booking_type,
  p_preferred_date date,
  p_schedule_id integer default null,
  p_trainer_id smallint default null,
  p_membership_id smallint default null,
  p_comment text default null
) returns table (code text, booking_id uuid)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_client uuid;
  v_taken integer;
  v_limit integer;
  v_dow smallint;
begin
  if p_preferred_date < (now() at time zone 'Europe/Moscow')::date
     or p_preferred_date > (now() at time zone 'Europe/Moscow')::date + 60 then
    raise exception 'Выберите дату в пределах ближайших 60 дней' using errcode = '22023';
  end if;

  if p_type = 'group' then
    -- блокируем строку занятия, чтобы две заявки одновременно не заняли последнее место
    perform 1 from schedule where id = p_schedule_id for update;
    select c.max_participants, s.day_of_week into v_limit, v_dow
    from schedule s join group_classes c on c.id = s.class_id
    where s.id = p_schedule_id;
    if v_limit is null then
      raise exception 'Занятие не найдено' using errcode = 'P0002';
    end if;
    if extract(isodow from p_preferred_date) <> v_dow then
      raise exception 'Это занятие проходит в другой день недели' using errcode = '22023';
    end if;
    select count(*) into v_taken from bookings
    where schedule_id = p_schedule_id and preferred_date = p_preferred_date and status <> 'cancelled';
    if v_taken >= v_limit then
      raise exception 'На это занятие мест больше нет' using errcode = '23514';
    end if;
  end if;

  if p_type = 'trial' and exists (
    select 1 from bookings b join clients cl on cl.id = b.client_id
    where cl.phone = p_phone and b.type = 'trial' and b.status <> 'cancelled'
  ) then
    raise exception 'Пробная тренировка на этот номер уже оформлена' using errcode = '23505';
  end if;

  insert into clients (full_name, phone, email)
  values (p_full_name, p_phone, nullif(p_email, ''))
  on conflict (phone) do update
    set full_name = excluded.full_name,
        email = coalesce(excluded.email, clients.email)
  returning id into v_client;

  return query
  insert into bookings (client_id, type, schedule_id, trainer_id, membership_id, preferred_date, comment)
  values (v_client, p_type, p_schedule_id, p_trainer_id, p_membership_id, p_preferred_date, nullif(p_comment, ''))
  returning bookings.code, bookings.id;
end;
$$;

-- Проверка статуса заявки по коду и телефону
create or replace function public.find_booking(p_code text, p_phone text)
returns table (code text, type public.booking_type, status public.booking_status,
               preferred_date date, title text, created_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select b.code, b.type, b.status, b.preferred_date,
         coalesce(gc.title, t.full_name, m.name, 'Пробная тренировка') as title,
         b.created_at
  from bookings b
  join clients cl on cl.id = b.client_id
  left join schedule s on s.id = b.schedule_id
  left join group_classes gc on gc.id = s.class_id
  left join trainers t on t.id = b.trainer_id
  left join memberships m on m.id = b.membership_id
  where b.code = upper(p_code) and cl.phone = p_phone;
$$;

-- Количество занятых мест на конкретную дату
create or replace function public.schedule_load(p_date date)
returns table (schedule_id integer, taken integer)
language sql
security definer
set search_path = public
as $$
  select schedule_id, count(*)::int from bookings
  where preferred_date = p_date and status <> 'cancelled' and schedule_id is not null
  group by schedule_id;
$$;

-- Безопасность (Row Level Security)
alter table public.zones            enable row level security;
alter table public.trainers         enable row level security;
alter table public.memberships      enable row level security;
alter table public.membership_zones enable row level security;
alter table public.group_classes    enable row level security;
alter table public.schedule         enable row level security;
alter table public.clients          enable row level security;
alter table public.bookings         enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.zones, public.trainers, public.memberships, public.membership_zones,
  public.group_classes, public.schedule, public.schedule_view to anon, authenticated;

-- Справочники доступны на чтение всем
create policy "zones are public"            on public.zones            for select to anon, authenticated using (true);
create policy "trainers are public"         on public.trainers         for select to anon, authenticated using (is_active);
create policy "memberships are public"      on public.memberships      for select to anon, authenticated using (true);
create policy "membership zones are public" on public.membership_zones for select to anon, authenticated using (true);
create policy "classes are public"          on public.group_classes    for select to anon, authenticated using (true);
create policy "schedule is public"          on public.schedule         for select to anon, authenticated using (true);
-- clients и bookings: прямого доступа нет, только через функции create_booking / find_booking
revoke all on public.clients, public.bookings from anon, authenticated;

revoke all on function public.create_booking from public;
revoke all on function public.find_booking  from public;
revoke all on function public.schedule_load from public;
grant execute on function public.create_booking to anon, authenticated;
grant execute on function public.find_booking  to anon, authenticated;
grant execute on function public.schedule_load to anon, authenticated;
