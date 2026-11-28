"""Daily nutrient needs of a cow or buffalo, from Kearl (1982).

Only the published tables are used; see data/requirements.json for the rows and
docs/feed-sources.md for the method:

* Lactating: the Kearl row already includes a reference milk yield (cattle 5 kg
  of 4% milk, buffalo 4 kg of 7% milk). We remove that reference milk and add the
  animal's own milk using the per-kg milk tables (Tables 15 and 17).
* Dry and pregnant: the "last 3 months of gestation" rows.
* Dry, not pregnant: buffalo use the maintenance rows; cattle are derived from the
  lactating rows as Table 14 footnote e describes.

Weights and fat levels between table rows are interpolated linearly. Values
outside the table are clamped to the nearest row and a note is returned.
"""

from __future__ import annotations

import functools
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

Species = Literal["cow", "buffalo"]
State = Literal["lactating", "pregnant_dry", "dry"]

DATA = Path(__file__).parent / "data"
TABLE_KEY = {"cow": "cattle", "buffalo": "buffalo"}
DEFAULT_FAT = {"cow": 4.0, "buffalo": 7.0}  # Kearl's reference milk for each species

# column positions in the Kearl rows
DMI, ME, CP, DCP, CA, P = range(6)
M_ME, M_CP, M_DCP, M_CA, M_P = range(5)


@functools.cache
def tables() -> dict:
    return json.loads((DATA / "requirements.json").read_text(encoding="utf-8"))


@dataclass(frozen=True)
class Needs:
    dmi_kg: float  # expected dry matter intake (Kearl), used as the daily limit
    me_mcal: float
    cp_g: float  # total (crude) protein
    ca_g: float
    p_g: float
    notes: tuple[str, ...] = field(default_factory=tuple)

    @property
    def density(self) -> float:
        """Energy the diet must contain per kg of dry matter (Mcal ME/kg DM)."""
        return self.me_mcal / self.dmi_kg

    @property
    def tdn_kg(self) -> float:
        return self.me_mcal / tables()["tdn"]["mcal_me_per_kg_tdn"]

    def as_dict(self) -> dict:
        return {
            "dmi_kg": round(self.dmi_kg, 2),
            "me_mcal": round(self.me_mcal, 2),
            "tdn_kg": round(self.tdn_kg, 2),
            "cp_g": round(self.cp_g),
            "ca_g": round(self.ca_g, 1),
            "p_g": round(self.p_g, 1),
            "density_mcal_per_kg_dm": round(self.density, 2),
            "notes": list(self.notes),
        }


def interpolate(rows: dict[str, list[float]], x: float) -> tuple[list[float], bool]:
    """Linear interpolation between table rows keyed by a number. Returns (row, clamped)."""
    keys = sorted(rows, key=float)
    xs = [float(k) for k in keys]
    if x <= xs[0]:
        return list(rows[keys[0]]), x < xs[0]
    if x >= xs[-1]:
        return list(rows[keys[-1]]), x > xs[-1]
    for i in range(len(xs) - 1):
        lo, hi = xs[i], xs[i + 1]
        if lo <= x <= hi:
            t = (x - lo) / (hi - lo)
            a, b = rows[keys[i]], rows[keys[i + 1]]
            return [av + (bv - av) * t for av, bv in zip(a, b)], False
    raise AssertionError("unreachable")


def _milk(species: Species, fat_pct: float, notes: list[str]) -> list[float]:
    table = tables()[TABLE_KEY[species]]["milk_per_kg"]["rows"]
    per_kg, clamped = interpolate(table, fat_pct)
    if clamped:
        lo, hi = min(map(float, table)), max(map(float, table))
        notes.append(f"Milk fat {fat_pct}% is outside Kearl's table ({lo}–{hi}%); the nearest value was used.")
    return per_kg


def _row(species: Species, state: str, weight_kg: float, notes: list[str]) -> list[float]:
    rows = tables()[TABLE_KEY[species]][state]["rows"]
    row, clamped = interpolate(rows, weight_kg)
    if clamped:
        lo, hi = min(map(float, rows)), max(map(float, rows))
        notes.append(f"Body weight {weight_kg:g} kg is outside Kearl's table for this case "
                     f"({lo:g}–{hi:g} kg); the nearest row was used.")
    return row


def _remove_reference_milk(species: Species, row: list[float], notes: list[str]) -> list[float]:
    """Kearl's lactating row minus the reference milk it already contains -> [me, cp, ca, p]."""
    ref = tables()[TABLE_KEY[species]]["lactating"]["includes_milk"]
    m = _milk(species, ref["fat_pct"], notes)
    k = ref["kg"]
    return [row[ME] - k * m[M_ME], row[CP] - k * m[M_CP], row[CA] - k * m[M_CA], row[P] - k * m[M_P]]


def needs(species: Species, state: State, weight_kg: float, milk_kg: float = 0.0,
          fat_pct: float | None = None, lactation: int | None = None) -> Needs:
    """Daily needs for one animal. `lactation` (1, 2, ...) only matters for buffalo."""
    notes: list[str] = []
    if state == "lactating":
        row = _row(species, "lactating", weight_kg, notes)
        base = _remove_reference_milk(species, row, notes)
        fat = DEFAULT_FAT[species] if fat_pct is None else fat_pct
        m = _milk(species, fat, notes)
        me, cp, ca, p = (base[0] + milk_kg * m[M_ME], base[1] + milk_kg * m[M_CP],
                         base[2] + milk_kg * m[M_CA], base[3] + milk_kg * m[M_P])
        factors = tables()[TABLE_KEY[species]]["lactating"].get("first_lactation_factor")
        if factors and lactation is not None and str(lactation) in factors:
            f = factors[str(lactation)]
            me, cp, ca, p = me * f, cp * f, ca * f, p * f
            notes.append(f"Needs raised {round((f - 1) * 100)}% for lactation {lactation} to allow for growth (Kearl Table 16 note d).")
        return Needs(row[DMI], me, cp, ca, p, tuple(notes))

    if state == "pregnant_dry":
        row = _row(species, "pregnant_dry", weight_kg, notes)
        return Needs(row[DMI], row[ME], row[CP], row[CA], row[P], tuple(notes))

    # dry, not pregnant
    spec = tables()[TABLE_KEY[species]]["dry"]
    if "rows" in spec:
        row = _row(species, "dry", weight_kg, notes)
        return Needs(row[DMI], row[ME], row[CP], row[CA], row[P], tuple(notes))
    row = _row(species, spec["derived_from"], weight_kg, notes)
    me, cp, ca, p = _remove_reference_milk(species, row, notes)
    me /= spec["energy_factor"]
    # keep the row's diet energy density, so intake falls with the energy need
    dmi = row[DMI] * me / row[ME]
    return Needs(dmi, me, cp, ca, p, tuple(notes))
