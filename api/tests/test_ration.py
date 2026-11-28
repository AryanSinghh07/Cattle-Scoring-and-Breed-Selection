"""Feed calculator: needs must reproduce Kearl (1982) and rations must add up like his worked example."""

import itertools

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.models import ModelRegistry
from app.ration import solver
from app.ration.requirements import Needs, needs
from app.ration.solver import Feed, Offer, feeds, least_cost, supplied
from tests.test_analysis import FakeBreed, FakeDetector

# ------------------------------------------------------------------ needs = Kearl's tables


def test_cow_at_reference_milk_is_the_table_row():
    # Table 14 p.85: 400 kg cow, first 12 weeks (includes 5 kg of 4% milk)
    n = needs("cow", "lactating", 400, milk_kg=5, fat_pct=4.0)
    assert (n.dmi_kg, round(n.me_mcal, 2), round(n.ca_g, 1), round(n.p_g, 1)) == (8.9, 17.5, 25, 25)
    assert round(n.cp_g) == 757  # printed 557; corrected from digestible protein (see errata)


def test_cow_extra_milk_adds_table_15():
    # 450 kg: 18.6 Mcal at 5 kg; +5 kg of 4% milk at 1.14 Mcal and 79 g protein per kg (Table 15 p.87)
    n = needs("cow", "lactating", 450, milk_kg=10, fat_pct=4.0)
    assert round(n.me_mcal, 2) == round(18.6 + 5 * 1.14, 2)
    assert round(n.cp_g) == 793 + 5 * 79
    assert n.dmi_kg == 9.6  # intake limit stays Kearl's; more milk needs a denser diet


def test_fat_and_weight_are_interpolated():
    a = needs("cow", "lactating", 400, milk_kg=10, fat_pct=4.0)
    b = needs("cow", "lactating", 400, milk_kg=10, fat_pct=4.5)
    mid = needs("cow", "lactating", 400, milk_kg=10, fat_pct=4.25)
    assert mid.me_mcal == pytest.approx((a.me_mcal + b.me_mcal) / 2)
    lo, hi = needs("cow", "pregnant_dry", 400), needs("cow", "pregnant_dry", 450)
    assert needs("cow", "pregnant_dry", 425).me_mcal == pytest.approx((lo.me_mcal + hi.me_mcal) / 2)


def test_buffalo_rows_and_milk():
    # Table 16 p.111: 500 kg buffalo producing 4 kg of 7% milk
    n = needs("buffalo", "lactating", 500, milk_kg=4, fat_pct=7.0)
    assert (round(n.me_mcal, 2), round(n.cp_g), n.ca_g, n.p_g) == (20.2, 988, 33, 25)
    more = needs("buffalo", "lactating", 500, milk_kg=8)  # default fat is Kearl's 7%
    assert more.me_mcal == pytest.approx(20.2 + 4 * 1.74)  # Table 17 p.113
    first = needs("buffalo", "lactating", 500, milk_kg=8, lactation=1)
    assert first.me_mcal == pytest.approx(more.me_mcal * 1.2)  # Table 16 note d
    assert first.dmi_kg == more.dmi_kg


def test_buffalo_lactating_row_is_maintenance_plus_milk():
    # Consistency check of the method: 500 kg maintenance 13.2 + 4 x 1.74 = 20.16 ~ 20.2 (Table 16)
    dry = needs("buffalo", "dry", 500)
    milk = needs("buffalo", "lactating", 500, milk_kg=4) .me_mcal - dry.me_mcal
    assert dry.me_mcal == 13.2
    assert milk == pytest.approx(4 * 1.74, abs=0.06)


def test_dry_cow_follows_footnote_e():
    n = needs("cow", "dry", 400)
    assert n.me_mcal == pytest.approx((17.5 - 5 * 1.14) / 1.12)
    assert n.cp_g == pytest.approx(757 - 5 * 79)


