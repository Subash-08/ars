"use client";
import { Copy, useCopy } from "@/components/site-language";


import React from "react";
import { Dialog } from "./dialog";
import Link from "next/link";
import type { Language } from "@/lib/translations";
import { X } from "lucide-react";

const menuGroups = [
  ["Explore vehicles", [
    ["Explore All Models", "/e-luna"], ["Compare Specifications", "/e-luna#specs-matrix"],
    ["Book a Test Ride", "/book-test-ride"], ["Locate Showrooms", "/showrooms"],
  ]],
  ["Customer support", [
    ["Service Enquiries", "/ownership#service"], ["Warranty & Support", "/ownership#warranty"],
    ["Home Charging Guide", "/ownership#charging-guide"], ["Ownership FAQs", "/ownership#faq-section"],
  ]],
  ["Tools & services", [
    ["EMI Calculator", "/finance-offers#emi-calculator"], ["Fuel Savings Calculator", "/finance-offers#savings-calculator"],
    ["Exchange Valuation", "/finance-offers#exchange-estimator"], ["Finance Enquiries", "/book-test-ride?inquiry=finance"],
  ]],
  ["About ARS Motors", [
    ["About Us", "/about"], ["Salem Showrooms", "/showrooms"], ["Exclusive Offers", "/finance-offers#offers"],
    ["Contact Us", "/book-test-ride?inquiry=enquiry"],
  ]],
] as const;

interface MegaMenuProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (sectionId: string) => void;
}

