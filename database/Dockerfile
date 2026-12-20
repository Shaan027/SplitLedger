# ---- stage 1: prepare schema ----
FROM alpine:3.20 AS schema
WORKDIR /sql
COPY init.sql .

# ---- stage 2: final ----
FROM postgres:16-alpine
COPY --from=schema /sql/init.sql /docker-entrypoint-initdb.d/init.sql
