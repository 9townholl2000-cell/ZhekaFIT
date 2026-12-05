import { useState } from 'react';
import { api } from '../lib/api';
import { formatPhoneInput, humanDate } from '../lib/format';

const STATUS = {
  new: 'Новая, ждёт звонка администратора',
  confirmed: 'Подтверждена',
  cancelled: 'Отменена',
  done: 'Состоялась',
};

const TYPE = { trial: 'Пробная тренировка', group: 'Групповая тренировка', personal: 'Персональная тренировка', membership: 'Абонемент' };

export function BookingCheck() {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (code.trim().length !== 6 || phone.replace(/\D/g, '').length !== 11) {
      setError('Введите код из 6 символов и телефон, указанный в заявке');
      return;
    }
    setBusy(true);
    try {
      setResult(await api.findBooking(code.trim(), phone));
    } catch (err) {
      setError(Object.values(err.fields || {})[0] || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section section--ink" id="check" aria-labelledby="check-title">
      <div className="container check">
        <div>
          <h2 id="check-title">Моя заявка</h2>
          <p>Проверьте статус записи по коду из подтверждения и номеру телефона.</p>
        </div>
        <form className="check__form" onSubmit={submit} noValidate>
          <label>
            <span>Код заявки</span>
            <input value={code} maxLength={6} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A1B2C3" />
          </label>
          <label>
            <span>Телефон</span>
            <input type="tel" value={phone} onChange={(e) => setPhone(formatPhoneInput(e.target.value))} placeholder="+7 (999) 123-45-67" />
          </label>
          <button className="btn btn--light" type="submit" disabled={busy}>
            {busy ? 'Ищем…' : 'Проверить статус'}
          </button>
          <div className="check__result" aria-live="polite">
            {error && <p className="check__error">{error}</p>}
            {result && (
              <p>
                <strong>{TYPE[result.type]}</strong>: {result.title}, {humanDate(new Date(`${result.preferred_date}T00:00:00`))}.
                <br />
                Статус: {STATUS[result.status]}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
