FROM node:24-alpine AS build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build
FROM node:24-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/src ./src
COPY --from=build /app/frontend/dist ./public
ENV NODE_ENV=production PORT=3000
USER node
EXPOSE 3000
CMD ["node","src/server.js"]