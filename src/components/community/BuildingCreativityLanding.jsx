import landingbg from "../../assets/images/landing-bg.jpg";
import CommunityJoinForm from "./CommunityJoinForm.jsx";
import GlobalNavbar from "../layout/GlobalNavbar.jsx";

export default function BuildingCreativityLanding() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#091e27] text-slate-100 font-sans selection:bg-[#48f0e7]/40 selection:text-[#091e27]">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(72,240,231,0.16),transparent_55%),radial-gradient(circle_at_bottom,_rgba(233,188,139,0.18),transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.15)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:120px_120px]" />
      </div>

      <GlobalNavbar homeLinkPrefix="/" />

      <main className="relative isolate z-10 max-w-6xl xl:max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="pointer-events-none absolute inset-0 sm:-inset-6 z-0 rounded-3xl overflow-hidden">
          <img src={landingbg} alt="" className="h-full w-full object-cover opacity-90" aria-hidden="true" />
          <div className="absolute inset-0 bg-[#091e27]/60" />
        </div>

        <section className="relative z-10 grid lg:grid-cols-[1.1fr_0.9fr] gap-8 sm:gap-10 lg:gap-12 items-start">
          <div className="space-y-5 sm:space-y-6 pt-2">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#48f0e7]">
              Building Your Creativity
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-white leading-tight drop-shadow-[0_2px_18px_rgba(0,0,0,0.35)]">
              Connect Your Community
            </h1>
            <p className="text-sm sm:text-base text-slate-100/95 leading-relaxed max-w-xl">
              Join our team and help shape one connected digital and tech community. Share your details on the
              right — we read every application and respond personally.
            </p>
          </div>
          <CommunityJoinForm source="building-creativity" />
        </section>
      </main>
    </div>
  );
}
