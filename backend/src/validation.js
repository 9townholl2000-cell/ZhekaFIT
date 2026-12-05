import { z } from 'zod';

// Приводим телефон к виду +7XXXXXXXXXX
export function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) return `+7${digits.slice(1)}`;
  if (digits.length === 10) return `+7${digits}`;
  return null;
}

const phone = z
  .string({ error: 'Укажите телефон' })
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Телефон должен содержать 10 цифр после +7' });
      return z.NEVER;
    }
    return normalized;
  });

const isoDate = z
  .string({ error: 'Выберите дату' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата в формате ГГГГ-ММ-ДД')
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Такой даты не существует');

const smallId = z.coerce.number().int().positive().max(32767);

export const bookingSchema = z
  .object({
    fullName: z.string({ error: 'Укажите имя' }).trim().min(2, 'Имя слишком короткое').max(100),
    phone,
    email: z.string().trim().email('Проверьте email').optional().or(z.literal('')),
    type: z.enum(['trial', 'group', 'personal', 'membership'], { error: 'Неизвестный тип записи' }),
    preferredDate: isoDate,
    scheduleId: z.coerce.number().int().positive().optional().nullable(),
    trainerId: smallId.optional().nullable(),
    membershipId: smallId.optional().nullable(),
    comment: z.string().trim().max(500, 'Комментарий до 500 символов').optional(),
    consent: z.literal(true, { error: 'Нужно согласие на обработку данных' }),
  })
  .superRefine((data, ctx) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const date = new Date(`${data.preferredDate}T00:00:00`);
    if (date < new Date(today.getTime() - 86400000)) {
      ctx.addIssue({ code: 'custom', path: ['preferredDate'], message: 'Выберите сегодняшнюю или будущую дату' });
    }
    const max = new Date(today);
    max.setDate(max.getDate() + 62);
    if (date > max) {
      ctx.addIssue({ code: 'custom', path: ['preferredDate'], message: 'Записаться можно не дальше чем на 2 месяца вперёд' });
    }
    if (data.type === 'group' && !data.scheduleId) {
      ctx.addIssue({ code: 'custom', path: ['scheduleId'], message: 'Выберите занятие из расписания' });
    }
    if (data.type === 'personal' && !data.trainerId) {
      ctx.addIssue({ code: 'custom', path: ['trainerId'], message: 'Выберите тренера' });
    }
    if (data.type === 'membership' && !data.membershipId) {
      ctx.addIssue({ code: 'custom', path: ['membershipId'], message: 'Выберите абонемент' });
    }
  });

export const lookupSchema = z.object({
  code: z.string().trim().regex(/^[A-Za-z0-9]{6}$/, 'Код заявки состоит из 6 символов'),
  phone,
});

export function formatZodError(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fields[key]) fields[key] = issue.message;
  }
  return { error: 'Проверьте поля формы', fields };
}
