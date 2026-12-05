FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json next.config.ts postcss.config.js tailwind.config.ts ./
COPY app ./app
COPY --from=deps /app/node_modules ./node_modules
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app ./
USER node
EXPOSE 3000
CMD ["npm","start"]
