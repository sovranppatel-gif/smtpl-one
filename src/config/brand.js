export const BRAND_NAME = "Scholars Mediatech";
export const BRAND_LEGAL_NAME = "Scholars Mediatech Pvt. Ltd.";
export const BRAND_TAGLINE = "Building Your Creativity - Connect Your Community";

/**
 * Normalizes legacy "Scholers" brand spelling variations to "Scholars"
 * while preserving original word casing.
 */
export function normalizeBrandSpelling(value = "") {
  return String(value || "").replace(/\bscholers\b/gi, (match) => {
    if (match === "SCHOLERS") return "SCHOLARS";
    if (match === "scholers") return "scholars";
    return "Scholars";
  });
}
