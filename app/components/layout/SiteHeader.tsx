import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { profile } from "~/content/profile";

const nav = [
  { label: "Work", to: "/#work" },
  { label: "About", to: "/#about" },
  { label: "Résumé", to: "/resume" },
  { label: "Contact", to: "/#contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu on navigation
  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-md supports-[backdrop-filter]:bg-ink/70">
      <div className="wrap flex h-16 items-center justify-between">
        <Link to="/" className="group flex items-baseline gap-3" aria-label={`${profile.name} — home`}>
          <span className="font-display text-lg tracking-tight">{profile.name}</span>
          <span className="label hidden sm:inline">Software engineer</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-8 text-[0.9375rem]">
            {nav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `link-draw text-mist transition-colors duration-200 hover:text-ivory ${
                      isActive && item.to === "/resume" ? "text-ivory" : ""
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="press label -mr-2 flex h-11 items-center px-2 text-ivory md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Primary" className="border-t border-line md:hidden">
          <ul className="wrap flex flex-col py-4">
            {nav.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="flex h-12 items-center font-display text-2xl">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
