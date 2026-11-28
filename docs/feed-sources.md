# Feed calculator: sources and method

The feed calculator (`api/app/ration/`) uses only published numbers. This page
lists every source, the tables we copied, how we combine them, and every place
where we had to choose between values. Each value in the data files also names
its own table and page.

- Requirements: [`api/app/ration/data/requirements.json`](../api/app/ration/data/requirements.json)
- Feed values: [`api/app/ration/data/feeds.json`](../api/app/ration/data/feeds.json)
- Tests that check the numbers against the sources: [`api/tests/test_ration.py`](../api/tests/test_ration.py)

## Sources

| Short name | Full reference | Used for |
|---|---|---|
| **KEARL** | Kearl, L.C. (1982). *Nutrient Requirements of Ruminants in Developing Countries.* International Feedstuffs Institute, Utah Agricultural Experiment Station, Utah State University, Logan. Free copy: <https://digitalcommons.usu.edu/etd/4183> | Daily needs of cattle and buffalo (Tables 14–17), roughage guide (Table 1), dry matter % of feeds as fed (Tables 26, 28, 30), Ca and P of some feeds (Table 27), worked ration example (pp. 125–128) |
| **NDDB** | National Dairy Development Board (2012). *Nutritive Value of Commonly Available Feeds and Fodders in India.* Animal Nutrition Group, NDDB, Anand. <https://www.nddb.coop/sites/default/files/pdfs/Animal-Nutrition-booklet.pdf> | Crude protein and energy (ME) of feeds (Tables 1–2, pp. 80–88), Ca and P (Tables 4–5, pp. 96–98) |

Page numbers are the numbers printed on the pages (not the PDF page index).

**Licence note.** Neither document states an open licence. We use the published
values as facts, with a citation for each one. We do not copy text or images.
NDDB's PDF is copy-protected; before a public launch it is worth asking NDDB for
written permission.

The project chose Kearl over the ICAR (2013) standard because the ICAR book has
no free official copy online. If ICAR tables become available, only
`requirements.json` needs to change.

## Units

- Feed values are per kg of **dry matter** (DM): crude protein (CP) and minerals in %, energy as
  metabolizable energy (ME) in Mcal/kg.
- `dm_pct` is the dry matter % of the feed **as fed**, so the app can turn kg of dry matter into the kg the farmer weighs.
- Needs are per animal per day: dry matter intake (kg), ME (Mcal), total protein (g), Ca (g), P (g).
- TDN is shown for reference only, using Kearl's factor 3.62 Mcal ME = 1 kg TDN (Table 14 note a, p. 86).
  NDDB gives the same relation: ME = 0.82 × DE and 1 kg TDN = 4.4 Mcal DE (glossary, pp. 102 and 106), so 1 kg TDN ≈ 3.61 Mcal ME.

## Daily needs (Kearl)

| Animal | State | Table | Page |
|---|---|---|---|
| Cow | Lactating | Table 14, lactating cows, first 12 weeks. Each row includes **5 kg of 4% milk** (note e, p. 86) | 85 |
| Cow | Dry, last 3 months pregnant | Table 14, mature cows, last 3 months of gestation | 85 |
| Cow | Dry, not pregnant | Derived (see below) | 85–86 |
| Cow | Milk per kg by fat % | Table 15 | 87 |
| Buffalo | Lactating | Table 16, lactating cows. Each row includes **4 kg of 7% milk** | 111 |
| Buffalo | Dry, last 3 months pregnant | Table 16, mature cows, last 3 months of gestation | 110 |
| Buffalo | Dry, not pregnant | Table 16, adult non-producing buffalo, maintenance | 111 |
| Buffalo | Milk per kg by fat % | Table 17 | 113 |

**Method**

- **Lactating:** we take the table row, subtract the reference milk it already contains, and add the
  animal's own milk using Table 15 (cow) or Table 17 (buffalo). At the reference milk, the result is
  exactly the printed row (tested).
- For buffalo, the lactating row equals the maintenance row plus 4 kg of 7% milk for energy
  (for example 500 kg: 13.2 + 4 × 1.74 = 20.16, printed 20.2). This supports the method.
- **First and second lactation (buffalo):** needs are raised by 20% and 10%, as Table 16 note d (p. 112) says.
- **Dry cow, not pregnant:** Kearl has no direct row. Footnote e (p. 86) says the lactating rows use a
  maintenance value "about 12% more than the maintenance requirement of mature non-lactating cows".
  So we take the lactating row, remove its 5 kg of 4% milk, and divide the energy by 1.12. The intake
  limit is scaled by the same energy ratio, which keeps the row's diet energy density.
