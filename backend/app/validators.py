import math
from datetime import date

CURRENCIES = {"₹", "$", "€", "£"}
MAX_MEMBERS = 50
MAX_EXPENSES = 2000


class Invalid(Exception):
    pass


def _name(v):
    if not isinstance(v, str):
        raise Invalid
    v = v.strip()
    if not 1 <= len(v) <= 40:
        raise Invalid
    return v


def _names(lst, limit=MAX_MEMBERS):
    if not isinstance(lst, list) or len(lst) > limit:
        raise Invalid
    out = []
    for item in lst:
        n = _name(item)
        if n not in out:
            out.append(n)
    return out


def _date(v):
    if not v:
        return None
    try:
        return date.fromisoformat(str(v)[:10])
    except ValueError:
        return None


def _expense(e, members, keys):
    if not isinstance(e, dict):
        raise Invalid
    id_k, amt_k, by_k, split_k = keys
    cid, amt = e.get(id_k), e.get(amt_k)
    if isinstance(cid, bool) or not isinstance(cid, (int, float)):
        raise Invalid
    if isinstance(amt, bool) or not isinstance(amt, (int, float)):
        raise Invalid
    if not math.isfinite(amt) or not 0 < amt < 10**10:
        raise Invalid
    title = e.get("title")
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 200:
        raise Invalid
    paid_by = _name(e.get(by_k))
    split = _names(e.get(split_k), MAX_MEMBERS)
    if not split:
        raise Invalid
    return {
        "client_id": int(cid),
        "title": title.strip(),
        "type": str(e.get("type") or "group")[:20],
        "date": _date(e.get("date")),
        "amount": round(float(amt), 2),
        "paid_by": paid_by,
        "split": split,
    }


def clean_group(p):
    if not isinstance(p, dict):
        raise Invalid
    currency = p.get("currency")
    if currency not in CURRENCIES:
        raise Invalid
    members = _names(p.get("friends"))
    exps = p.get("expenses")
    if not isinstance(exps, list) or len(exps) > MAX_EXPENSES:
        raise Invalid
    keys = ("id", "amount", "paidBy", "splitWith")
    return currency, members, [_expense(e, members, keys) for e in exps]


def clean_flat(p):
    if not isinstance(p, dict):
        raise Invalid
    members = _names(p.get("mates"))
    items = p.get("items")
    if not isinstance(items, list) or len(items) > MAX_EXPENSES:
        raise Invalid
    keys = ("id", "amt", "by", "split")
    return members, [_expense(e, members, keys) for e in items]
