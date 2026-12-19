import React, { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import logo from "../../assets/icons-opt/logo.webp";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import {
  defaultLandingSettings,
  getLandingSettings,
} from "../../utils/siteSettings.js";
import { BRAND_NAME, normalizeBrandSpelling } from "../../config/brand.js";
import PublicAccountMenu from "../portal/PublicAccountMenu.jsx";
import "../Landingpage/CommunityConnectLanding.css";

export function splitCompanyBrand(rawName) {
  const clean = normalizeBrandSpelling(rawName || BRAND_NAME)
    .replace(/\s+pvt\.?\s*ltd\.?$/i, "")
    .trim();
  const match = clean.match(/^(.*?)(mediatech)(.*)$/i);
  return { clean, match };
}

export function PublicSiteHeader({
  settings = defaultLandingSettings,
  navigationCategories = [],
  categoriesLoading = false,
  homeLinkPrefix = "",
}) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const dropdownRef = useRef(null);
  const mobileDrawerId = useId();
  const { clean: companyName, match: companyNameParts } = splitCompanyBrand(
    settings.companyName
  );

  const navItems = [
    { label: "Home", href: `${homeLinkPrefix}#home` },
    { label: "Services", href: `${homeLinkPrefix}#services` },
    { label: "Reviews", href: `${homeLinkPrefix}#community` },
    { label: "Join Us", href: `${homeLinkPrefix}#become-creator` },
    { label: "About", href: `${homeLinkPrefix}#about` },
    { label: "Contact", href: `${homeLinkPrefix}#contact` },
  ];

  useEffect(() => {
    if (!servicesOpen && !menuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setServicesOpen(false);
        setMenuOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setServicesOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [servicesOpen, menuOpen]);

  const handleCategoryPick = (service) => {
    setServicesOpen(false);
    setMobileServicesOpen(false);
    setMenuOpen(false);
    if (service?.slug) {
      navigate(`/services/${service.slug}`);
    }
  };

  return (
    <header className="cc-header sticky top-0 z-50 border-b">
      <div className="cc-header-inner">
        <Link to="/" className="cc-brand-link" onClick={() => setMenuOpen(false)}>
          <img
            src={logo}
            alt="Scholars Mediatech logo"
            width={76}
            height={62}
            className="cc-brand-logo"
          />
          <div className="cc-brand-text">
            <div className="cc-brand-title">
              {companyNameParts ? (
                <>
                  {companyNameParts[1]}
                  <span className="cc-brand-highlight">{companyNameParts[2]}</span>
                  {companyNameParts[3]}
                </>
              ) : (
                companyName
              )}
            </div>
            <div className="cc-brand-subtitle">
              Freelancer Marketplace &amp; Digital Services Platform
            </div>
          </div>
        </Link>

        <nav className="cc-desktop-nav" aria-label="Primary navigation">
          {navItems.map((item) => {
            if (item.label === "Services") {
              return (
                <div key={item.label} ref={dropdownRef} className="cc-nav-dropdown">
                  <button
                    type="button"
                    aria-expanded={servicesOpen}
                    aria-haspopup="menu"
                    onClick={() => setServicesOpen((prev) => !prev)}
                    className="cc-nav-link cc-nav-dropdown-trigger"
                  >
                    {item.label}
                    <ChevronDown
                      size={15}
                      aria-hidden="true"
                      className={`cc-chevron ${servicesOpen ? "is-open" : ""}`}
                    />
                  </button>
                  {servicesOpen && (
                    <div
                      role="menu"
                      aria-label="Service categories"
                      className="cc-services-menu"
                    >
                      {categoriesLoading && navigationCategories.length === 0 ? (
                        <p className="cc-services-menu-empty">
                          Loading service categories...
                        </p>
                      ) : navigationCategories.length === 0 ? (
                        <p className="cc-services-menu-empty">
                          No navigation services currently published.
                        </p>
                      ) : (
                        navigationCategories.map((service) => (
                          <button
                            key={service.slug}
                            type="button"
                            role="menuitem"
                            onClick={() => handleCategoryPick(service)}
                            className="cc-services-menu-item"
                          >
                            <img
                              src={service.image}
                              alt=""
                              aria-hidden="true"
                              width={28}
                              height={28}
                              loading="lazy"
                            />
                            <span>{service.name}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <a key={item.label} href={item.href} className="cc-nav-link">
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="cc-header-actions">
          <PublicAccountMenu homeLinkPrefix={homeLinkPrefix} />
        </div>

        <div className="cc-mobile-controls">
          <PublicAccountMenu
            variant="mobile-trigger"
            homeLinkPrefix={homeLinkPrefix}
            onNavigate={() => setMenuOpen(false)}
          />
          <button
            type="button"
            className="cc-mobile-toggle"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls={mobileDrawerId}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id={mobileDrawerId} className="cc-mobile-drawer">
          <nav aria-label="Mobile navigation" className="cc-mobile-nav">
            {navItems.map((item) =>
              item.label === "Services" ? (
                <div key={item.label} className="cc-mobile-services-group">
                  <button
                    type="button"
                    aria-expanded={mobileServicesOpen}
                    onClick={() => setMobileServicesOpen((p) => !p)}
                    className="cc-mobile-nav-link cc-mobile-services-toggle"
                  >
                    <span>Services</span>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={`cc-chevron ${mobileServicesOpen ? "is-open" : ""}`}
                    />
                  </button>
                  {mobileServicesOpen ? (
                    <div className="cc-mobile-services-list">
                      {navigationCategories.map((service) => (
                        <button
                          key={service.slug}
                          type="button"
                          onClick={() => handleCategoryPick(service)}
                          className="cc-mobile-service-item"
                        >
                          <img
                            src={service.image}
                            alt=""
                            aria-hidden="true"
                            width={22}
                            height={22}
                          />
                          <span>{service.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="cc-mobile-nav-link"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>
          <PublicAccountMenu
            variant="mobile-drawer"
            homeLinkPrefix={homeLinkPrefix}
            onNavigate={() => setMenuOpen(false)}
          />
        </div>
      )}
    </header>
  );
}

/**
 * Self-contained Global Navbar wrapper for standalone & future public pages.
 */
export default function GlobalNavbar({ homeLinkPrefix = "/" }) {
  const [settings, setSettings] = useState(defaultLandingSettings);
  const { navigationCategories, loading } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  useEffect(() => {
    let active = true;
    getLandingSettings()
      .then((d) => {
        if (active) setSettings(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicSiteHeader
      settings={settings}
      navigationCategories={navigationCategories}
      categoriesLoading={loading}
      homeLinkPrefix={homeLinkPrefix}
    />
  );
}
