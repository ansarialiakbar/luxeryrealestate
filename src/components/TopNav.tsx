"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { OverlayTab } from "@/components/CollectionOverlay";

interface TopNavProps {
  activeTab: OverlayTab;
  onGoHome: () => void;
  onOpenTab: (tab: Exclude<OverlayTab, null>) => void;
  onRequestTour: () => void;
}

const NAV_LINKS: { label: string; tab: Exclude<OverlayTab, null> }[] = [
  { label: "RESIDENCES", tab: "residences" },
  { label: "PENTHOUSES", tab: "penthouses" },
  { label: "AMENITIES", tab: "amenities" },
];

export function TopNav({
  activeTab,
  onGoHome,
  onOpenTab,
  onRequestTour,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleTabClick = (tab: Exclude<OverlayTab, null>) => {
    setMobileOpen(false);
    onOpenTab(tab);
  };

  const handleHomeClick = () => {
    setMobileOpen(false);
    onGoHome();
  };

  const handleTourClick = () => {
    setMobileOpen(false);
    onRequestTour();
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-[72px] border-b border-white/10 backdrop-blur-md bg-[#070A10]/35">
      <div className="h-full w-full px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={handleHomeClick}
          className="group flex items-baseline gap-3 sm:gap-4 text-left focus:outline-none cursor-pointer"
          aria-label="The Solenne — Return to tower view"
        >
          <span className="font-serif text-[22px] md:text-[25px] tracking-[0.12em] font-normal text-[#F5F3EF] transition-colors group-hover:text-[#D4AF6A] whitespace-nowrap">
            THE SOLENNE
          </span>
          <span className="hidden sm:inline text-[10px] tracking-[0.22em] text-[#9BA3B0] uppercase whitespace-nowrap">
            BRICKELL BAY · MIAMI
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:flex items-center gap-7 lg:gap-9"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => handleTabClick(item.tab)}
                className={`relative py-1 text-[11px] tracking-[0.18em] uppercase transition-colors cursor-pointer ${
                  isActive
                    ? "text-[#D4AF6A]"
                    : "text-[#F5F3EF]/80 hover:text-[#D4AF6A]"
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute bottom-0 inset-x-0 h-px bg-[#D4AF6A]"
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleTourClick}
            className="bg-[#F5F3EF] text-[#0B0F17] hover:bg-[#D4AF6A] transition-colors px-5 py-2.5 text-[10px] font-medium tracking-[0.2em] uppercase cursor-pointer whitespace-nowrap"
          >
            PRIVATE TOUR
          </button>
        </nav>

        {/* Mobile Actions (min 44px touch targets) */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={handleTourClick}
            className="min-h-[44px] bg-[#F5F3EF] text-[#0B0F17] hover:bg-[#D4AF6A] transition-colors px-4 text-[10px] font-medium tracking-[0.18em] uppercase cursor-pointer whitespace-nowrap"
          >
            TOUR
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-11 w-11 items-center justify-center text-[#F5F3EF]/90 hover:text-[#D4AF6A] transition-colors border border-white/15 bg-black/30 cursor-pointer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden glass-panel-strong border-b border-white/15 px-6 py-5"
          >
            <div className="flex flex-col gap-4">
              <span className="text-[10px] tracking-[0.22em] text-[#9BA3B0] uppercase pb-2 border-b border-white/10">
                BRICKELL BAY · MIAMI
              </span>
              {NAV_LINKS.map((item) => {
                const isActive = activeTab === item.tab;
                return (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => handleTabClick(item.tab)}
                    className={`text-left py-1.5 text-[11px] tracking-[0.2em] uppercase transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#D4AF6A]"
                        : "text-[#F5F3EF]/85 hover:text-[#D4AF6A]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleTourClick}
                className="mt-2 w-full bg-[#F5F3EF] text-[#0B0F17] hover:bg-[#D4AF6A] transition-colors px-5 py-3 text-[10px] font-medium tracking-[0.2em] uppercase cursor-pointer"
              >
                PRIVATE TOUR
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
