// Checks src/lib/schedules.ts against the published numbers (docs/reminder-sources.md).
// Run: npm run test:schedules
import assert from "node:assert/strict";
import { breeding, deworming, vaccinations } from "../src/lib/schedules.ts";

const t = new Proxy({}, { get: (_o, k) => String(k) }); // titles = their own key
const d = (s) => new Date(`${s}T00:00`);
const local = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;

// Breeding: AI on 1 Jan 2027
const cow = Object.fromEntries(breeding({ serviceDate: d("2027-01-01"), species: "cow", time: "08:00", t }).map((s) => [s.key, local(s.due)]));
assert.equal(cow.heat, "2027-01-22");    // +21 days (NDDB p.59)
assert.equal(cow.pd, "2027-03-02");      // +60 days (NDDB p.59)
assert.equal(cow.calving, "2027-10-12"); // +284 days (Kearl p.93)
assert.equal(cow.dryoff, "2027-08-13");  // calving -60 days (NDDB p.60)
assert.equal(cow.dewormAfter, "2027-11-23"); // calving +42 days (NDDB p.34)
assert.equal(cow.rebreed, "2027-12-11"); // calving +60 days (NDDB p.58)
const buf = Object.fromEntries(breeding({ serviceDate: d("2027-01-01"), species: "buffalo", time: "08:00", t }).map((s) => [s.key, local(s.due)]));
assert.equal(buf.calving, "2027-11-09"); // +312 days (Kearl p.93)

// Vaccination: female calf born 1 Jan 2027, viewed from 15 Jan 2027
const v = vaccinations({ birth: d("2027-01-01"), female: true, cattle: true, start: d("2027-01-15"), time: "08:00", t });
const vk = Object.fromEntries(v.map((s) => [s.key, `${local(s.due)} ${s.repeat} ${s.defaultOn}`]));
assert.equal(vk.fmd1, "2027-05-01 none true");     // 4 months
assert.equal(vk.fmd2, "2027-06-01 none true");     // +1 month booster
assert.equal(vk.fmdA, "2027-12-01 yearly true");   // then six-monthly...
assert.equal(vk.fmdB, "2028-06-01 yearly true");   // ...as two yearly reminders 6 months apart
assert.equal(vk.hs, "2027-07-01 yearly false");    // 6 months, endemic only (off by default)
assert.equal(vk.brucellosis, "2027-05-01 none true"); // 4-8 months, female only
assert.equal(vk.theileriosis, "2027-04-01 none false"); // 3 months, crossbred/exotic only (off)
// male calf: no brucellosis; buffalo: no theileriosis
assert.ok(!vaccinations({ birth: d("2027-01-01"), female: false, cattle: true, start: d("2027-01-15"), time: "08:00", t }).some((s) => s.key === "brucellosis"));
assert.ok(!vaccinations({ birth: d("2027-01-01"), female: true, cattle: false, start: d("2027-01-15"), time: "08:00", t }).some((s) => s.key === "theileriosis"));
// adult (no birth date): FMD every 6 months from the start date
const adult = vaccinations({ birth: null, female: true, cattle: true, start: d("2027-03-10"), time: "08:00", t });
assert.deepEqual(adult.filter((s) => s.key.startsWith("fmd")).map((s) => local(s.due)), ["2027-03-10", "2027-09-10"]);

// Deworming: calf born 1 Jan 2027 -> day 7, then monthly until 6 months; adult twice a year
const w = deworming({ birth: d("2027-01-01"), rainStart: d("2027-06-15"), rainEnd: d("2027-09-30"), start: d("2027-01-01"), time: "08:00", t });
assert.deepEqual(w.filter((s) => s.key.startsWith("calf")).map((s) => local(s.due)),
  ["2027-01-08", "2027-02-08", "2027-03-08", "2027-04-08", "2027-05-08", "2027-06-08"]);
// the calf is under 6 months on 15 Jun 2027 (calf schedule covers it), so the first adult dose at the start of the rains is in 2028
assert.deepEqual(w.filter((s) => s.key.startsWith("rain")).map((s) => `${local(s.due)} ${s.repeat}`), ["2028-06-15 yearly", "2027-09-30 yearly"]);
console.log("all schedule checks passed");
