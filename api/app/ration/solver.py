"""Least-cost daily ration from the farmer's own feeds.

Follows the method of Kearl (1982, pp. 125-128): balance energy (ME) and protein
with the available feeds on a dry matter basis, then check calcium and
phosphorus and report what a mineral supplement must add.

The linear programme is solved in three steps, each keeping the result of the
step before it:

1. Meet energy and protein as fully as the feeds and the intake limit allow.
2. Keep as close as possible to the roughage share Kearl's Table 1 suggests for
   the diet's energy density (a guide, so it never overrides step 1).
3. Among those rations, pick the cheapest.

The daily dry matter limit is Kearl's expected intake for the animal.
"""

from __future__ import annotations

import functools
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy.optimize import linprog

from .requirements import Needs, interpolate, tables

DATA = Path(__file__).parent / "data"
EPS = 1e-6


@dataclass(frozen=True)
class Feed:
    id: str
    kind: str  # "concentrate" | "roughage"
    en: str
    hi: str
    dm_pct: float
    cp_pct: float  # % of dry matter
    me_mcal: float  # per kg dry matter
    ca_pct: float
    p_pct: float
    src: dict


@functools.cache
def library() -> dict:
    return json.loads((DATA / "feeds.json").read_text(encoding="utf-8"))


@functools.cache
def feeds() -> dict[str, Feed]:
    return {f["id"]: Feed(**f) for f in library()["feeds"]}


@dataclass(frozen=True)
class Offer:
    """A feed the farmer has: price per kg as fed, optional most they can give per day (kg as fed)."""
    feed: Feed
    price_per_kg: float = 0.0
    max_kg: float | None = None


def roughage_guide(density: float) -> float:
    """Roughage % of dry matter suggested for a diet of this energy density (Kearl Table 1)."""
    guide, _ = interpolate(
        {k: [v] for k, v in tables()["roughage_guide"]["rows"].items()}, density)
    return guide[0]


def supplied(amounts_dm: dict[str, float], prices: dict[str, float] | None = None) -> dict:
    """Nutrients and cost of a ration given as kg DRY MATTER per feed."""
    lib = feeds()
    dm = sum(amounts_dm.values())
    me = sum(lib[i].me_mcal * kg for i, kg in amounts_dm.items())
    cp = sum(lib[i].cp_pct * 10 * kg for i, kg in amounts_dm.items())  # % of DM -> g per kg DM
    ca = sum(lib[i].ca_pct * 10 * kg for i, kg in amounts_dm.items())
    p = sum(lib[i].p_pct * 10 * kg for i, kg in amounts_dm.items())
    rough = sum(kg for i, kg in amounts_dm.items() if lib[i].kind == "roughage")
    cost = sum((prices or {}).get(i, 0.0) * kg / (lib[i].dm_pct / 100) for i, kg in amounts_dm.items())
    return {
        "dm_kg": round(dm, 2),
        "me_mcal": round(me, 2),
        "cp_g": round(cp),
        "ca_g": round(ca, 1),
        "p_g": round(p, 1),
        "roughage_pct": round(100 * rough / dm, 1) if dm else 0.0,
        "cost": round(cost, 2),
    }


def gaps(need: Needs, got: dict) -> dict:
    """Positive = more than needed, negative = short."""
    return {
        "me_mcal": round(got["me_mcal"] - need.me_mcal, 2),
        "cp_g": round(got["cp_g"] - need.cp_g),
        "ca_g": round(got["ca_g"] - need.ca_g, 1),
        "p_g": round(got["p_g"] - need.p_g, 1),
    }


def as_fed_to_dm(amounts_as_fed: dict[str, float]) -> dict[str, float]:
    lib = feeds()
    return {i: kg * lib[i].dm_pct / 100 for i, kg in amounts_as_fed.items() if kg > 0}


def _solve(c, a_ub, b_ub, bounds):
    res = linprog(c, A_ub=a_ub, b_ub=b_ub, bounds=bounds, method="highs")
    if res.status != 0:  # pragma: no cover - the problem always has x = 0 as a solution
        raise RuntimeError(f"ration solver failed: {res.message}")
    return res


