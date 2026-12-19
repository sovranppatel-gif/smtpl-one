import React, { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import UserAvatar from "./UserAvatar.jsx";
import {
  removePortalAvatar,
  uploadPortalAvatar,
} from "../../utils/portalAuthApi.js";

export default function ProfileAvatarField({
  user,
  role = "client",
  onUploaded,
  onError,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const hasAvatar = Boolean(
    String(user?.profile?.avatarUrl || user?.avatarUrl || "").trim()
  );

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";

    if (!/^image\/(jpeg|png|gif|webp)$/i.test(file.type || "")) {
      if (onError) onError("Please select a JPEG, PNG, GIF, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      if (onError) onError("Profile image size must be 2 MB or less.");
      return;
    }

    setUploading(true);
    try {
      const res = await uploadPortalAvatar(file, role);
      if (onUploaded) await onUploaded(res.avatarUrl || "");
    } catch (err) {
      if (onError) onError(err?.message || "Unable to upload profile photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    setUploading(true);
    try {
      await removePortalAvatar(role);
      if (onUploaded) await onUploaded("");
    } catch (err) {
      if (onError) onError(err?.message || "Unable to remove profile photo.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#ede1c6] bg-[#fff8e9]/70 p-4">
      <UserAvatar user={user} size="xl" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-xs font-extrabold text-[#092754]">
          Profile Photo
        </p>
        <p className="text-[11px] text-[#455168]">
          Displayed across the public navbar and your portal header. JPEG, PNG,
          or WebP up to 2 MB.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#092754] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#10376e] disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Camera size={13} />
            )}
            {hasAvatar ? "Change Photo" : "Upload Photo"}
          </button>
          {hasAvatar && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleRemove}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#e2d2ae] bg-white px-3 py-1.5 text-xs font-bold text-[#092754] transition hover:bg-[#fffdf8] disabled:opacity-50"
            >
              <Trash2 size={13} /> Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
