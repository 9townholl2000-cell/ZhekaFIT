import { createContext, useContext } from 'react';

// Открыть форму записи из любого места страницы: openBooking({ type, scheduleId, ... })
export const BookingContext = createContext(() => {});
export const useBooking = () => useContext(BookingContext);