def least_cost(need: Needs, offers: list[Offer]) -> dict:
    """Cheapest ration of the offered feeds that meets `need` as fully as possible."""
    n = len(offers)
    me = np.array([o.feed.me_mcal for o in offers])
    cp = np.array([o.feed.cp_pct * 10 for o in offers])
    is_rough = np.array([1.0 if o.feed.kind == "roughage" else 0.0 for o in offers])
    cost_dm = np.array([o.price_per_kg / (o.feed.dm_pct / 100) for o in offers])
    caps = [None if o.max_kg is None else o.max_kg * o.feed.dm_pct / 100 for o in offers]

    share = roughage_guide(need.density) / 100
    # variables: x_1..x_n (kg DM), s_me, s_cp, s_rough (shortfalls, >= 0)
    nv = n + 3
    s_me, s_cp, s_r = n, n + 1, n + 2
    rows, rhs = [], []

    def row(coeffs: np.ndarray, bound: float):  # adds: coeffs @ vars <= bound
        rows.append(coeffs)
        rhs.append(bound)

    # sum(me x) + s_me >= ME   ->  -sum(me x) - s_me <= -ME
    r = np.zeros(nv); r[:n] = -me; r[s_me] = -1; row(r, -need.me_mcal)
    r = np.zeros(nv); r[:n] = -cp; r[s_cp] = -1; row(r, -need.cp_g)
    # roughage >= share * total  ->  sum((share - rough_i) x) - s_r <= 0
    r = np.zeros(nv); r[:n] = share - is_rough; r[s_r] = -1; row(r, 0.0)
    # dry matter limit
    r = np.zeros(nv); r[:n] = 1.0; row(r, need.dmi_kg)

    bounds = [(0, cap) for cap in caps] + [(0, None)] * 3

    def objective(weights: dict[int, float]) -> np.ndarray:
        c = np.zeros(nv)
        for k, v in weights.items():
            c[k] = v
        return c

    # 1. energy and protein first (relative shortfall, equal weight)
    w1 = {s_me: 1 / need.me_mcal, s_cp: 1 / need.cp_g}
    best1 = _solve(objective(w1), np.array(rows), np.array(rhs), bounds).fun
    r = np.zeros(nv); r[s_me] = w1[s_me]; r[s_cp] = w1[s_cp]; row(r, best1 + EPS)

    # 2. then the roughage guide
    best2 = _solve(objective({s_r: 1 / need.dmi_kg}), np.array(rows), np.array(rhs), bounds).fun
    r = np.zeros(nv); r[s_r] = 1 / need.dmi_kg; row(r, best2 + EPS)

    # 3. then cost
    c = np.zeros(nv); c[:n] = cost_dm
    res = _solve(c, np.array(rows), np.array(rhs), bounds)

    amounts_dm = {o.feed.id: float(x) for o, x in zip(offers, res.x[:n]) if x > 1e-4}
    prices = {o.feed.id: o.price_per_kg for o in offers}
    got = supplied(amounts_dm, prices)
    g = gaps(need, got)
    met = g["me_mcal"] >= -0.05 and g["cp_g"] >= -5
    items = [{
        "id": i,
        "kg_as_fed": round(kg / (feeds()[i].dm_pct / 100), 2),
        "kg_dm": round(kg, 2),
        "cost": round(prices[i] * kg / (feeds()[i].dm_pct / 100), 2),
    } for i, kg in sorted(amounts_dm.items(), key=lambda kv: -kv[1])]
    return {
        "status": "balanced" if met else "short",
        "items": items,
        "supplied": got,
        "gaps": g,
        "roughage_guide_pct": round(share * 100, 1),
        "mineral_needed": {"ca_g": round(max(0.0, -g["ca_g"]), 1), "p_g": round(max(0.0, -g["p_g"]), 1)},
    }
