import { useEffect, useState } from 'react';
import { useBooking } from '../lib/booking';

const LINKS = [
  ['#memberships', 'Абонементы'],
  ['#trainings', 'Тренировки'],
  ['#zones', 'Зоны'],
  ['#trainers', 'Тренеры'],
  ['#schedule', 'Расписание'],
];

export function Header() {
  const openBooking = useBooking();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', open);
  }, [open]);

  return (
    <header className={`header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="container header__inner">
        <a href="#top" className="logo" aria-label="ZhekaFit, на главную">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="var(--cobalt)" />
            <rect x="5" y="14" width="22" height="4" rx="2" fill="#fff" />
            <rect x="7" y="8" width="4" height="16" rx="1.5" fill="var(--plate-red)" />
            <rect x="21" y="8" width="4" height="16" rx="1.5" fill="var(--plate-red)" />
          </svg>
          <span>ZhekaFit</span>
        </a>

        <nav id="main-nav" className={`nav${open ? ' is-open' : ''}`} aria-label="Основное меню">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          <a href="#check" onClick={() => setOpen(false)}>
            Моя заявка
          </a>
        </nav>

        <div className="header__actions">
          <a className="header__phone" href="tel:+74951234567">
            +7 495 123-45-67
          </a>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              setOpen(false);
              openBooking({ type: 'trial' });
            }}
          >
            Пробная тренировка
          </button>
          <button
            type="button"
            className="burger"
            aria-expanded={open}
            aria-controls="main-nav"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
