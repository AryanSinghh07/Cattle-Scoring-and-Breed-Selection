"use client";

import type { FeedOffer, RationAnimal, RationPlan } from "./api";
import { getSupabase } from "./supabase";

/** A farmer's own price per kg for each feed. Kept on this device, and in their account when signed in. */
export type Prices = Record<string, number>;

const PRICES_KEY = "gopalan.feedPrices";

function localPrices(): Prices {
  try {
    const v = JSON.parse(localStorage.getItem(PRICES_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export async function loadPrices(signedIn: boolean): Promise<Prices> {
  const local = localPrices();
  const sb = getSupabase();
  if (!sb || !signedIn) return local;
  const { data, error } = await sb.from("feed_prices").select("feed_id, price_per_kg");
  if (error || !data) return local; // e.g. the table isn't created yet: the device copy still works
  return { ...local, ...Object.fromEntries(data.map((r) => [r.feed_id as string, Number(r.price_per_kg)])) };
}

export async function savePrices(prices: Prices, signedIn: boolean): Promise<void> {
  try {
    localStorage.setItem(PRICES_KEY, JSON.stringify({ ...localPrices(), ...prices }));
  } catch {
    /* private mode: not remembered on this device */
  }
  const sb = getSupabase();
  if (!sb || !signedIn) return;
  const rows = Object.entries(prices).map(([feed_id, price_per_kg]) => ({ feed_id, price_per_kg }));
  if (rows.length) await sb.from("feed_prices").upsert(rows, { onConflict: "owner_id,feed_id" });
}

export type SavedPlan = {
  id: string;
  animal_id: string | null;
  created_at: string;
  inputs: { animal: RationAnimal; feeds: FeedOffer[] };
  result: RationPlan;
  cost_per_day: number | null;
  status: "balanced" | "short";
};

export async function savePlan(animalId: string | null, animal: RationAnimal, feeds: FeedOffer[], result: RationPlan) {
  const sb = getSupabase();
  if (!sb) throw new Error("not configured");
  const { data, error } = await sb
    .from("feed_plans")
    .insert({
      animal_id: animalId,
      inputs: { animal, feeds },
      result,
      cost_per_day: result.plan.supplied.cost,
      status: result.plan.status,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function listPlans(animalId: string): Promise<SavedPlan[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("feed_plans")
    .select("id, animal_id, created_at, inputs, result, cost_per_day, status")
    .eq("animal_id", animalId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []) as SavedPlan[];
}

/** How the feed list is grouped on screen. Ids match api/app/ration/data/feeds.json. */
export const FEED_GROUPS: { key: "green" | "dry" | "grain" | "byproduct" | "cake"; ids: string[] }[] = [
  { key: "green", ids: ["berseem_green", "maize_green", "napier_green", "maize_silage"] },
  { key: "dry", ids: ["wheat_straw", "paddy_straw", "sorghum_stover", "lucerne_hay"] },
  { key: "grain", ids: ["maize_grain", "sorghum_grain", "wheat_grain", "barley_grain"] },
  { key: "byproduct", ids: ["wheat_bran", "rice_bran_deoiled", "rice_polish", "molasses", "brewers_grain_dried"] },
  { key: "cake", ids: ["mustard_cake", "groundnut_cake", "cottonseed_cake_decorticated", "soybean_meal", "sesame_cake", "coconut_cake", "whole_cottonseed"] },
];
