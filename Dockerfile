# Build the static export, then serve it with nginx.
#   docker build -t portfolio . && docker run -p 8080:80 portfolio
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 80
