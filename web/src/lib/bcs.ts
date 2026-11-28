/** BCS display rules, mirroring ml/gopalan_ml/bcs.py (farmer_score and label_for). */
export type BcsLabel = "Very thin" | "Thin" | "Ideal" | "Fat" | "Obese";

/** Round half up to 0.5: the number farmers see. */
export const farmerScore = (score: number) => Math.floor(score / 0.5 + 0.5) * 0.5;

export function labelFor(score: number): BcsLabel {
  if (score < 2) return "Very thin";
  if (score < 3) return "Thin";
  if (score < 4) return "Ideal";
  if (score < 5) return "Fat";
  return "Obese";
}

export const LABEL_TEXT: Record<BcsLabel, string> = {
  "Very thin": "text-[#9a3412]",
  Thin: "text-thin",
  Ideal: "text-forest",
  Fat: "text-[#4d6b2a]",
  Obese: "text-[#57534e]",
};

/** The ideal band on the 1–5 scale (label "Ideal"). */
export const IDEAL: [number, number] = [3, 4];

export function formatDate(iso: string, lang: string) {
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}
