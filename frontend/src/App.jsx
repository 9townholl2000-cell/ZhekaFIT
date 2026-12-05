import { useCallback, useState } from 'react';
import { BookingContext } from './lib/booking';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Memberships } from './components/Memberships';
import { Trainings } from './components/Trainings';
import { Zones } from './components/Zones';
import { Trainers } from './components/Trainers';
import { Schedule } from './components/Schedule';
import { BookingCheck } from './components/BookingCheck';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { BookingModal } from './components/BookingModal';

export default function App() {
  const [booking, setBooking] = useState(null);
  const openBooking = useCallback((preset = {}) => setBooking({ ...preset, key: Date.now() }), []);
  const close = useCallback(() => setBooking(null), []);

  return (
    <BookingContext.Provider value={openBooking}>
      <a className="skip-link" href="#main">
        Перейти к содержимому
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Memberships />
        <Trainings />
        <Zones />
        <Trainers />
        <Schedule />
        <BookingCheck />
        <Faq />
      </main>
      <Footer />
      {booking && <BookingModal key={booking.key} preset={booking} onClose={close} />}
    </BookingContext.Provider>
  );
}