export function MegaMenu({ isOpen, onClose, onNavigate }: MegaMenuProps) {
  const translate = useCopy();

  if (!isOpen) return null;

  const handleLinkClick = (sectionId: string) => {
    onClose();
    onNavigate(sectionId);
  };

  return (
    <Dialog title={translate("Site navigation")} onClose={onClose}><div className="fixed inset-0 z-50 bg-[#0c0e12]/95 backdrop-blur-2xl text-white overflow-y-auto animate-fadeIn">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 min-h-screen flex flex-col justify-between">
        {/* Top Header Bar matching Screenshot 3 */}
        <div className="flex items-center justify-between pb-6 border-b border-white/[0.08]">
          <div className="flex items-center space-x-6">
            {/* Brand Logo */}
            <div className="flex items-center space-x-3">
              <span className="text-2xl font-black tracking-widest text-white uppercase font-sans">
                ARS MOTORS
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Kinetic
              </span>
            </div>

            {/* Quick Model Links in Header */}
            <div className="hidden md:flex items-center space-x-4 text-xs font-bold text-slate-300">
              <button
                onClick={() => handleLinkClick("/e-luna/kinetic-e-luna-pro-x3")}
                className="hover:text-white flex items-center space-x-1"
              >
                <span>E-Luna PRO X3</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-sky-500 text-black font-extrabold">
                  <Copy>{"New"}</Copy>
                </span>
              </button>
              <button
                onClick={() => handleLinkClick("/e-luna/e-luna-commercial-cargo")}
                className="hover:text-white"
              >
                <Copy>{"Commercial Cargo"}</Copy>
              </button>
              <button
                onClick={() => handleLinkClick("/e-luna/e-luna-city-commuter")}
                className="hover:text-white"
              >
                <Copy>{"City Commuter"}</Copy>
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white transition-colors"
              title={translate("Close Menu")}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <nav aria-label={translate("Site navigation")} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 py-10">
          {menuGroups.map(([heading, items]) => (
            <div key={heading}>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400"><Copy>{heading}</Copy></h4>
              <ul className="space-y-3 text-sm font-semibold text-slate-200">
                {items.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} onClick={onClose} className="inline-block py-1 hover:text-emerald-400 transition-colors">
                      <Copy>{label}</Copy>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Model Cards Showcase Row matching Screenshot 3 with REAL photo thumbnails */}
        <div className="pt-6 pb-2 border-t border-white/[0.08]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Model Card 1 */}
            <div
              role="button" tabIndex={0} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();handleLinkClick("/e-luna/kinetic-e-luna-pro-x3");}}}
              onClick={() => handleLinkClick("/e-luna/kinetic-e-luna-pro-x3")}
              className="cursor-pointer group relative rounded-2xl p-4 bg-gradient-to-b from-[#181d26] to-[#0f1218] border border-white/[0.08] hover:border-white/30 transition-all flex items-center space-x-4"
            >
              <div className="w-24 h-18 rounded-xl bg-neutral-900 overflow-hidden flex items-center justify-center border border-white/10">
                <img
                  src="/assets/bikes/studio-yellow-hd.jpg"
                  alt="E-Luna PRO X3"
                  className="w-full h-full object-cover p-0.5 group-hover:scale-105 transition-transform"
                />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h5 className="font-extrabold text-sm text-white group-hover:text-neutral-200 transition-colors">
                    E-Luna PRO X3
                  </h5>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-blue-500 text-white font-extrabold">
                    <Copy>{"New"}</Copy>
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5"><Copy>{"Everyday riding & errands"}</Copy></p>
                <span className="text-xs font-bold text-white mt-1 block">
                  <Copy>{"View bike details"}</Copy>
                </span>
              </div>
            </div>

            {/* Model Card 2 */}
            <div
              role="button" tabIndex={0} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();handleLinkClick("/e-luna/e-luna-commercial-cargo");}}}
              onClick={() => handleLinkClick("/e-luna/e-luna-commercial-cargo")}
              className="cursor-pointer group relative rounded-2xl p-4 bg-gradient-to-b from-[#181d26] to-[#0f1218] border border-white/[0.08] hover:border-white/30 transition-all flex items-center space-x-4"
            >
              <div className="w-24 h-18 rounded-xl bg-neutral-900 overflow-hidden flex items-center justify-center border border-white/10">
                <img
                  src="/assets/bikes/cargo-heavy-hd.jpg"
                  alt={translate("Commercial Cargo")}
                  className="w-full h-full object-cover p-0.5 group-hover:scale-105 transition-transform"
                />
              </div>
              <div>
                <h5 className="font-extrabold text-sm text-white group-hover:text-neutral-200 transition-colors">
                  <Copy>{"Commercial Cargo"}</Copy>
                </h5>
                <p className="text-xs text-neutral-400 mt-0.5"><Copy>{"Delivery & business use"}</Copy></p>
                <span className="text-xs font-bold text-white mt-1 block">
                  <Copy>{"View bike details"}</Copy>
                </span>
              </div>
            </div>

            {/* Model Card 3 */}
            <div
              role="button" tabIndex={0} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();handleLinkClick("/e-luna/e-luna-city-commuter");}}}
              onClick={() => handleLinkClick("/e-luna/e-luna-city-commuter")}
              className="cursor-pointer group relative rounded-2xl p-4 bg-gradient-to-b from-[#181d26] to-[#0f1218] border border-white/[0.08] hover:border-white/30 transition-all flex items-center space-x-4"
            >
              <div className="w-24 h-18 rounded-xl bg-neutral-900 overflow-hidden flex items-center justify-center border border-white/10">
                <img
                  src="/assets/bikes/commuter-family-hd.jpg"
                  alt={translate("City Commuter")}
                  className="w-full h-full object-cover p-0.5 group-hover:scale-105 transition-transform"
                />
              </div>
              <div>
                <h5 className="font-extrabold text-sm text-white group-hover:text-neutral-200 transition-colors">
                  <Copy>{"City Commuter"}</Copy>
                </h5>
                <p className="text-xs text-neutral-400 mt-0.5"><Copy>{"Local trips & family errands"}</Copy></p>
                <span className="text-xs font-bold text-white mt-1 block">
                  <Copy>{"View bike details"}</Copy>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div></Dialog>
  );
}
