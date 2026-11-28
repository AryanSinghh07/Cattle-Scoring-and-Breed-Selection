/** The 16 breeds the model knows. Slugs match ml/gopalan_ml/breed_data.py and the API. */
export type Species = "cow" | "buffalo";
export type BreedInfo = { slug: string; type: Species; en: string; hi: string };

export const BREEDS: BreedInfo[] = [
  { slug: "gir", type: "cow", en: "Gir", hi: "गिर" },
  { slug: "sahiwal", type: "cow", en: "Sahiwal", hi: "साहीवाल" },
  { slug: "ongole", type: "cow", en: "Ongole", hi: "ओंगोल" },
  { slug: "hallikar", type: "cow", en: "Hallikar", hi: "हल्लीकर" },
  { slug: "rathi", type: "cow", en: "Rathi", hi: "राठी" },
  { slug: "red-sindhi", type: "cow", en: "Red Sindhi", hi: "लाल सिंधी" },
  { slug: "kankrej", type: "cow", en: "Kankrej", hi: "कांकरेज" },
  { slug: "malnad-gidda", type: "cow", en: "Malnad Gidda", hi: "मलनाड गिद्दा" },
  { slug: "murrah", type: "buffalo", en: "Murrah", hi: "मुर्रा" },
  { slug: "nili-ravi", type: "buffalo", en: "Nili-Ravi", hi: "नीली-रावी" },
  { slug: "surti", type: "buffalo", en: "Surti", hi: "सुरती" },
  { slug: "jafarabadi", type: "buffalo", en: "Jafarabadi", hi: "जाफराबादी" },
  { slug: "mehsana", type: "buffalo", en: "Mehsana", hi: "मेहसाणा" },
  { slug: "bhadawari", type: "buffalo", en: "Bhadawari", hi: "भदावरी" },
  { slug: "toda", type: "buffalo", en: "Toda", hi: "टोडा" },
  { slug: "nagpuri", type: "buffalo", en: "Nagpuri", hi: "नागपुरी" },
];

const bySlug = new Map(BREEDS.map((b) => [b.slug, b]));

export function breedName(slug: string | null | undefined, lang: string): string | null {
  const b = slug ? bySlug.get(slug) : undefined;
  if (!b) return null;
  return lang === "hi" ? b.hi : b.en;
}

export const breedsFor = (species: Species) => BREEDS.filter((b) => b.type === species);
