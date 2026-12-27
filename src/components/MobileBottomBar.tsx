"use client";

import { Building2, Calculator, Layers, MessageCircle } from "lucide-react";

interface MobileBottomBarProps {
  onInspectFloors: () => void;
  onBookTour: () => void;
}

export function MobileBottomBar({
  onInspectFloors,
  onBookTour,
}: MobileBottomBarProps) {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Mobile quick actions"
      className="glass-panel-strong fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-white/15 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <button
        type="button"
        onClick={onInspectFloors}
        className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] text-[#F5F3EF]/85 active:text-[#D4AF6A]"
      >
        <Layers className="h-4 w-4 text-[#D4AF6A]" />
        Floors
      </button>

      <button
        type="button"
        onClick={() => scrollTo("listings")}
        className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] text-[#F5F3EF]/85 active:text-[#D4AF6A]"
      >
        <Building2 className="h-4 w-4 text-[#9BA3B0]" />
        Listings
      </button>

      <button
        type="button"
        onClick={() => scrollTo("calculator")}
        className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] text-[#F5F3EF]/85 active:text-[#D4AF6A]"
      >
        <Calculator className="h-4 w-4 text-[#9BA3B0]" />
        EMI
      </button>

      <a
        href="https://wa.me/13055550194?text=Hello%20The%20Solenne%20concierge%2C%20I%20would%20like%20to%20inquire%20about%20available%20residences."
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] text-[#F5F3EF]/85 active:text-[#D4AF6A]"
      >
        <MessageCircle className="h-4 w-4 text-[#9BA3B0]" />
        Chat
      </a>

      <button
        type="button"
        onClick={onBookTour}
        className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 bg-[#F5F3EF] text-[9px] font-medium uppercase tracking-[0.14em] text-[#0B0F17] active:bg-[#D4AF6A]"
      >
        Book
        <span>Tour</span>
      </button>
    </nav>
  );
}
