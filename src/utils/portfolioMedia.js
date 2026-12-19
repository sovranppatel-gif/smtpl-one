export const BYTES_PER_MB = 1024 * 1024;
export const MAX_PORTFOLIO_PROJECTS = 5;
export const MAX_IMAGES_PER_PROJECT = 5;
export const MAX_VIDEOS_PER_PROJECT = 1;
export const MAX_PORTFOLIO_STORAGE_BYTES = 100 * BYTES_PER_MB;
export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * BYTES_PER_MB;
export const MAX_VIDEO_FILE_SIZE_BYTES = 50 * BYTES_PER_MB;

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const ALLOWED_VIDEO_MIMES = ["video/mp4"];

export function formatBinaryMb(bytes = 0, decimals = 1) {
  const num = Math.max(0, Number(bytes) || 0) / BYTES_PER_MB;
  return Number(num.toFixed(decimals));
}

export function formatBytesHuman(bytes = 0) {
  const val = Math.max(0, Number(bytes) || 0);
  if (val < 1024) return `${val} B`;
  if (val < BYTES_PER_MB) return `${(val / 1024).toFixed(1)} KB`;
  return `${(val / BYTES_PER_MB).toFixed(2)} MB`;
}

export function isValidHttpUrl(value = "") {
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(String(value || "").trim());
}

/**
 * Resolves stored API media routes (/api/portfolio-media/..., /uploads/...) against API_URL
 * while preserving blob: preview URLs, /demo-media/ static assets, and external HTTPS URLs.
 */
export function resolvePortfolioMediaUrl(rawUrl = "", apiBaseUrl = "") {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("blob:") || trimmed.startsWith("/demo-media/")) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if ((trimmed.startsWith("/api/") || trimmed.startsWith("/uploads/")) && apiBaseUrl) {
    return `${String(apiBaseUrl).replace(/\/+$/, "")}${trimmed}`;
  }
  return trimmed;
}

export function isProtectedApiMediaUrl(rawUrl = "") {
  return String(rawUrl || "").includes("/api/portfolio-media/");
}

export function validateLocalImageFile(file) {
  if (!file) return "No file selected.";
  const name = String(file.name || "").toLowerCase();
  const mime = String(file.type || "").toLowerCase();
  if (mime === "image/svg+xml" || name.endsWith(".svg")) {
    return "SVG files are not supported for security reasons. Choose JPEG, PNG, WebP, or GIF.";
  }
  if (!ALLOWED_IMAGE_MIMES.includes(mime)) {
    return "Unsupported image format. Choose JPEG, PNG, WebP, or GIF.";
  }
  if (file.size <= 0) {
    return "Selected image file appears empty.";
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return `"${file.name}" (${formatBinaryMb(file.size, 2)} MB) exceeds the 5 MB image limit.`;
  }
  return "";
}

export function validateLocalVideoFile(file) {
  if (!file) return "No video selected.";
  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (mime !== "video/mp4" && !name.endsWith(".mp4")) {
    return "Only MP4 video files are supported.";
  }
  if (mime && mime !== "video/mp4") {
    return "Only MP4 video files are supported.";
  }
  if (file.size <= 0) {
    return "Selected video file appears empty.";
  }
  if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
    return `"${file.name}" (${formatBinaryMb(file.size, 2)} MB) exceeds the 50 MB video limit.`;
  }
  return "";
}
