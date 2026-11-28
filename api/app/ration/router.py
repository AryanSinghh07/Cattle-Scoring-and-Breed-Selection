"""Feed calculator endpoints (no sign-in needed; nothing is stored)."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field, field_validator, model_validator

from .requirements import needs, tables
from .solver import Offer, as_fed_to_dm, feeds, gaps, least_cost, library, supplied

router = APIRouter(prefix="/ration", tags=["feed calculator"])

DISCLAIMER = ("Guidance only, based on published averages (Kearl 1982; NDDB 2012). "
              "Feeds vary; for sick, very high-yielding or young animals ask a veterinarian or nutritionist.")


class AnimalIn(BaseModel):
    species: Literal["cow", "buffalo"]
    state: Literal["lactating", "pregnant_dry", "dry"]
    weight_kg: float = Field(ge=150, le=1000)
    milk_kg: float = Field(0, ge=0, le=60, description="Milk per day (lactating only)")
    fat_pct: float | None = Field(None, ge=2, le=12, description="Milk fat %; default is Kearl's reference (cow 4, buffalo 7)")
    lactation: int | None = Field(None, ge=1, le=20, description="Lactation number; buffalo needs rise in the 1st and 2nd")


class FeedIn(BaseModel):
    id: str
    price_per_kg: float = Field(0, ge=0, le=1000, description="Price per kg as fed (your own price)")
    max_kg: float | None = Field(None, ge=0, le=100, description="Most you can give per day, kg as fed")
    current_kg: float | None = Field(None, ge=0, le=100, description="What you feed now, kg as fed")

    @field_validator("id")
    @classmethod
    def known(cls, v: str) -> str:
        if v not in feeds():
            raise ValueError(f"Unknown feed '{v}'")
        return v


class PlanIn(AnimalIn):
    feeds: list[FeedIn] = Field(min_length=1, max_length=40)

    @model_validator(mode="after")
    def unique(self):
        ids = [f.id for f in self.feeds]
        if len(ids) != len(set(ids)):
            raise ValueError("Each feed can be listed once.")
        return self


def _needs(body: AnimalIn):
    return needs(body.species, body.state, body.weight_kg,
                 milk_kg=body.milk_kg if body.state == "lactating" else 0.0,
                 fat_pct=body.fat_pct, lactation=body.lactation)


@router.get("/feeds", summary="Feed library with sources")
def list_feeds():
    lib = library()
    return {"sources": lib["sources"], "feeds": lib["feeds"], "disclaimer": DISCLAIMER}


@router.post("/needs", summary="Daily nutrient needs of one animal")
def animal_needs(body: AnimalIn):
    return {"needs": _needs(body).as_dict(), "source": tables()["source"], "disclaimer": DISCLAIMER}


@router.post("/plan", summary="Cheapest ration from your feeds, and a check of what you feed now")
def plan(body: PlanIn):
    need = _needs(body)
    lib = feeds()
    offers = [Offer(lib[f.id], f.price_per_kg, f.max_kg) for f in body.feeds]
    result = {"needs": need.as_dict(), "plan": least_cost(need, offers), "disclaimer": DISCLAIMER}

    current = {f.id: f.current_kg for f in body.feeds if f.current_kg}
    if current:
        prices = {f.id: f.price_per_kg for f in body.feeds}
        got = supplied(as_fed_to_dm(current), prices)
        result["current"] = {"supplied": got, "gaps": gaps(need, got)}
        result["saving_per_day"] = round(got["cost"] - result["plan"]["supplied"]["cost"], 2)
    return result
