import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createCache } from '../src/cache.js';
import { normalizePhone } from '../src/validation.js';

// Подменяем базу данных простым объектом, чтобы тесты не ходили в сеть
function fakeDb() {
  const calls = { from: 0, rpc: [] };
  const rows = { zones: [{ id: 1, slug: 'gym', name: 'Тренажёрный зал' }] };
  return {
    calls,
    from(table) {
      calls.from += 1;
      const q = {
        select: () => q,
        order: () => q,
        then: (resolve) => resolve({ data: rows[table] ?? [], error: null }),
      };
      return q;
    },
    async rpc(name, args) {
      calls.rpc.push({ name, args });
      if (name === 'create_booking') return { data: [{ code: 'ABC123', booking_id: 'x' }], error: null };
      if (name === 'find_booking') return { data: [], error: null };
      return { data: [], error: null };
    },
  };
}

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

test('нормализация телефона', () => {
  assert.equal(normalizePhone('8 (999) 123-45-67'), '+79991234567');
  assert.equal(normalizePhone('+7 999 123 45 67'), '+79991234567');
  assert.equal(normalizePhone('123'), null);
});

test('GET /api/health', async () => {
  const app = createApp({ db: fakeDb(), cache: createCache(1000), logger: false });
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('справочники кэшируются', async () => {
  const db = fakeDb();
  const app = createApp({ db, cache: createCache(60_000), logger: false });
  const first = await request(app).get('/api/zones');
  const second = await request(app).get('/api/zones');
  assert.equal(first.headers['x-cache'], 'MISS');
  assert.equal(second.headers['x-cache'], 'HIT');
  assert.equal(db.calls.from, 1);
});

test('заявка на пробную тренировку создаётся', async () => {
  const db = fakeDb();
  const app = createApp({ db, cache: createCache(1000), logger: false });
  const res = await request(app).post('/api/bookings').send({
    fullName: 'Иван Петров',
    phone: '8 999 123-45-67',
    type: 'trial',
    preferredDate: tomorrow(),
    consent: true,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.code, 'ABC123');
  assert.equal(db.calls.rpc[0].args.p_phone, '+79991234567');
});

test('заявка без телефона отклоняется', async () => {
  const app = createApp({ db: fakeDb(), cache: createCache(1000), logger: false });
  const res = await request(app).post('/api/bookings').send({
    fullName: 'Иван', type: 'group', preferredDate: tomorrow(), consent: true,
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.fields.phone);
});

test('групповая запись без занятия отклоняется', async () => {
  const app = createApp({ db: fakeDb(), cache: createCache(1000), logger: false });
  const res = await request(app).post('/api/bookings').send({
    fullName: 'Иван', phone: '+79991234567', type: 'group', preferredDate: tomorrow(), consent: true,
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.fields.scheduleId);
});

test('неизвестный маршрут API отдаёт 404', async () => {
  const app = createApp({ db: fakeDb(), cache: createCache(1000), logger: false });
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
});
