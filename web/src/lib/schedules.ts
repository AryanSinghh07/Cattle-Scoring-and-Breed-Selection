/**
 * Suggested reminders from published schedules. Every number here comes from a
 * source listed in docs/reminder-sources.md; nothing is invented.
 *
 * NDDB = National Dairy Development Board (2024), Handbook of Good Dairy Husbandry Practices.
 * KEARL = Kearl (1982), Nutrient Requirements of Ruminants in Developing Countries.
 */

import type { Kind, Repeat } from "./reminders";

export const SOURCES = {
  vaccination: "NDDB (2024) Handbook of Good Dairy Husbandry Practices, Table I, p. 20",
  deworming: "NDDB (2024) Handbook of Good Dairy Husbandry Practices, p. 34",
  heatPd: "NDDB (2024) Handbook of Good Dairy Husbandry Practices, pp. 58–59",
  gestation: "Kearl (1982) Nutrient Requirements of Ruminants in Developing Countries, p. 93",
  dryOff: "NDDB (2024) Handbook of Good Dairy Husbandry Practices, p. 60",
  bcs: "NDDB (2024) Handbook of Good Dairy Husbandry Practices, p. 3",
} as const;

/** The published numbers, in one place. */
export const RULES = {
  fmd: { firstAtMonths: 4, boosterAfterMonths: 1, everyMonths: 6 },                 // NDDB p. 20
  hs: { firstAtMonths: 6, everyMonths: 12, endemicOnly: true },                       // NDDB p. 20
  bq: { firstAtMonths: 6, everyMonths: 12, endemicOnly: true },                       // NDDB p. 20
  anthrax: { firstAtMonths: 4, everyMonths: 12, endemicOnly: true },                  // NDDB p. 20
  brucellosis: { fromMonths: 4, toMonths: 8, femaleOnly: true },                      // NDDB p. 20, once in a lifetime
  theileriosis: { fromMonths: 3, crossbredExoticCattleOnly: true },                   // NDDB p. 20, once in a lifetime
  calfDeworm: { firstAtDays: 7, untilMonths: 6 },                                     // NDDB p. 34: 7–10 days, monthly till 6 months
  pregnantDeworm: { afterCalvingDays: 42 },                                           // NDDB p. 34: 6–7 weeks after calving
  heatWatchDays: 21,                                                                  // NDDB pp. 58–59
  pregnancyCheckDays: 60,                                                             // NDDB p. 59
  gestationDays: { cow: 284, buffalo: 312 },                                          // Kearl p. 93 (averages)
  dryPeriodDays: 60,                                                                  // NDDB p. 60: "around 60 days"
  rebreedAfterCalvingDays: 60,                                                        // NDDB p. 58: within 60–90 days
  dryOffBcsTarget: 3.5,                                                               // NDDB p. 3
} as const;

export type Suggestion = {
  key: string;
  kind: Kind;
  title: string;
  due: Date;
  repeat: Repeat;
  notes: string;
  defaultOn: boolean;
};

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const addMonths = (d: Date, n: number) => {
  const x = new Date(d);
  const day = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
  return x;
};
const atTime = (d: Date, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const x = new Date(d);
  x.setHours(h || 0, m || 0, 0, 0);
  return x;
};
const later = (a: Date, b: Date) => (a > b ? a : b);

type Text = {
  fmdFirst: string; fmdBooster: string; fmdRepeat: string; hs: string; bq: string; anthrax: string;
  brucellosis: string; theileriosis: string; endemicNote: string; crossbredNote: string; femaleNote: string;
  calfDeworm: string; dewormRainStart: string; dewormRainEnd: string;
  heatWatch: string; pregnancyCheck: string; calving: string; dryOff: string; bcsAtDryOff: string;
  dewormNearCalving: string; dewormAfterCalving: string; breedAgain: string; source: string;
};

