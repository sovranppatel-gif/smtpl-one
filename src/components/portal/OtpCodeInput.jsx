import React, { useRef } from "react";

/**
 * Accessible 6-digit numeric OTP input supporting auto-advance,
 * Left/Right/Backspace keyboard navigation, and full code paste.
 */
export default function OtpCodeInput({
  value = "",
  onChange,
  length = 6,
  disabled = false,
  idPrefix = "otp-digit",
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  const updateAt = (nextArr) => {
    onChange(nextArr.join("").slice(0, length));
  };

  const handleChange = (index, rawVal) => {
    if (disabled) return;
    const cleaned = String(rawVal || "").replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      updateAt(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let offset = 0; offset < cleaned.length && index + offset < length; offset += 1) {
        next[index + offset] = cleaned[offset];
      }
      updateAt(next);
      const targetFocus = Math.min(length - 1, index + cleaned.length);
      inputsRef.current[targetFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    updateAt(next);
    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (disabled) return;
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        const next = [...digits];
        next[index] = "";
        updateAt(next);
      } else if (index > 0) {
        event.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        updateAt(next);
        inputsRef.current[index - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputsRef.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    if (disabled) return;
    const pasted = event.clipboardData?.getData("text") || "";
    const cleaned = pasted.replace(/\D/g, "").slice(0, length);
    if (!cleaned) return;
    event.preventDefault();
    const next = Array.from({ length }, (_, idx) => cleaned[idx] || "");
    updateAt(next);
    const focusIdx = Math.min(length - 1, cleaned.length - 1);
    if (focusIdx >= 0) {
      inputsRef.current[focusIdx]?.focus();
    }
  };

  return (
    <div
      className="grid grid-cols-6 gap-2 sm:gap-3"
      role="group"
      aria-label="6-digit verification code"
      onPaste={handlePaste}
    >
      {digits.map((digit, index) => (
        <input
          key={`${idPrefix}-${index}`}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          id={`${idPrefix}-${index}`}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          pattern="\d*"
          maxLength={length}
          disabled={disabled}
          autoFocus={index === 0}
          aria-label={`Digit ${index + 1} of ${length}`}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onFocus={(e) => e.target.select()}
          className="h-12 w-full rounded-md border-2 border-[#d5c5a3] bg-white text-center font-mono text-xl font-extrabold text-[#092754] outline-none transition focus:border-[#092754] focus:ring-2 focus:ring-[#c28b22]/35 disabled:bg-slate-100 sm:h-14 sm:text-2xl"
        />
      ))}
    </div>
  );
}
