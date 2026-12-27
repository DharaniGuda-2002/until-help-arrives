import type { FastifyInstance } from 'fastify';

import type { PublishedRelease } from '../repositories/release.repository.ts';
import { updatesQuery } from '../validators/request.validator.ts';

const config = { rateLimit: { max: 30, timeWindow: '1 minute' } };

export function knowledgeRoutes(app: FastifyInstance, published: PublishedRelease) {
  const { release, text, checksum } = published;

  app.get('/api/v1/knowledge/manifest', { config }, () => ({
    version: release.version,
    publishedAt: release.publishedAt,
    checksum,
  }));

  app.get('/api/v1/knowledge/updates', { config }, (request, reply) => {
    const query = updatesQuery.safeParse(request.query);
    if (!query.success) return reply.code(400).send({ error: 'invalid_request' });
    if (release.version <= query.data.since) return reply.code(204).send();
    return reply.type('application/json; charset=utf-8').send(text);
  });
}