/** Vaccination suggestions for one animal. `start` is the earliest date to suggest (for adults: when to begin). */
export function vaccinations(opts: {
  birth: Date | null; female: boolean; cattle: boolean; start: Date; time: string; t: Text;
}): Suggestion[] {
  const { birth, female, cattle, start, time, t } = opts;
  const src = (s: string) => `${t.source}: ${s}`;
  const out: Suggestion[] = [];
  const at = (months: number) => (birth ? later(addMonths(birth, months), start) : start);

  // FMD: first dose, booster 1 month later, then six-monthly (two yearly reminders 6 months apart)
  const fmdYoung = birth && addMonths(birth, RULES.fmd.firstAtMonths) > start;
  let sixMonthlyFrom = start;
  if (fmdYoung) {
    const first = addMonths(birth!, RULES.fmd.firstAtMonths);
    const booster = addMonths(first, RULES.fmd.boosterAfterMonths);
    out.push({ key: "fmd1", kind: "vaccination", title: t.fmdFirst, due: atTime(first, time), repeat: "none", notes: src(SOURCES.vaccination), defaultOn: true });
    out.push({ key: "fmd2", kind: "vaccination", title: t.fmdBooster, due: atTime(booster, time), repeat: "none", notes: src(SOURCES.vaccination), defaultOn: true });
    sixMonthlyFrom = addMonths(booster, RULES.fmd.everyMonths);
  }
  out.push({ key: "fmdA", kind: "vaccination", title: t.fmdRepeat, due: atTime(sixMonthlyFrom, time), repeat: "yearly", notes: src(SOURCES.vaccination), defaultOn: true });
  out.push({ key: "fmdB", kind: "vaccination", title: t.fmdRepeat, due: atTime(addMonths(sixMonthlyFrom, RULES.fmd.everyMonths), time), repeat: "yearly", notes: src(SOURCES.vaccination), defaultOn: true });

  // HS, BQ, anthrax: yearly, only where the disease is common
  out.push({ key: "hs", kind: "vaccination", title: t.hs, due: atTime(at(RULES.hs.firstAtMonths), time), repeat: "yearly", notes: `${t.endemicNote} ${src(SOURCES.vaccination)}`, defaultOn: false });
  out.push({ key: "bq", kind: "vaccination", title: t.bq, due: atTime(at(RULES.bq.firstAtMonths), time), repeat: "yearly", notes: `${t.endemicNote} ${src(SOURCES.vaccination)}`, defaultOn: false });
  out.push({ key: "anthrax", kind: "vaccination", title: t.anthrax, due: atTime(at(RULES.anthrax.firstAtMonths), time), repeat: "yearly", notes: `${t.endemicNote} ${src(SOURCES.vaccination)}`, defaultOn: false });

  // Brucellosis: female calves, once, between 4 and 8 months of age
  if (female && birth && addMonths(birth, RULES.brucellosis.toMonths) >= start) {
    out.push({ key: "brucellosis", kind: "vaccination", title: t.brucellosis, due: atTime(at(RULES.brucellosis.fromMonths), time), repeat: "none", notes: `${t.femaleNote} ${src(SOURCES.vaccination)}`, defaultOn: true });
  }
  // Theileriosis: once from 3 months, only crossbred and exotic cattle
  if (cattle) {
    out.push({ key: "theileriosis", kind: "vaccination", title: t.theileriosis, due: atTime(at(RULES.theileriosis.fromMonths), time), repeat: "none", notes: `${t.crossbredNote} ${src(SOURCES.vaccination)}`, defaultOn: false });
  }
  return out;
}

/** Deworming: monthly for young calves; twice a year (start and end of the rains) for older animals. */
export function deworming(opts: {
  birth: Date | null; rainStart: Date | null; rainEnd: Date | null; start: Date; time: string; t: Text;
}): Suggestion[] {
  const { birth, rainStart, rainEnd, start, time, t } = opts;
  const notes = `${t.source}: ${SOURCES.deworming}`;
  const out: Suggestion[] = [];
  if (birth && addMonths(birth, RULES.calfDeworm.untilMonths) > start) {
    let d = addDays(birth, RULES.calfDeworm.firstAtDays);
    const until = addMonths(birth, RULES.calfDeworm.untilMonths);
    let i = 0;
    while (d <= until) {
      if (d >= start) out.push({ key: `calf${i}`, kind: "deworming", title: t.calfDeworm, due: atTime(d, time), repeat: "none", notes, defaultOn: true });
      d = addMonths(addDays(birth, RULES.calfDeworm.firstAtDays), ++i);
    }
  }
  const adultFrom = birth ? addMonths(birth, RULES.calfDeworm.untilMonths) : start;
  for (const [key, date, title] of [["rainStart", rainStart, t.dewormRainStart], ["rainEnd", rainEnd, t.dewormRainEnd]] as const) {
    if (!date) continue;
    let d = new Date(date);
    while (d < later(start, adultFrom)) d = addMonths(d, 12);
    out.push({ key, kind: "deworming", title, due: atTime(d, time), repeat: "yearly", notes, defaultOn: true });
  }
  return out;
}

/** Breeding calendar from the date of AI or natural service. */
export function breeding(opts: { serviceDate: Date; species: "cow" | "buffalo"; time: string; t: Text }): Suggestion[] {
  const { serviceDate, species, time, t } = opts;
  const calving = addDays(serviceDate, RULES.gestationDays[species]);
  const dryOff = addDays(calving, -RULES.dryPeriodDays);
  const s = (k: keyof typeof SOURCES) => `${t.source}: ${SOURCES[k]}`;
  return [
    { key: "heat", kind: "breeding", title: t.heatWatch, due: atTime(addDays(serviceDate, RULES.heatWatchDays), time), repeat: "none", notes: s("heatPd"), defaultOn: true },
    { key: "pd", kind: "breeding", title: t.pregnancyCheck, due: atTime(addDays(serviceDate, RULES.pregnancyCheckDays), time), repeat: "none", notes: s("heatPd"), defaultOn: true },
    { key: "dryoff", kind: "breeding", title: t.dryOff, due: atTime(dryOff, time), repeat: "none", notes: s("dryOff"), defaultOn: true },
    { key: "bcs", kind: "bcs_check", title: t.bcsAtDryOff, due: atTime(dryOff, time), repeat: "none", notes: s("bcs"), defaultOn: true },
    { key: "calving", kind: "breeding", title: t.calving, due: atTime(calving, time), repeat: "none", notes: s("gestation"), defaultOn: true },
    { key: "dewormCalving", kind: "deworming", title: t.dewormNearCalving, due: atTime(calving, time), repeat: "none", notes: s("deworming"), defaultOn: true },
    { key: "dewormAfter", kind: "deworming", title: t.dewormAfterCalving, due: atTime(addDays(calving, RULES.pregnantDeworm.afterCalvingDays), time), repeat: "none", notes: s("deworming"), defaultOn: true },
    { key: "rebreed", kind: "breeding", title: t.breedAgain, due: atTime(addDays(calving, RULES.rebreedAfterCalvingDays), time), repeat: "none", notes: s("heatPd"), defaultOn: true },
  ];
}
