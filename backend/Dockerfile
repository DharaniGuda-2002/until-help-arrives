# Build from the repository root, because the server also needs the published guides:
#   docker build -f backend/Dockerfile .
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/src ./src
COPY mobile/assets/playbooks/release.json /app/mobile/assets/playbooks/release.json
USER node
CMD ["node", "src/index.ts"]
