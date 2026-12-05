import { Router } from 'express';

// Справочники: зоны, тренеры, абонементы, тренировки, расписание
export function catalogRouter({ db, cache }) {
  const router = Router();

  const cached = (key, loader) => async (req, res, next) => {
    try {
      const { value, cached: hit } = await cache.wrap(key, loader);
      res.set('Cache-Control', 'public, max-age=60');
      res.set('X-Cache', hit ? 'HIT' : 'MISS');
      res.json(value);
    } catch (err) {
      next(err);
    }
  };

  const select = async (query) => {
    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  router.get(
    '/zones',
    cached('zones', () => select(db.from('zones').select('*').order('id'))),
  );

  router.get(
    '/trainers',
    cached('trainers', () =>
      select(db.from('trainers').select('*, zone:zones(slug, name)').order('id')),
    ),
  );

  router.get(
    '/memberships',
    cached('memberships', async () => {
      const rows = await select(
        db.from('memberships').select('*, zones:membership_zones(zone:zones(slug, name))').order('sort_order'),
      );
      return rows.map(({ zones, ...m }) => ({ ...m, zones: zones.map((z) => z.zone) }));
    }),
  );

  router.get(
    '/classes',
    cached('classes', () =>
      select(db.from('group_classes').select('*, zone:zones(slug, name)').order('intensity').order('title')),
    ),
  );

  router.get(
    '/schedule',
    cached('schedule', () =>
      select(db.from('schedule_view').select('*').order('day_of_week').order('start_time')),
    ),
  );

  // Занятые места на конкретную дату (не кэшируем: меняется после каждой записи)
  router.get('/schedule/load', async (req, res, next) => {
    try {
      const date = String(req.query.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ error: 'Параметр date в формате ГГГГ-ММ-ДД' });
      }
      const { data, error } = await db.rpc('schedule_load', { p_date: date });
      if (error) throw error;
      res.set('Cache-Control', 'no-store');
      res.json(Object.fromEntries(data.map((r) => [r.schedule_id, r.taken])));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
