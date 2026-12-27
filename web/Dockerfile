# Stage 1: build the Angular app into plain HTML, CSS and JavaScript files.
FROM node:24-alpine AS build
WORKDIR /src
# The packages first. Docker reuses this step until package.json or the lock file changes.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: the image that runs. It has only nginx and those files, without Node.
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist/web/browser /usr/share/nginx/html
