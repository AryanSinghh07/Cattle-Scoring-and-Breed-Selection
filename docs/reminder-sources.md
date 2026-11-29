# Suggested reminders: sources

On an animal's page, **Reminders → Suggested reminders** offers vaccination,
deworming and breeding reminders. Every date rule comes from a published source
below; nothing is invented. The rules live in
[`web/src/lib/schedules.ts`](../web/src/lib/schedules.ts) and are checked by
[`web/tests/schedules.test.mjs`](../web/tests/schedules.test.mjs)
(`npm run test:schedules`, also run in CI).

## Sources

| Short name | Reference |
|---|---|
| **NDDB** | National Dairy Development Board (2024). *Handbook of Good Dairy Husbandry Practices.* NDDB, Anand. <https://www.dairyknowledge.in/sites/default/files/pdfs/Pashupalan_Nirdeshika_English_2024.pdf> |
| **KEARL** | Kearl, L.C. (1982). *Nutrient Requirements of Ruminants in Developing Countries.* Utah State University. <https://digitalcommons.usu.edu/etd/4183> |

Page numbers are the numbers printed on the pages.

## Vaccination (NDDB Table I, p. 20)

| Vaccine | First dose | Booster | Then | In the app |
|---|---|---|---|---|
| FMD | 4 months and above | 1 month after first dose | Six-monthly | Calves: first dose and booster, then two yearly reminders 6 months apart. Adults: two yearly reminders 6 months apart from the chosen start date |
| HS | 6 months and above | – | Annually in endemic areas | Yearly; **off by default** with the note "only where common in your area" |
| BQ | 6 months and above | – | Annually in endemic areas | Same as HS |
| Anthrax | 4 months and above | – | Annually in endemic areas | Same as HS |
| Brucellosis | 4–8 months, female calves only | – | Once in a lifetime | Female calves that are not past 8 months |
| Theileriosis | 3 months and above | – | Once in a lifetime, only crossbred and exotic cattle | Cows only; **off by default** with the note "only crossbred and exotic cattle" |

Not offered: IBR (NDDB notes the vaccine is not produced in India) and rabies (post-bite therapy only).

## Deworming (NDDB p. 34)

- Calves: first dose at 7–10 days of age, repeated monthly until 6 months of age. The app uses day 7, then monthly.
- Animals over 6 months: twice a year, at the beginning and end of the rainy season. The farmer picks both dates for their area; they repeat yearly.
- Pregnant animals: one dose near calving and one 6–7 weeks after calving. This is in the breeding plan below. The app uses the expected calving date and 6 weeks (42 days) after it.

## Breeding (from the date of AI or natural service)

| Reminder | Rule | Source |
|---|---|---|
| Watch for heat | 21 days after AI | NDDB pp. 58–59 |
| Pregnancy check | 60 days after AI | NDDB p. 59 |
| Expected calving | cow 284 days, buffalo 312 days after AI (average gestation) | KEARL p. 93 |
| Dry off | around 60 days before calving | NDDB p. 60 |
| Body condition check | at dry-off; dry and calving cows should score 3.5 | NDDB p. 3 |
| Deworm near calving, and 6 weeks after | as above | NDDB p. 34 |
| Breed again | inseminate within 60–90 days after calving; the reminder is at 60 days | NDDB p. 58 |

Each suggested reminder carries its source in its notes, so the farmer sees where the date comes from.
Every suggestion can be unticked before adding and edited afterwards. The vet's advice comes first.
