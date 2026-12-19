import { API_URL } from "./api.js";
import { getMasterAdminToken } from "./masterAdminAuth.js";
import { BRAND_NAME, BRAND_TAGLINE, normalizeBrandSpelling } from "../config/brand.js";

export const defaultLandingSettings = {
  companyName: BRAND_NAME,
  tagline: BRAND_TAGLINE,
  contactPhone: "+919340065550",
  contactEmail: "scholarsmediatech@gmail.com",
  socialLinks: {
    facebook: "https://www.facebook.com/profile.php?id=61576749813417",
    instagram: "https://www.instagram.com/scholarsmediatech/?hl=en",
    linkedin: "https://www.linkedin.com/company/scholars-mediatech-pvt-ltd/",
    twitter: "https://x.com/scholarsmediatech",
    youtube: "https://www.youtube.com/@scholarsmediatech",
  },
  legalLinks: {
    privacy: "#",
    terms: "#",
  },
};

function buildUrl() {
  return `${API_URL}/api/site-settings/landing`;
}

function normalizeSettingsResponse(rawSettings = {}) {
  const merged = { ...defaultLandingSettings, ...(rawSettings || {}) };
  merged.companyName =
    normalizeBrandSpelling(merged.companyName?.trim()) || defaultLandingSettings.companyName;
  return merged;
}

export async function getLandingSettings() {
  const response = await fetch(buildUrl(), { method: "GET" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load landing settings");
  }
  return normalizeSettingsResponse(data.settings);
}

export async function updateLandingSettings(payload) {
  const token = getMasterAdminToken();
  const response = await fetch(buildUrl(), {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update landing settings");
  }
  return normalizeSettingsResponse(data.settings);
}