def test_pregnant_rows():
    assert needs("buffalo", "pregnant_dry", 600).me_mcal == 19.2
    assert needs("cow", "pregnant_dry", 500).cp_g == 546


def test_out_of_range_weight_is_clamped_with_a_note():
    n = needs("cow", "lactating", 700, milk_kg=5)
    assert n.me_mcal == pytest.approx(21.7)
    assert any("outside" in note for note in n.notes)


# ------------------------------------------------------------------ Kearl's worked example (pp.125-128)

# The three feeds of the example, with the values printed on p.127-128 (dry basis).
KEARL_FEEDS = {
    "k_rice_straw": Feed("k_rice_straw", "roughage", "Rice straw", "", 90, 4.4, 1.63, 0.21, 0.08, {}),
    "k_maize": Feed("k_maize", "concentrate", "Maize grain", "", 88, 10.9, 3.15, 0.03, 0.29, {}),
    "k_csm": Feed("k_csm", "concentrate", "Cottonseed meal", "", 92, 45.2, 2.75, 0.18, 1.21, {}),
}
# 300 kg steer gaining 0.5 kg/d (Table 14 p.82): DMI 7.0, ME 13.4, protein 679 g, Ca 19, P 14
STEER = Needs(7.0, 13.4, 679, 19, 14)


@pytest.fixture
def kearl_feeds(monkeypatch):
    monkeypatch.setattr(solver, "feeds", lambda: KEARL_FEEDS)


def test_worked_example_totals(kearl_feeds):
    # p.128 line items: ME 8.31 + 3.72 + 1.98; protein 224 + 129 + 325 = 678 g; Ca 12.4 g; P 16.2 g.
    # The book prints the ME total as 13.01, but its own line items add up to 14.01 (an addition slip).
    for feed, kg, me in (("k_rice_straw", 5.10, 8.31), ("k_maize", 1.18, 3.72), ("k_csm", 0.72, 1.98)):
        assert supplied({feed: kg})["me_mcal"] == pytest.approx(me, abs=0.01)
    got = supplied({"k_rice_straw": 5.10, "k_maize": 1.18, "k_csm": 0.72})
    assert got["me_mcal"] == pytest.approx(8.31 + 3.72 + 1.98, abs=0.01)
    assert got["cp_g"] == pytest.approx(678, abs=1)
    assert got["ca_g"] == pytest.approx(12.4, abs=0.1)
    assert got["p_g"] == pytest.approx(16.2, abs=0.1)


def test_solver_does_at_least_as_well_as_the_hand_ration(kearl_feeds):
    offers = [Offer(KEARL_FEEDS["k_rice_straw"], 2), Offer(KEARL_FEEDS["k_maize"], 20), Offer(KEARL_FEEDS["k_csm"], 30)]
    plan = least_cost(STEER, offers)
    # Kearl's hand ration meets energy and is 1 g short of protein (678 vs 679 g); the solver meets both in 7 kg DM
    assert plan["status"] == "balanced"
    assert plan["supplied"]["dm_kg"] <= 7.0 + 1e-6
    assert plan["gaps"]["me_mcal"] >= -0.05 and plan["gaps"]["cp_g"] >= -5
    # and it reports the calcium a supplement must add, as Kearl does
    assert plan["mineral_needed"]["ca_g"] > 0


def test_solver_is_cheapest(kearl_feeds):
    """Brute force over a grid: no balanced ration within the limits is cheaper than the solver's."""
    prices = {"k_rice_straw": 2, "k_maize": 20, "k_csm": 30}
    offers = [Offer(KEARL_FEEDS[i], p) for i, p in prices.items()]
    plan = least_cost(STEER, offers)
    best = plan["supplied"]["cost"]
    step = 0.05
    grid = [round(i * step, 2) for i in range(int(7 / step) + 1)]
    for rs, mg in itertools.product(grid, grid):
        if rs + mg > 7:
            continue
        for csm in grid:
            if rs + mg + csm > 7:
                break
            got = supplied({"k_rice_straw": rs, "k_maize": mg, "k_csm": csm}, prices)
            if got["me_mcal"] >= 13.4 and got["cp_g"] >= 679 and got["roughage_pct"] >= plan["supplied"]["roughage_pct"] - 0.1:
                assert got["cost"] >= best - 0.5


