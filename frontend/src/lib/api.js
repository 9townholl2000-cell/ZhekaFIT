const BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз', 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error || 'Что-то пошло не так', res.status, body.fields);
  return body;
}

export const api = {
  zones: () => request('/zones'),
  trainers: () => request('/trainers'),
  memberships: () => request('/memberships'),
  classes: () => request('/classes'),
  schedule: () => request('/schedule'),
  scheduleLoad: (date) => request(`/schedule/load?date=${date}`),
  createBooking: (data) => request('/bookings', { method: 'POST', body: JSON.stringify(data) }),
  findBooking: (code, phone) => request(`/bookings/${encodeURIComponent(code)}?phone=${encodeURIComponent(phone)}`),
};
