import time
from contextlib import contextmanager

import psycopg2
from psycopg2.pool import ThreadedConnectionPool

_pool = None


def init_pool(cfg, retries=30):
    global _pool
    for _ in range(retries):
        try:
            _pool = ThreadedConnectionPool(
                1, 10,
                host=cfg.DB_HOST, port=cfg.DB_PORT, dbname=cfg.DB_NAME,
                user=cfg.DB_USER, password=cfg.DB_PASSWORD,
            )
            return
        except psycopg2.OperationalError:
            time.sleep(2)
    raise RuntimeError("Database is not reachable")


@contextmanager
def cursor():
    conn = _pool.getconn()
    try:
        with conn.cursor() as cur:
            yield cur
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        _pool.putconn(conn)
