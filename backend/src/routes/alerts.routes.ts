import type { FastifyInstance } from 'fastify';

import { AlertsError, type GetAlerts } from '../services/alerts.service.ts';
import { alertsQuery } from '../validators/request.validator.ts';

export function alertsRoutes(app: FastifyInstance, getAlerts: GetAlerts) {
  app.get(
    '/api/v1/alerts',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const query = alertsQuery.safeParse(request.query);
      if (!query.success) return reply.code(400).send({ error: 'invalid_request' });
      try {
        return { alerts: await getAlerts(query.data.city) };
      } catch (error) {
        const reason = error instanceof AlertsError ? error.message : 'unexpected error';
        request.log.warn({ reason }, 'alerts failed');
        return reply.code(503).send({ error: 'alerts_unavailable' });
      }
    },
  );
}
