import { z } from 'zod';

import { cities } from '../services/alerts.service.ts';

export const emergencyInput = z.strictObject({
  description: z.string().trim().min(1).max(2000),
  inputMethod: z.enum(['voice', 'text', 'category']),
  city: z.string().max(100).optional(),
  county: z.string().max(100).optional(),
});

export const updatesQuery = z.object({
  since: z.string().regex(/^\d{1,9}$/).transform(Number),
});

export const alertsQuery = z.object({ city: z.enum(cities) });
