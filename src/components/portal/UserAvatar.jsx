import React, { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { API_URL } from "../../utils/api.js";

export function resolveUserDisplayName(user) {
  if (!user) return "";
  return (
    user.profile?.contactName ||
    user.profile?.displayName ||
    user.fullName ||
    user.name ||
    ""
  ).trim();
}

export function getAvatarInitials(name = "") {
  const clean = String(name || "").trim();
  if (!clean) return "";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0][0]?.toUpperCase() || "";
  }
  const first = parts[0][0]?.toUpperCase() || "";
  const last = parts[parts.length - 1][0]?.toUpperCase() || "";
  return `${first}${last}`;
}

export function resolveUserAvatarUrl(user) {
  const raw = String(user?.profile?.avatarUrl || user?.avatarUrl || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  const base = String(API_URL || "").replace(/\/+$/, "");
  if (raw.startsWith("/uploads/") || raw.startsWith("/api/")) {
    return `${base}${raw}`;
  }
  if (raw.startsWith("uploads/")) {
    return `${base}/${raw}`;
  }
  return "";
}

const SIZE_CLASSES = {
  xs: "h-7 w-7 text-[11px]",
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-xs",
  lg: "h-11 w-11 text-sm",
  xl: "h-16 w-16 text-lg",
};

export default function UserAvatar({
  user,
  size = "md",
  className = "",
}) {
  const displayName = resolveUserDisplayName(user);
  const initials = getAvatarInitials(displayName);
  const avatarSrc = resolveUserAvatarUrl(user);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarSrc]);

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const showImage = Boolean(avatarSrc) && !imgFailed;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#e2d2ae] bg-[#092754] font-extrabold text-[#f3cf6d] select-none ${sizeClass} ${className}`}
    >
      {showImage ? (
        <img
          src={avatarSrc}
          alt={displayName ? `${displayName} profile photo` : "User profile photo"}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : initials ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <UserRound size={size === "xl" ? 24 : 16} aria-hidden="true" />
      )}
    </span>
  );
}
