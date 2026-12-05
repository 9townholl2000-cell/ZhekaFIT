import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { catalogRouter } from './routes/catalog.js';
import { bookingsRouter } from './routes/bookings.js';

export function createApp({ db, cache, logger = true }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // запросы приходят через nginx
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  if (logger) app.use(morgan(':method :url :status :response-time ms'));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
  });

  app.use('/api', catalogRouter({ db, cache }));
  app.use('/api/bookings', bookingsRouter({ db }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Некорректный JSON' });
    }
    if (err.name === 'AbortError') {
      console.error('[api] Timeout', err.message);
      return res.status(503).json({ error: 'База данных недоступна. Попробуйте позже' });
    }
    console.error('[api]', err.message || err);
    res.status(500).json({ error: 'Сервер временно недоступен. Попробуйте позже' });
  });

  return app;
}
