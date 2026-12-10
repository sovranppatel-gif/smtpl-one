import React, { useEffect, useState } from "react";
import logo from "../assets/icons-opt/logo.webp";

export default function LoadingScreen() {
  const [dots, setDots] = useState("");

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : `${prev}.`));
    }, 400);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Scholars Mediatech"
      className="flex min-h-[60vh] min-h-screen w-full items-center justify-center bg-[linear-gradient(125deg,#fff8e9_0%,#fffdf8_58%,#f6ead0_100%)] px-4 text-[#111d36]"
    >
      <div className="flex w-full max-w-xs flex-col items-center rounded-[22px] border border-[#e2d2ae] border-t-4 border-t-[#c28b22] bg-[#fffdf8] px-7 py-8 text-center shadow-[0_16px_38px_rgba(9,39,84,0.09)]">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-[#ede1c6] bg-[#fff8e9] p-2.5 shadow-sm">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border-2 border-transparent border-t-[#c28b22] border-r-[#092754]/40 animate-spin motion-reduce:animate-none"
          />
          <img
            src={logo}
            alt="Scholars Mediatech"
            width={56}
            height={48}
            className="relative h-12 w-14 object-contain"
          />
        </div>

        <p
          className="mt-4 text-lg font-extrabold tracking-tight text-[#092754]"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Scholars <span className="text-[#8c5e0f]">Mediatech</span>
        </p>

        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#455168]">
          Please wait
        </p>

        <div className="mt-4 h-1.5 w-36 overflow-hidden rounded-full bg-[#f5e6c4]">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#092754] via-[#10376e] to-[#c28b22] animate-pulse motion-reduce:animate-none" />
        </div>

        <p className="mt-3 text-sm font-semibold text-[#092754]">
          Loading<span className="inline-block w-5 text-left">{dots}</span>
        </p>
      </div>
    </div>
  );
}
