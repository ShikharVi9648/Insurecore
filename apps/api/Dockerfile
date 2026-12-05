FROM node:20-alpine AS deps
WORKDIR /app
COPY apps/api/package.json ./package.json
RUN npm install
FROM node:20-alpine AS build
WORKDIR /app
COPY apps/api/package.json apps/api/tsconfig.json ./
COPY apps/api/src ./src
COPY database/migrations ./database/migrations
COPY --from=deps /app/node_modules ./node_modules
RUN npm run build
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY apps/api/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/database ./database
RUN mkdir -p /var/lib/insurecore/documents && chown -R node:node /var/lib/insurecore
USER node
EXPOSE 4000
CMD ["sh","-c","MIGRATIONS_PATH=/app/database/migrations node dist/migrate.js && node dist/seed.js && node dist/server.js"]
