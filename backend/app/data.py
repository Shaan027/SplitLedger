from flask import Blueprint, jsonify, request, session
from psycopg2.extras import execute_values

from . import db
from .auth import login_required
from .validators import Invalid, clean_flat, clean_group

bp = Blueprint("data", __name__, url_prefix="/api")


def _read_scope(cur, uid, scope):
    cur.execute(
        "SELECT name FROM members WHERE user_id = %s AND scope = %s ORDER BY position",
        (uid, scope),
    )
    members = [r[0] for r in cur.fetchall()]

    cur.execute(
        """
        SELECT e.client_id, e.title, e.type, e.expense_date, e.amount, e.paid_by,
               COALESCE(array_agg(s.member_name ORDER BY s.position)
                        FILTER (WHERE s.member_name IS NOT NULL), '{}')
        FROM expenses e
        LEFT JOIN expense_splits s ON s.expense_id = e.id
        WHERE e.user_id = %s AND e.scope = %s
        GROUP BY e.id
        ORDER BY e.id
        """,
        (uid, scope),
    )
    rows = cur.fetchall()
    return members, rows


def _write_scope(cur, uid, scope, members, expenses):
    cur.execute("DELETE FROM expenses WHERE user_id = %s AND scope = %s", (uid, scope))
    cur.execute("DELETE FROM members WHERE user_id = %s AND scope = %s", (uid, scope))

    if members:
        execute_values(
            cur,
            "INSERT INTO members (user_id, scope, name, position) VALUES %s",
            [(uid, scope, n, i) for i, n in enumerate(members)],
        )

    for e in expenses:
        cur.execute(
            """
            INSERT INTO expenses (user_id, scope, client_id, title, type, expense_date, amount, paid_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING id
            """,
            (uid, scope, e["client_id"], e["title"], e["type"], e["date"], e["amount"], e["paid_by"]),
        )
        eid = cur.fetchone()[0]
        execute_values(
            cur,
            "INSERT INTO expense_splits (expense_id, member_name, position) VALUES %s",
            [(eid, n, i) for i, n in enumerate(e["split"])],
        )


@bp.get("/state")
@login_required
def get_state():
    uid = session["uid"]
    with db.cursor() as cur:
        cur.execute(
            "SELECT currency, group_saved, flat_saved FROM user_settings WHERE user_id = %s",
            (uid,),
        )
        s = cur.fetchone()
        currency, group_saved, flat_saved = s if s else ("₹", False, False)

        group = flat = None
        if group_saved:
            members, rows = _read_scope(cur, uid, "group")
            group = {
                "currency": currency,
                "friends": members,
                "expenses": [
                    {
                        "id": r[0], "title": r[1], "type": r[2],
                        "date": r[3].isoformat() if r[3] else "",
                        "amount": float(r[4]), "paidBy": r[5], "splitWith": list(r[6]),
                    }
                    for r in rows
                ],
            }
        if flat_saved:
            members, rows = _read_scope(cur, uid, "flat")
            flat = {
                "mates": members,
                "items": [
                    {
                        "id": r[0], "title": r[1],
                        "date": r[3].isoformat() if r[3] else "",
                        "amt": float(r[4]), "by": r[5], "split": list(r[6]),
                    }
                    for r in rows
                ],
            }
    return jsonify(group=group, flat=flat)


@bp.put("/group")
@login_required
def put_group():
    try:
        currency, members, expenses = clean_group(request.get_json(silent=True))
    except Invalid:
        return jsonify(error="Invalid data"), 400
    uid = session["uid"]
    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO user_settings (user_id, currency, group_saved) VALUES (%s, %s, TRUE)
            ON CONFLICT (user_id) DO UPDATE SET currency = EXCLUDED.currency, group_saved = TRUE
            """,
            (uid, currency),
        )
        _write_scope(cur, uid, "group", members, expenses)
    return jsonify(ok=True)


@bp.put("/flat")
@login_required
def put_flat():
    try:
        members, items = clean_flat(request.get_json(silent=True))
    except Invalid:
        return jsonify(error="Invalid data"), 400
    uid = session["uid"]
    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO user_settings (user_id, flat_saved) VALUES (%s, TRUE)
            ON CONFLICT (user_id) DO UPDATE SET flat_saved = TRUE
            """,
            (uid,),
        )
        _write_scope(cur, uid, "flat", members, items)
    return jsonify(ok=True)