def test_short_when_feeds_cannot_meet_needs():
    lib = feeds()
    need = needs("cow", "lactating", 400, milk_kg=15)
    plan = least_cost(need, [Offer(lib["wheat_straw"], 4)])
    assert plan["status"] == "short"
    assert plan["gaps"]["me_mcal"] < 0
    assert plan["supplied"]["dm_kg"] <= need.dmi_kg + 1e-6


def test_max_amount_is_respected():
    lib = feeds()
    need = needs("cow", "lactating", 400, milk_kg=8)
    offers = [Offer(lib["wheat_straw"], 4), Offer(lib["berseem_green"], 2, max_kg=10),
              Offer(lib["cottonseed_cake_decorticated"], 35), Offer(lib["maize_grain"], 24)]
    plan = least_cost(need, offers)
    berseem = next((i for i in plan["items"] if i["id"] == "berseem_green"), None)
    assert berseem is None or berseem["kg_as_fed"] <= 10 + 1e-6


# ------------------------------------------------------------------ data files


def test_every_feed_value_has_a_source():
    for f in feeds().values():
        assert {"dm", "cp_me", "ca_p"} <= set(f.src), f.id
        assert all(f.src[k] for k in ("dm", "cp_me", "ca_p")), f.id
        assert 10 <= f.dm_pct <= 95 and 1 <= f.cp_pct <= 60 and 1 <= f.me_mcal <= 3.5, f.id
        assert 0 < f.ca_pct < 3 and 0 < f.p_pct < 2, f.id
        assert f.kind in ("concentrate", "roughage") and f.en and f.hi, f.id


# ------------------------------------------------------------------ API


@pytest.fixture
def api(settings):
    with TestClient(create_app(settings, ModelRegistry(detector=FakeDetector(), breed=FakeBreed()))) as c:
        yield c


def test_api_feeds_and_needs(api):
    r = api.get("/ration/feeds")
    assert r.status_code == 200 and len(r.json()["feeds"]) >= 20 and "NDDB" in r.json()["sources"]
    r = api.post("/ration/needs", json={"species": "cow", "state": "lactating", "weight_kg": 400, "milk_kg": 5})
    assert r.status_code == 200 and r.json()["needs"]["me_mcal"] == 17.5


def test_api_plan_with_current_feeding(api):
    body = {"species": "buffalo", "state": "lactating", "weight_kg": 500, "milk_kg": 8, "feeds": [
        {"id": "wheat_straw", "price_per_kg": 6, "current_kg": 8},
        {"id": "berseem_green", "price_per_kg": 2, "current_kg": 20},
        {"id": "mustard_cake", "price_per_kg": 32, "current_kg": 1},
        {"id": "maize_grain", "price_per_kg": 24},
        {"id": "wheat_bran", "price_per_kg": 22, "current_kg": 2},
    ]}
    r = api.post("/ration/plan", json=body)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["plan"]["items"] and "current" in data and "saving_per_day" in data
    assert data["plan"]["supplied"]["dm_kg"] <= data["needs"]["dmi_kg"] + 0.01


def test_api_rejects_unknown_or_duplicate_feeds(api):
    base = {"species": "cow", "state": "dry", "weight_kg": 400}
    assert api.post("/ration/plan", json={**base, "feeds": [{"id": "magic_feed"}]}).status_code == 422
    assert api.post("/ration/plan", json={**base, "feeds": [{"id": "wheat_straw"}, {"id": "wheat_straw"}]}).status_code == 422
