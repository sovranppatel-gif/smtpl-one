import serviceVideoIcon from "../assets/icons-opt/6.webp";
import serviceDesignIcon from "../assets/icons-opt/7.webp";
import serviceMarketingIcon from "../assets/icons-opt/8.webp";
import serviceAiIcon from "../assets/icons-opt/9.webp";
import serviceAnimationIcon from "../assets/icons-opt/10.webp";
import serviceWritingIcon from "../assets/icons-opt/11.webp";
import serviceDataIcon from "../assets/icons-opt/12.webp";
import serviceWebIcon from "../assets/icons-opt/13.webp";
import servicePhotoIcon from "../assets/icons-opt/14.webp";
import serviceInfluencerIcon from "../assets/icons-opt/15.webp";
import serviceAppIcon from "../assets/icons-opt/16.webp";
import serviceUiIcon from "../assets/icons-opt/17.webp";
import serviceScriptIcon from "../assets/icons-opt/18.webp";
import serviceVoiceIcon from "../assets/icons-opt/19.webp";
import serviceMoreIcon from "../assets/icons-opt/20.webp";

export const SERVICE_ICON_MAP = Object.freeze({
  "video-editing": serviceVideoIcon,
  "graphic-design": serviceDesignIcon,
  "digital-marketing": serviceMarketingIcon,
  "ai-video-creation": serviceAiIcon,
  "animation-motion-graphics": serviceAnimationIcon,
  "content-writing": serviceWritingIcon,
  "data-handling": serviceDataIcon,
  "web-development": serviceWebIcon,
  "photography-videography": servicePhotoIcon,
  "influencer-marketing": serviceInfluencerIcon,
  "app-development": serviceAppIcon,
  "ui-ux-design": serviceUiIcon,
  "script-writing": serviceScriptIcon,
  "voice-over-dubbing": serviceVoiceIcon,
  "more-services": serviceMoreIcon,
});

export const APPROVED_SERVICE_ICON_OPTIONS = Object.freeze([
  { key: "video-editing", label: "Video Editing", image: serviceVideoIcon },
  { key: "graphic-design", label: "Graphic Design", image: serviceDesignIcon },
  { key: "digital-marketing", label: "Digital Marketing", image: serviceMarketingIcon },
  { key: "ai-video-creation", label: "AI Video Creation", image: serviceAiIcon },
  {
    key: "animation-motion-graphics",
    label: "Animation & Motion Graphics",
    image: serviceAnimationIcon,
  },
  { key: "content-writing", label: "Content Writing", image: serviceWritingIcon },
  { key: "data-handling", label: "Data Handling", image: serviceDataIcon },
  { key: "web-development", label: "Web Development", image: serviceWebIcon },
  {
    key: "photography-videography",
    label: "Photography & Videography",
    image: servicePhotoIcon,
  },
  {
    key: "influencer-marketing",
    label: "Influencer Marketing",
    image: serviceInfluencerIcon,
  },
  { key: "app-development", label: "App Development", image: serviceAppIcon },
  { key: "ui-ux-design", label: "UI / UX Design", image: serviceUiIcon },
  { key: "script-writing", label: "Script Writing", image: serviceScriptIcon },
  { key: "voice-over-dubbing", label: "Voice Over & Dubbing", image: serviceVoiceIcon },
  { key: "more-services", label: "More Services", image: serviceMoreIcon },
]);

const SAFE_UPLOAD_PATH_RE = /^\/uploads\/[a-zA-Z0-9/_.-]+\.(?:webp|png|jpe?g|avif)$/i;
const SAFE_HTTP_URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function isSafeServiceMediaUrl(value = "") {
  const trimmed = String(value || "").trim();
  if (!trimmed) return false;
  if (/\.svg(?:$|\?)/i.test(trimmed)) return false;
  if (/^(?:javascript|data|vbscript|file):/i.test(trimmed)) return false;
  return SAFE_UPLOAD_PATH_RE.test(trimmed) || SAFE_HTTP_URL_RE.test(trimmed);
}

export function resolveSafeServiceMediaUrl(value = "", apiBaseUrl = "") {
  const trimmed = String(value || "").trim();
  if (!isSafeServiceMediaUrl(trimmed)) return "";
  if (trimmed.startsWith("/uploads/") && apiBaseUrl) {
    return `${String(apiBaseUrl).replace(/\/+$/, "")}${trimmed}`;
  }
  return trimmed;
}

export function resolveServiceIcon(serviceOrOptions = {}, apiBaseUrl = "") {
  const { iconKey = "", slug = "", iconUrl = "" } = serviceOrOptions || {};
  const safeCustomUrl = resolveSafeServiceMediaUrl(iconUrl, apiBaseUrl);
  if (safeCustomUrl) return safeCustomUrl;

  const cleanKey = String(iconKey || "").trim().toLowerCase();
  if (cleanKey && SERVICE_ICON_MAP[cleanKey]) {
    return SERVICE_ICON_MAP[cleanKey];
  }

  const cleanSlug = String(slug || "").trim().toLowerCase();
  if (cleanSlug && SERVICE_ICON_MAP[cleanSlug]) {
    return SERVICE_ICON_MAP[cleanSlug];
  }

  return SERVICE_ICON_MAP["more-services"];
}
