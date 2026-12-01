/**
 * India's 28 states and 8 union territories, for the address in the profile
 * (#100). The keys match the check in supabase/migrations/20261206000000_profile_details.sql.
 */
export const STATES = [
  { key: "andhra_pradesh", en: "Andhra Pradesh", hi: "आंध्र प्रदेश" },
  { key: "arunachal_pradesh", en: "Arunachal Pradesh", hi: "अरुणाचल प्रदेश" },
  { key: "assam", en: "Assam", hi: "असम" },
  { key: "bihar", en: "Bihar", hi: "बिहार" },
  { key: "chhattisgarh", en: "Chhattisgarh", hi: "छत्तीसगढ़" },
  { key: "goa", en: "Goa", hi: "गोवा" },
  { key: "gujarat", en: "Gujarat", hi: "गुजरात" },
  { key: "haryana", en: "Haryana", hi: "हरियाणा" },
  { key: "himachal_pradesh", en: "Himachal Pradesh", hi: "हिमाचल प्रदेश" },
  { key: "jharkhand", en: "Jharkhand", hi: "झारखंड" },
  { key: "karnataka", en: "Karnataka", hi: "कर्नाटक" },
  { key: "kerala", en: "Kerala", hi: "केरल" },
  { key: "madhya_pradesh", en: "Madhya Pradesh", hi: "मध्य प्रदेश" },
  { key: "maharashtra", en: "Maharashtra", hi: "महाराष्ट्र" },
  { key: "manipur", en: "Manipur", hi: "मणिपुर" },
  { key: "meghalaya", en: "Meghalaya", hi: "मेघालय" },
  { key: "mizoram", en: "Mizoram", hi: "मिज़ोरम" },
  { key: "nagaland", en: "Nagaland", hi: "नागालैंड" },
  { key: "odisha", en: "Odisha", hi: "ओडिशा" },
  { key: "punjab", en: "Punjab", hi: "पंजाब" },
  { key: "rajasthan", en: "Rajasthan", hi: "राजस्थान" },
  { key: "sikkim", en: "Sikkim", hi: "सिक्किम" },
  { key: "tamil_nadu", en: "Tamil Nadu", hi: "तमिलनाडु" },
  { key: "telangana", en: "Telangana", hi: "तेलंगाना" },
  { key: "tripura", en: "Tripura", hi: "त्रिपुरा" },
  { key: "uttar_pradesh", en: "Uttar Pradesh", hi: "उत्तर प्रदेश" },
  { key: "uttarakhand", en: "Uttarakhand", hi: "उत्तराखंड" },
  { key: "west_bengal", en: "West Bengal", hi: "पश्चिम बंगाल" },
  { key: "andaman_nicobar", en: "Andaman and Nicobar Islands", hi: "अंडमान और निकोबार द्वीपसमूह" },
  { key: "chandigarh", en: "Chandigarh", hi: "चंडीगढ़" },
  { key: "dadra_nagar_haveli_daman_diu", en: "Dadra and Nagar Haveli and Daman and Diu", hi: "दादरा और नगर हवेली और दमन और दीव" },
  { key: "delhi", en: "Delhi", hi: "दिल्ली" },
  { key: "jammu_kashmir", en: "Jammu and Kashmir", hi: "जम्मू और कश्मीर" },
  { key: "ladakh", en: "Ladakh", hi: "लद्दाख" },
  { key: "lakshadweep", en: "Lakshadweep", hi: "लक्षद्वीप" },
  { key: "puducherry", en: "Puducherry", hi: "पुडुचेरी" },
] as const;

export type StateKey = (typeof STATES)[number]["key"];

export const stateName = (key: string | null | undefined, lang: string) => {
  const s = STATES.find((x) => x.key === key);
  return s ? (lang === "hi" ? s.hi : s.en) : null;
};

export const USERNAME_RE = /^[a-z0-9_]{3,30}$/;
export const PIN_RE = /^[1-9][0-9]{5}$/;
