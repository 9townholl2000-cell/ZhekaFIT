export const DAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
export const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export const INTENSITY = {
  1: { label: 'Лёгкая', color: 'var(--plate-green)' },
  2: { label: 'Умеренная', color: 'var(--plate-yellow)' },
  3: { label: 'Высокая', color: 'var(--plate-blue)' },
  4: { label: 'Максимальная', color: 'var(--plate-red)' },
};

export const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;

export function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// День недели по ISO: 1 = понедельник
export const isoDay = (date = new Date()) => ((date.getDay() + 6) % 7) + 1;

export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Ближайшая дата (начиная с сегодня), которая приходится на нужный день недели
export function nextDateForDay(day, from = new Date()) {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  const diff = (day - isoDay(d) + 7) % 7;
  d.setDate(d.getDate() + diff);
  return d;
}

export const humanDate = (date) =>
  new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' }).format(date);

export function initials(name) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
}

export function formatPhoneInput(value) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('8') || digits.startsWith('7')) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  const parts = ['+7'];
  if (digits.length) parts.push(` (${digits.slice(0, 3)}`);
  if (digits.length >= 3) parts[1] += ')';
  if (digits.length > 3) parts.push(` ${digits.slice(3, 6)}`);
  if (digits.length > 6) parts.push(`-${digits.slice(6, 8)}`);
  if (digits.length > 8) parts.push(`-${digits.slice(8, 10)}`);
  return parts.join('');
}
