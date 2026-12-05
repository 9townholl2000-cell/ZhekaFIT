import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { bookingSchema, lookupSchema, formatZodError } from '../validation.js';

const DB_ERRORS = {
  P0002: 404,
  22023: 400,
  23514: 409,
  23505: 409,
  23503: 404, // нет такого тренера или абонемента
  22003: 400,
};

export function bookingsRouter({ db }) {
  const router = Router();

  const limiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Слишком много заявок. Попробуйте через 10 минут' },
  });

  router.post('/', limiter, async (req, res, next) => {
    const parsed = bookingSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json(formatZodError(parsed.error));
    const b = parsed.data;
    try {
      const { data, error } = await db.rpc('create_booking', {
        p_full_name: b.fullName,
        p_phone: b.phone,
        p_email: b.email || null,
        p_type: b.type,
        p_preferred_date: b.preferredDate,
        p_schedule_id: b.type === 'group' ? b.scheduleId : null,
        p_trainer_id: b.type === 'personal' ? b.trainerId : null,
        p_membership_id: b.type === 'membership' ? b.membershipId : null,
        p_comment: b.comment || null,
      });
      if (error) {
        const status = DB_ERRORS[error.code];
        if (status) return res.status(status).json({ error: error.message });
        throw error;
      }
      const row = Array.isArray(data) ? data[0] : data;
      res.status(201).json({ code: row.code, message: 'Заявка принята. Администратор позвонит в течение часа.' });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:code', async (req, res, next) => {
    const parsed = lookupSchema.safeParse({ code: req.params.code, phone: req.query.phone });
    if (!parsed.success) return res.status(400).json(formatZodError(parsed.error));
    try {
      const { data, error } = await db.rpc('find_booking', {
        p_code: parsed.data.code.toUpperCase(),
        p_phone: parsed.data.phone,
      });
      if (error) throw error;
      if (!data?.length) return res.status(404).json({ error: 'Заявка с таким кодом и телефоном не найдена' });
      res.set('Cache-Control', 'no-store');
      res.json(data[0]);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
