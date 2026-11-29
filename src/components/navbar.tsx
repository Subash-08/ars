"use client";
import { Copy, useCopy, useSiteLanguage } from "@/components/site-language";


import React, { useState } from "react";
import type { Language } from "@/lib/translations";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { MegaMenu } from "./mega-menu";


interface NavbarProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  onOpenCallback: () => void;
  onOpenBooking: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({
  lang,
  onNavigate,
}: NavbarProps) {
  const translate = useCopy();
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [showTamilNotice, setShowTamilNotice] = useState(false);
  const { language, selectLanguage } = useSiteLanguage();
  const copy = useCopy();
  const languageButton = React.useRef<HTMLButtonElement>(null);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-neutral-100 transition-all text-neutral-900 h-16 sm:h-18">
        <div className="max-w-7xl mx-auto px-2 min-[380px]:px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          {/* Brand and primary navigation */}
          <div className="flex items-center space-x-8 lg:space-x-12">
            <a
              href="/"
              className="flex items-center space-x-2 group cursor-pointer"
            >
              <span className="whitespace-nowrap text-base min-[380px]:text-lg sm:text-2xl font-black tracking-[0.08em] min-[380px]:tracking-widest text-neutral-950 uppercase font-sans">
                ARS MOTORS
              </span>
            </a>

            <nav aria-label={translate("Main navigation")} className="hidden xl:flex items-center space-x-6 lg:space-x-8 text-xs font-semibold text-neutral-800">
              {([
                ["Explore E-Luna", "/e-luna"],
                ["About Us", "/about"],
                ["Book a Test Ride", "/book-test-ride"],
              ] as const).map(([label, href]) => (
                <Link key={href} href={href} className="hover:text-black transition-colors"><Copy>{label}</Copy></Link>
              ))}
            </nav>
          </div>

          {/* Ownership, location and language controls */}
          <div className="flex items-center gap-1.5 min-[380px]:gap-2 sm:gap-4 lg:gap-6 text-xs font-semibold text-neutral-700">
            <Link href="/finance-offers" className="hidden lg:flex items-center hover:text-black transition-colors">
              <Copy>{"Finance & offers"}</Copy>
            </Link>
            <Link href="/ownership" className="hidden sm:flex items-center hover:text-black transition-colors">
              <Copy>{"Ownership & service"}</Copy>
            </Link>

            {/* Location */}
            <div className="relative">
              <button
                aria-label={translate("Locate Showrooms")}
                onClick={() => onNavigate("showrooms")}
                className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 bg-white hover:bg-neutral-50 border border-neutral-300 px-2.5 min-[380px]:px-3.5 py-1.5 rounded-full transition-colors shadow-2xs"
              >
                <span className="sr-only min-[380px]:not-sr-only"><Copy>{"Salem"}</Copy></span>
                <MapPin className="w-3 h-3 text-neutral-600" />
              </button>

            </div>

            <div className="relative" onKeyDown={event => {
              if (event.key === "Escape" && showTamilNotice) {
                setShowTamilNotice(false);
                languageButton.current?.focus();
              }
            }}>
              <button
                type="button"
                ref={languageButton}
                aria-label={language === "ta" ? "மொழியைத் தேர்ந்தெடுக்கவும், தமிழ் செயலில் உள்ளது" : "Language options, English active"}
                aria-expanded={showTamilNotice}
                aria-controls="tamil-language-notice" data-language-picker
                onClick={() => {
                  setShowTamilNotice(open => !open);
                }}
                className="whitespace-nowrap rounded-full border border-neutral-300 bg-white px-2.5 py-1.5 hover:bg-neutral-50"
              >
                <span className={language === "en" ? "font-extrabold" : "text-neutral-500"} lang="en">EN</span><span aria-hidden="true" className="mx-1 text-neutral-400">/</span><span className={language === "ta" ? "font-extrabold" : "text-neutral-500"} lang="ta">தமிழ்</span>
              </button>
              <div id="tamil-language-notice" hidden={!showTamilNotice}
                className="absolute right-0 top-10 z-50 w-44 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg">
                {([["en", "English"], ["ta", "தமிழ்"]] as const).map(([value, label]) => (
                  <button type="button" key={value} aria-pressed={language === value}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-neutral-100 aria-pressed:bg-emerald-50"
                    onClick={() => {
                      selectLanguage(value);
                      setShowTamilNotice(false);
                      languageButton.current?.focus();
                    }}>
                    <span lang={value}>{label}</span>
                    {language === value && <span className="text-[10px] text-emerald-900">{copy("Active")}</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Full navigation drawer */}
            <button
              onClick={() => setIsMegaMenuOpen(true)}
              className="w-9 h-9 rounded-xl border border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 transition-colors flex flex-col justify-center items-center space-y-1.5 p-2"
              aria-label={translate("Open Navigation Menu")}
              aria-expanded={isMegaMenuOpen}
              aria-controls="site-navigation-drawer"
              onFocus={() => setShowTamilNotice(false)}
              title={translate("Open Navigation Menu")}
            >
              <span className="w-4 h-[2px] bg-neutral-900 rounded-full" />
              <span className="w-4 h-[2px] bg-neutral-900 rounded-full" />
            </button>
          </div>
        </div>
      </header>

      {/* Mega Menu Overlay Drawer */}
      <MegaMenu
        lang={lang}
        isOpen={isMegaMenuOpen}
        onClose={() => setIsMegaMenuOpen(false)}
        onNavigate={onNavigate}
      />
    </>
  );
}
