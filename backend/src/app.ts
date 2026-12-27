import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyError, type FastifyLoggerOptions } from 'fastify';

import type { PublishedRelease } from './repositories/release.repository.ts';
import { alertsRoutes } from './routes/alerts.routes.ts';
import { emergencyRoutes } from './routes/emergency.routes.ts';
import { knowledgeRoutes } from './routes/knowledge.routes.ts';
import type { GetAlerts } from './services/alerts.service.ts';
import type { Interpret } from './services/claude.service.ts';

interface AppOptions {
  interpret: Interpret;
  release: PublishedRelease;
  getAlerts: GetAlerts;
  logger?: FastifyLoggerOptions & { stream?: NodeJS.WritableStream };
}

const errorNames: Record<number, string> = {
  413: 'request_too_large',
  429: 'too_many_requests',
};

export async function buildApp({ interpret, release, getAlerts, logger }: AppOptions) {
  const app = Fastify({
    bodyLimit: 16 * 1024,
    // Cloud Run adds the caller's address as the last X-Forwarded-For entry. Earlier ones can be faked.
    trustProxy: (_address, hop) => hop === 0,
    logger: logger && {
      ...logger,
      // Never log bodies, query strings or IP addresses.
      serializers: {
        req: (request) => ({ method: request.method, route: request.routeOptions?.url }),
        err: (error) => ({ type: error.name, message: '', stack: '' }),
      },
    },
  });

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error({ type: error.name }, 'request failed');
    const name = errorNames[status] ?? (status < 500 ? 'invalid_request' : 'internal_error');
    return reply.code(status).send({ error: name });
  });
  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: 'not_found' }));

  await app.register(rateLimit, { global: false });
  app.get('/api/v1/health', () => ({ status: 'ok' }));
  emergencyRoutes(app, interpret);
  knowledgeRoutes(app, release);
  alertsRoutes(app, getAlerts);
  return app;
}
