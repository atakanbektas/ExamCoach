FROM node:24-alpine AS build
WORKDIR /app
ARG APP_VERSION=local
ARG APP_BUILD_TIME=unknown
ENV VITE_APP_VERSION=$APP_VERSION
ENV VITE_APP_BUILD_TIME=$APP_BUILD_TIME
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build
FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 80