- **Between rows:** weights and fat levels between table rows are interpolated linearly. Values outside a
  table are clamped to the nearest row, and the result carries a note.
- **Default fat:** if the farmer does not know the milk fat, we use Kearl's reference (cow 4%, buffalo 7%).

**Errata**

- Table 14, p. 85, cow 400 kg lactating, total protein is printed as **557**. Note b says total protein is
  calculated from digestible protein. Every other row equals digestible ÷ 0.70 (455 → 650 … 620 → 886),
  and 530 ÷ 0.70 = 757. We use **757**.
- Worked example p. 128: the ME line items are 8.31 + 3.72 + 1.98, which add up to **14.01** Mcal. The book
  prints the total as 13.01 (and 1.86 Mcal/kg). Protein, Ca and P totals add up correctly. Our test
  checks the line items.

## How the ration is chosen

This follows Kearl's diet calculation (pp. 125–128): balance energy and protein from the available feeds on a
dry matter basis, then check Ca and P and supplement what is missing.

1. The **daily dry matter limit** is Kearl's dry matter intake for that animal (the DMI column).
   More milk therefore needs a denser diet, not more feed.
2. A linear programme chooses kg of each feed. It works in three steps, and each step keeps the result of
   the step before:
   1. Meet energy and protein as fully as the feeds and the limit allow (equal weight on the relative shortfall).
   2. Stay as close as possible to the roughage share in Kearl **Table 1, p. 10** (from NRC 1976) for the
      diet's energy density. The table is printed as a guide, so it never overrides step 1.
      We use the middle of each printed concentrate:roughage range:
      2.0 → 100%, 2.3 → 72.5%, 2.6 → 50%, 2.8 → 27.5%, 3.0 → 12.5%, 3.2 → 10% roughage.
   3. Among those rations, choose the cheapest, using the farmer's own prices.
3. **Ca and P** are reported as a gap. The plan states how many grams a mineral supplement must add. This is
   the step at the end of Kearl's example ("Needed to balance ration").

**Not included (no source yet):** body-condition-based adjustment of the ration, mineral mixtures, urea and
compound cattle feed. These need published values before they are added.

## Feed values: choices and gaps

Most feeds use NDDB for protein, energy and minerals, and Kearl for dry matter %. Exceptions:

| Feed | What we did | Why |
|---|---|---|
| Rice bran (de-oiled) | DM from Kearl "rice, bran with germs"; Ca/P from NDDB "rice bran" | Neither source has a de-oiled row for those values |
| Groundnut cake, mustard cake | Ca/P from NDDB "groundnut meal" and "rapeseed meal"; mustard DM from Kearl "rape, meal solvent extracted" (Table 28, p. 254) | No cake row in those tables |
| Whole cottonseed, paddy straw, napier, green maize, maize silage | Ca/P from Kearl Table 27 (dry basis) | NDDB gives no mineral row, or only a hay row |
| Berseem | Ca/P from NDDB's berseem **hay** row (dry basis) | NDDB has no fresh-berseem mineral row |
| Maize silage | ME from Kearl Table 26 p. 223 #394 (cattle, dry basis) | NDDB gives no ME for silage |
| Napier grass | NDDB "mature" row | The only stage with an ME value |
| Jowar kadbi | Ca 0.83 and **P 0.75** as printed (NDDB Table 5, "Jowar hay") | P is high compared with other straws and hays, but it is what the source prints |
| Bajra grain, undecorticated cottonseed cake | **Left out** | Neither source gives a dry matter % for them. They can be added when a source is found |

## Tests

`api/tests/test_ration.py` checks:

- Needs at the reference milk equal the printed rows (cow 400 kg: 8.9 kg DM, 17.5 Mcal, 25 g Ca, 25 g P; buffalo 500 kg: 20.2 Mcal, 988 g protein).
- Extra milk adds exactly Table 15 and Table 17 values. The first-lactation factor and the dry-cow derivation are checked too.
- Kearl's worked example (300 kg steer, rice straw + maize + cottonseed meal) gives the printed line items.
- The solver meets the steer's needs within 7 kg DM. A brute-force search confirms that no cheaper ration exists.
- Every feed in `feeds.json` has a source for each value.
