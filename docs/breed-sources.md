# Breed guide sources

The breed guide (`/[lang]/breeds`) covers the 16 breeds the breed model knows.
All facts and numbers are in `web/src/lib/breed-guide.ts` and come from the
sources below. Nothing is estimated or made up. If a source gives no number
(for example, no fat % for Sahiwal or Kankrej), the guide shows none.

## Facts

**NDDB Dairy Knowledge Portal, breed articles.** These are compiled by the
Animal Breeding Group, NDDB, from the *Information System on Animal Genetic
Resources of India (AGRI-IS)* of the ICAR–National Bureau of Animal Genetic
Resources (NBAGR), Karnal.

| Breed | Article |
|---|---|
| Gir | https://www.dairyknowledge.in/article/gir |
| Sahiwal | https://www.dairyknowledge.in/article/sahiwal |
| Ongole | https://www.dairyknowledge.in/article/ongole |
| Hallikar | https://www.dairyknowledge.in/article/hallikar |
| Rathi | https://www.dairyknowledge.in/article/rathi |
| Red Sindhi | https://www.dairyknowledge.in/article/red-sindhi |
| Kankrej | https://www.dairyknowledge.in/article/kankrej |
| Malnad Gidda | https://www.dairyknowledge.in/article/malnad-gidda |
| Murrah | https://www.dairyknowledge.in/article/murrah |
| Nili-Ravi | https://www.dairyknowledge.in/article/nili-ravi |
| Surti | https://www.dairyknowledge.in/article/surti |
| Jafarabadi | https://www.dairyknowledge.in/article/jaffarabadi |
| Mehsana | https://www.dairyknowledge.in/article/mehsana |
| Bhadawari | https://www.dairyknowledge.in/article/bhadawari |
| Toda | https://www.dairyknowledge.in/article/toda |
| Nagpuri | https://www.dairyknowledge.in/article/nagpuri |

What the guide takes from each article:

- breeding tract (shown as "Home region")
- other names
- coat colour, horns and other features (shown as "How to recognise")
- purpose
- the notes in "Good to know"
- average, range and fat % of milk per lactation

Purpose labels:

- **Milk:** the article calls the breed a milch or dairy breed, or good milkers.
- **Milk and work:** the article names dual purpose, draught or work, or milk and draught power.
- **Work (draught):** for Hallikar, "best draught breed of Southern India".

### Notes and corrections

- **Gir:** the article prints the lactation range as "800 to 330 kg". This is a
  typo for 800 to 3,300 kg, since the average is 2,110 kg. The guide shows 800–3,300.
- **Kankrej:** the article gives an average of 1,738 kg, "a maximum of 1,800 kg"
  and also "selected cows ... around 4,900 kg". Because the maximum and the
  selected-cow figure disagree, the guide shows only the average and keeps
  4,900 kg as a note.
- **Malnad Gidda (about 220 kg) and Toda (about 500 kg):** the articles give
  approximate figures, so the guide shows "about".
- **The v1 site's breed data had serious errors.** For example, Ongole was
  described as "World's highest milk producer, 4,000–12,000 kg", and Hallikar
  as a high-yield dairy breed. None of the v1 numbers were reused.

## Photos

The photos are from Wikimedia Commons under free licences. They are resized to
960 px and stored in `web/public/breeds/<slug>.jpg`. Each breed page shows the
credit with links to the file page and the licence.

| Breed | Commons file | Author | Licence |
|---|---|---|---|
| Gir | [Gir 01.JPG](https://commons.wikimedia.org/wiki/File:Gir_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Sahiwal | [Sahiwala 01.JPG](https://commons.wikimedia.org/wiki/File:Sahiwala_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Ongole | [Ongole 01.JPG](https://commons.wikimedia.org/wiki/File:Ongole_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Hallikar | [Hallikaru 02.JPG](https://commons.wikimedia.org/wiki/File:Hallikaru_02.JPG) | Pavanaja | CC BY-SA 3.0 |
| Rathi | [Rathi 01.JPG](https://commons.wikimedia.org/wiki/File:Rathi_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Red Sindhi | [Sindhi 01.JPG](https://commons.wikimedia.org/wiki/File:Sindhi_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Kankrej | [20160622094235 IMG 0108.jpg](https://commons.wikimedia.org/wiki/File:20160622094235_IMG_0108.jpg) | Karan Desai | CC BY-SA 4.0 |
| Malnad Gidda | [Malenadu Gidda 01.JPG](https://commons.wikimedia.org/wiki/File:Malenadu_Gidda_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Murrah | [Murrah buffalo - 01.jpg](https://commons.wikimedia.org/wiki/File:Murrah_buffalo_-_01.jpg) | Oleg Yunakov | CC BY-SA 4.0 |
| Jafarabadi | [Jafarabadi buffalo in village.jpg](https://commons.wikimedia.org/wiki/File:Jafarabadi_buffalo_in_village.jpg) | संतोष गोरे | CC BY-SA 4.0 |

Nili-Ravi, Surti, Mehsana, Bhadawari, Toda and Nagpuri have no free-licence
photo on Commons that clearly shows the breed. Their pages show a plain
placeholder. The v1 photos (`src/assets/animals/`) have no known source or
licence, so they are not used.

Under CC BY-SA, the resized copies are shared under the same licence as the
original.
