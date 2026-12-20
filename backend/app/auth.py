import re
import time
from functools import wraps

from flask import Blueprint, jsonify, request, session
from psycopg2 import errors
from werkzeug.security import check_password_hash, generate_password_hash

from . import db

bp = Blueprint("auth", __name__, url_prefix="/api/auth")

USERNAME_RE = re.compile(r"^[A-Za-z0-9_]{3,30}$")
DUMMY_HASH = generate_password_hash("dummy-password")

# simple brute-force protection (per client IP)
MAX_FAILS = 8
WINDOW = 600
_fails = {}


def _blocked(ip):
    now = time.time()
    _fails[ip] = [t for t in _fails.get(ip, []) if now - t < WINDOW]
    return len(_fails[ip]) >= MAX_FAILS


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "uid" not in session:
            return jsonify(error="Not logged in"), 401
        return fn(*args, **kwargs)
    return wrapper


def _start_session(uid, username):
    session.clear()
    session["uid"] = uid
    session["username"] = username
    session.permanent = True


@bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if not USERNAME_RE.match(username):
        return jsonify(error="Username: 3-30 letters, numbers or _"), 400
    if not 6 <= len(password) <= 128:
        return jsonify(error="Password must be at least 6 characters"), 400

    try:
        with db.cursor() as cur:
            cur.execute(
                "INSERT INTO users (username, password_hash) VALUES (%s, %s) RETURNING id",
                (username, generate_password_hash(password)),
            )
            uid = cur.fetchone()[0]
    except errors.UniqueViolation:
        return jsonify(error="Username already taken"), 409

    _start_session(uid, username)
    return jsonify(username=username), 201


@bp.post("/login")
def login():
    ip = request.remote_addr or "unknown"
    if _blocked(ip):
        return jsonify(error="Too many attempts. Try again later."), 429

    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    with db.cursor() as cur:
        cur.execute(
            "SELECT id, username, password_hash FROM users WHERE lower(username) = lower(%s)",
            (username,),
        )
        row = cur.fetchone()

    ok = check_password_hash(row[2] if row else DUMMY_HASH, password)
    if not (row and ok):
        _fails.setdefault(ip, []).append(time.time())
        return jsonify(error="Invalid username or password"), 401

    _fails.pop(ip, None)
    _start_session(row[0], row[1])
    return jsonify(username=row[1])


@bp.post("/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@bp.get("/me")
@login_required
def me():
    return jsonify(username=session["username"])


@bp.get("/check")
@login_required
def check():
    return "", 204
