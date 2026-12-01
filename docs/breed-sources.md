# Breed guide sources

The breed guide (`/[lang]/breeds`) covers 28 breeds:
- the 16 breeds the breed model knows, marked "Recognised from photos";
- 12 other popular Indian breeds that the model can't recognise yet.

India has more than 50 registered cattle breeds and about 20 buffalo breeds
([ICAR–NBAGR breed register](https://nbagr.icar.gov.in/en/breed-registered_dec24)).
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
| Tharparkar | https://www.dairyknowledge.in/article/tharparkar |
| Hariana | https://www.dairyknowledge.in/article/hariana |
| Deoni | https://www.dairyknowledge.in/article/deoni |
| Kangayam | https://www.dairyknowledge.in/article/kangayam |
| Khillar | https://www.dairyknowledge.in/article/khillar |
| Nagori | https://www.dairyknowledge.in/article/nagori |
| Vechur | https://www.dairyknowledge.in/article/vechur |
| Punganur | https://www.dairyknowledge.in/article/punganur |
| Pandharpuri | https://www.dairyknowledge.in/article/pandharpuri |
| Banni | https://www.dairyknowledge.in/article/banni |
| Marathwadi | https://www.dairyknowledge.in/article/marathwadi |
| Chilika | https://www.dairyknowledge.in/article/chilika |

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
- **Malnad Gidda (about 220 kg), Toda (about 500 kg) and Hariana (around 997 kg):**
  the articles give approximate figures, so the guide shows "about".
- **Vechur:** the article gives only a fat range (4.7–5.8%), so the guide shows the range.
- **Banni:** the article gives 2,857.2 kg; the guide rounds it to 2,857 kg.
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
| Tharparkar | [Tharparkar 02.JPG](https://commons.wikimedia.org/wiki/File:Tharparkar_02.JPG) | Pavanaja | CC BY-SA 3.0 |
| Hariana | [Hariana 02.JPG](https://commons.wikimedia.org/wiki/File:Hariana_02.JPG) | Pavanaja | CC BY-SA 3.0 |
| Deoni | [Deoni 02.JPG](https://commons.wikimedia.org/wiki/File:Deoni_02.JPG) | Pavanaja | CC BY-SA 3.0 |
| Kangayam | [Kangayam 01.JPG](https://commons.wikimedia.org/wiki/File:Kangayam_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Khillar | [Khilari 01.JPG](https://commons.wikimedia.org/wiki/File:Khilari_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Nagori | [Nagori 01.JPG](https://commons.wikimedia.org/wiki/File:Nagori_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Vechur | [Vechur 01.JPG](https://commons.wikimedia.org/wiki/File:Vechur_01.JPG) | Pavanaja | CC BY-SA 3.0 |
| Punganur | [Punganur cattle-3-praba pet-salem-India.jpg](https://commons.wikimedia.org/wiki/File:Punganur_cattle-3-praba_pet-salem-India.jpg) | Yercaud-elango | CC BY-SA 4.0 |
| Nili-Ravi | [Nili ravi (Flickr)](https://www.flickr.com/photos/150241918@N08/49583242427) | Gowandi | Public domain ([PDM 1.0](https://creativecommons.org/publicdomain/mark/1.0/)) |
| Toda | [Toda Buffalo Female Ooty Jun26 OM5 0234.jpg](https://commons.wikimedia.org/wiki/File:Toda_Buffalo_Female_Ooty_Jun26_OM5_0234.jpg) | Timothy A. Gonsalves | CC BY-SA 4.0 |
| Jafarabadi | [Jafarabadi buffalo in village.jpg](https://commons.wikimedia.org/wiki/File:Jafarabadi_buffalo_in_village.jpg) | संतोष गोरे | CC BY-SA 4.0 |

### Photos without a Creative Commons licence (#92)

For Surti, Mehsana, Bhadawari, Nagpuri, Pandharpuri, Banni, Marathwadi and
Chilika no free-licence photo that clearly shows the breed was found in #86
(Wikimedia Commons and Openverse). The owner chose these photos instead:

| Breed | Original | Credit | Terms |
|---|---|---|---|
| Surti | [353d8.jpeg](https://cdn.creatures.com/fb8/6bd/1a6/353d8.jpeg) | Creatures (uploader not named), creatures.com | All rights reserved ([terms](https://www.creatures.com/terms)), permission being requested |
| Mehsana | [mehsana_buffalo_bull.jpg](https://www.dairyknowledge.in/article/mehsana) | NDDB Dairy Knowledge Portal | Reproduced with acknowledgement ([copyright policy](https://www.dairyknowledge.in/article/website-policies)) |
| Bhadawari | [image-6.png](https://pratapgarhpure.com/wp-content/uploads/2025/11/image-6.png) | Pratapgarh Pure, pratapgarhpure.com | All rights reserved ([terms](https://pratapgarhpure.com/terms-and-conditions/)), permission being requested |
| Nagpuri | [Nagpuri-male.jpg](https://buffalopedianew.cirb.res.in/nagpuri/) | ICAR-CIRB, Hisar, Buffalopedia | Reproduced with acknowledgement ([copyright policy](https://cirb.res.in/copyright/)) |
| Pandharpuri | [pandharpuri_buffalo.jpg](https://www.dairyknowledge.in/article/pandharpuri) | NDDB Dairy Knowledge Portal | Reproduced with acknowledgement ([copyright policy](https://www.dairyknowledge.in/article/website-policies)) |
| Banni | [Banni-female.jpg](https://buffalopedianew.cirb.res.in/banni/) | ICAR-CIRB, Hisar, Buffalopedia | Reproduced with acknowledgement ([copyright policy](https://cirb.res.in/copyright/)) |
| Marathwadi | [Marathwadi-female-1.jpg](https://buffalopedianew.cirb.res.in/marathawadi/) | ICAR-CIRB, Hisar, Buffalopedia | Reproduced with acknowledgement ([copyright policy](https://cirb.res.in/copyright/)) |
| Chilika | [chilka.jpg](https://www.dairyknowledge.in/article/chilika) | NDDB Dairy Knowledge Portal | Reproduced with acknowledgement ([copyright policy](https://www.dairyknowledge.in/article/website-policies)) |

- NDDB (https://www.dairyknowledge.in/article/website-policies) and ICAR-CIRB
  (https://cirb.res.in/copyright/) say material "may be reproduced free of
  charge" if "the source must be prominently acknowledged". Material marked as a
  third party's copyright is excluded; none of these photos is marked. Their
  disclaimers use stricter wording, so written permission is also being requested.
- creatures.com and pratapgarhpure.com say "all rights reserved". Permission is
  being requested. A photo is removed if its owner refuses.
- Chilika and Pandharpuri are only 360 px wide; they are kept at that size (not upscaled).

The v1 photos (`src/assets/animals/` in the tag `v1.0.0`) have no known
source or licence, so they are not used.

Under CC BY-SA, the resized copies are shared under the same licence as the
original.
