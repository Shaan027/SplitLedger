# ---- stage 1: collect static files ----
FROM alpine:3.20 AS assets
WORKDIR /site
COPY app.html login.html ./
COPY css ./css
COPY js ./js

# ---- stage 2: final ----
FROM nginx:1.27-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=assets /site /usr/share/nginx/html
EXPOSE 80
