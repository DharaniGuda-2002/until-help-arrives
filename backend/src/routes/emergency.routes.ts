import type { FastifyInstance } from 'fastify';

import { InterpretationError, type Interpret } from '../services/claude.service.ts';
import { emergencyInput } from '../validators/request.validator.ts';

export function emergencyRoutes(app: FastifyInstance, interpret: Interpret) {
  app.post(
    '/api/v1/emergency/interpret',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const input = emergencyInput.safeParse(request.body);
      if (!input.success) return reply.code(400).send({ error: 'invalid_request' });
      try {
        return await interpret(input.data.description);
      } catch (error) {
        // Other errors may contain user text, so only this one's message is logged.
        const reason = error instanceof InterpretationError ? error.message : 'unexpected error';
        request.log.warn({ reason }, 'interpretation failed');
        return reply.code(503).send({ error: 'interpretation_unavailable' });
      }
    },
  );
}
