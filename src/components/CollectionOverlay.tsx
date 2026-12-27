"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import type { ResidenceDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type OverlayTab = "residences" | "penthouses" | "amenities" | null;

export interface CollectionOverlayProps {
  activeTab: OverlayTab;
  onClose: () => void;
  residences: ResidenceDTO[];
  onSelectResidence: (residence: ResidenceDTO) => void;
  onRequestTour: (residence?: ResidenceDTO | null) => void;
}

interface AmenityItem {
  index: string;
  level: string;
  title: string;
  description: string;
}

const AMENITIES: AmenityItem[] = [
  {
    index: "01",
    level: "BAYFRONT TERRACE · LEVEL 03",
    title: "Bayfront Infinity Pool & Cabanas",
    description:
      "A 120-foot zero-edge saltwater pool suspended above Brickell Bay, framed by limestone sun decks, shaded private cabanas, and discreet poolside service.",
  },
  {
    index: "02",
    level: "DEEP-WATER ACCESS · MARINA",
    title: "Private Yacht Slip Marina",
    description:
      "Dedicated residents-only slips accommodating vessels up to 85 feet, with dockmaster concierge, shore power, and direct access to Biscayne Bay.",
  },
  {
    index: "03",
    level: "WELLNESS SANCTUARY · LEVEL 04",
    title: "Thermal Spa & Hammam",
    description:
      "Marble-lined vitality pools, eucalyptus steam rooms, dry cedar saunas, and private treatment suites curated for restorative daily ritual.",
  },
  {
    index: "04",
    level: "CROWN LEVEL · FLOOR 32",
    title: "Residents' Sky Lounge & Wine Vault",
    description:
      "Double-height panoramic salon overlooking Miami Beach and the Atlantic horizon, accompanied by temperature-controlled private tasting cellars.",
  },
  {
    index: "05",
    level: "ARRIVAL COURT · LEVEL 01",
    title: "24-Hour Concierge & Valet",
    description:
      "White-glove porte-cochère arrival with round-the-clock estate management, private chauffeurs, aviation coordination, and bespoke residence care.",
  },
  {
    index: "06",
    level: "PERFORMANCE STUDIO · LEVEL 04",
    title: "Private Fitness Atelier",
    description:
      "Sun-drenched movement studio appointed with custom strength apparatus, private Pilates reformers, recovery cryotherapy, and bayfront stretching terraces.",
  },
];

const OVERLAY_META: Record<
  Exclude<OverlayTab, null>,
  { eyebrow: string; title: string; description: string }
> = {
  residences: {
    eyebrow: "THE COLLECTION · BRICKELL BAY",
    title: "Residences",
    description:
      "Select any residence below to enter its architectural cutaway and explore curated interior rooms.",
  },
  penthouses: {
    eyebrow: "THE CROWN SERIES · FLOOR 31",
    title: "Penthouses",
    description:
      "Full-floor corner sanctuaries crafted with wraparound terraces, travertine finishes, and unobstructed bay-to-ocean exposures.",
  },
  amenities: {
    eyebrow: "WATERFRONT LIFESTYLE",
    title: "Amenities",
    description:
      "Private club-level environments conceived for stillness, arrival, and effortless living along Brickell Bay.",
  },
};

export function CollectionOverlay({
  activeTab,
  onClose,
  residences,
  onSelectResidence,
  onRequestTour,
}: CollectionOverlayProps) {
  React.useEffect(() => {
    if (!activeTab) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, onClose]);

  const sortedResidences = React.useMemo(
    () => [...residences].sort((a, b) => b.floorNumber - a.floorNumber),
    [residences]
  );

  const penthouses = React.useMemo(() => {
    const flagged = sortedResidences.filter((r) => r.type === "penthouse");
    if (flagged.length > 0) return flagged;
    return sortedResidences.slice(0, 1);
  }, [sortedResidences]);

  const meta = activeTab ? OVERLAY_META[activeTab] : null;

  return (
    <AnimatePresence>
      {activeTab && meta && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center md:items-stretch md:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={meta.title}
        >
          {/* Backdrop */}
          <motion.div
            key="collection-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="absolute inset-0 bg-[#070A10]/65 backdrop-blur-sm"
          />

          {/* Bottom Sheet on Mobile / Right-side Drawer on Desktop */}
          <motion.aside
            key="collection-drawer"
            initial={{ y: "100%", opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.92 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel-strong relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-2xl border-t border-white/15 shadow-[0_-24px_80px_rgba(0,0,0,0.7)] md:h-full md:max-h-none md:max-w-2xl md:rounded-none md:border-y-0 md:border-r-0 md:border-l md:shadow-[-24px_0_80px_rgba(0,0,0,0.65)]"
          >
            {/* Mobile Sheet Handle */}
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-white/25 md:hidden" />
            {/* Gold hairline accent */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-[#D4AF6A]/45 to-transparent" />

            {/* Header */}
            <div className="flex items-start justify-between border-b border-white/10 px-6 pb-6 pt-7 sm:px-10 sm:pt-9">
              <div className="max-w-lg">
                <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                  {meta.eyebrow}
                </p>
                <h2 className="mt-2 font-serif text-4xl font-light tracking-[-0.015em] text-[#F5F3EF] sm:text-5xl">
                  {meta.title}
                </h2>
                <p className="mt-2.5 font-sans text-xs leading-relaxed text-[#9BA3B0]">
                  {meta.description}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none border border-white/15 bg-white/[0.03] text-[#9BA3B0] transition-colors hover:border-[#D4AF6A]/60 hover:text-[#F5F3EF] cursor-pointer"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10 sm:py-8">
              {activeTab === "residences" && (
                <div className="divide-y divide-white/10 border-t border-b border-white/10">
                  {sortedResidences.length === 0 ? (
                    <p className="py-12 text-center font-sans text-xs uppercase tracking-[0.18em] text-[#9BA3B0]">
                      Collection details loading...
                    </p>
                  ) : (
                    sortedResidences.map((residence) => {
                      const isPenthouse = residence.type === "penthouse";
                      const isAvailable =
                        residence.status.toLowerCase().includes("available") ||
                        residence.status.toLowerCase().includes("featured") ||
                        residence.status.toLowerCase().includes("private");

                      return (
                        <button
                          key={residence.id}
                          type="button"
                          onClick={() => onSelectResidence(residence)}
                          className="group flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:bg-white/[0.03] px-2 -mx-2 cursor-pointer"
                        >
                          <div className="flex items-center gap-5 sm:gap-7 min-w-0">
                            {/* Floor numeral */}
                            <div className="w-12 shrink-0">
                              <span className="block font-sans text-[9px] uppercase tracking-[0.2em] text-[#9BA3B0]">
                                FL
                              </span>
                              <span className="font-serif text-3xl font-light leading-none text-[#F5F3EF] group-hover:text-[#D4AF6A] transition-colors">
                                {residence.floorNumber}
                              </span>
                            </div>

                            {/* Info */}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 shrink-0",
                                    isAvailable ? "bg-[#D4AF6A]" : "bg-[#9BA3B0]/50"
                                  )}
                                />
                                <span className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#D4AF6A]">
                                  {isPenthouse ? "PENTHOUSE" : residence.unitCode}
                                </span>
                                <span className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#9BA3B0]">
                                  · {residence.status}
                                </span>
                              </div>

                              <h3 className="mt-1 truncate font-serif text-2xl font-light text-[#F5F3EF]">
                                {residence.title}
                              </h3>

                              <p className="mt-1 font-sans text-[11px] uppercase tracking-[0.14em] text-[#9BA3B0]">
                                {residence.bedrooms} BD · {residence.bathrooms} BA ·{" "}
                                {residence.sqft.toLocaleString()} SQ FT
                              </p>
                            </div>
                          </div>

                          {/* Price + arrow */}
                          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                            <span className="border border-white/15 bg-white/[0.04] px-3 py-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-[#F5F3EF] group-hover:border-[#D4AF6A]/50 transition-colors">
                              {residence.priceLabel}
                            </span>
                            <ArrowUpRight className="h-4 w-4 text-[#9BA3B0] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D4AF6A]" />
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {activeTab === "penthouses" && (
                <div className="space-y-8">
                  {penthouses.map((penthouse) => (
                    <article
                      key={penthouse.id}
                      className="border border-white/12 bg-white/[0.02]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-[#0B0F17]">
                        <Image
                          src={penthouse.cutawayImageUrl || "/images/cutaway-penthouse.png"}
                          alt={`Floor ${penthouse.floorNumber} ${penthouse.title}`}
                          fill
                          sizes="(max-width: 672px) 100vw, 640px"
                          className="object-cover transition-transform duration-700 hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A10]/80 via-transparent to-transparent" />
                        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
                          <div>
                            <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                              FLOOR {penthouse.floorNumber} · {penthouse.unitCode}
                            </p>
                            <h3 className="mt-1 font-serif text-3xl font-light text-[#F5F3EF]">
                              {penthouse.title}
                            </h3>
                          </div>
                          <span className="border border-[#D4AF6A]/45 bg-[#070A10]/70 px-3 py-1 font-sans text-[10px] uppercase tracking-[0.16em] text-[#F5F3EF] backdrop-blur-sm">
                            {penthouse.priceLabel}
                          </span>
                        </div>
                      </div>

                      <div className="p-6 sm:p-7">
                        <div className="grid grid-cols-3 gap-4 border-b border-white/10 pb-5">
                          <div>
                            <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                              Bedrooms
                            </p>
                            <p className="mt-1 font-serif text-2xl font-light text-[#F5F3EF]">
                              {penthouse.bedrooms} Suites
                            </p>
                          </div>
                          <div>
                            <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                              Bathrooms
                            </p>
                            <p className="mt-1 font-serif text-2xl font-light text-[#F5F3EF]">
                              {penthouse.bathrooms} Bath
                            </p>
                          </div>
                          <div>
                            <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                              Interior
                            </p>
                            <p className="mt-1 font-serif text-2xl font-light text-[#F5F3EF]">
                              {penthouse.sqft.toLocaleString()} sf
                            </p>
                          </div>
                        </div>

                        <p className="mt-5 font-sans text-sm leading-relaxed text-[#9BA3B0]">
                          {penthouse.description}
                        </p>

                        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                          <Button
                            type="button"
                            variant="default"
                            size="lg"
                            className="flex-1"
                            onClick={() => onSelectResidence(penthouse)}
                          >
                            Explore Cutaway
                          </Button>
                          <Button
                            type="button"
                            variant="gold"
                            size="lg"
                            className="flex-1"
                            onClick={() => onRequestTour(penthouse)}
                          >
                            Private Tour
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {activeTab === "amenities" && (
                <div className="divide-y divide-white/10 border-t border-b border-white/10">
                  {AMENITIES.map((amenity) => (
                    <div key={amenity.index} className="flex gap-5 py-6 sm:gap-7">
                      <span className="w-8 shrink-0 font-serif text-2xl font-light leading-none text-[#D4AF6A]/85 pt-0.5">
                        {amenity.index}
                      </span>
                      <div>
                        <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]">
                          {amenity.level}
                        </p>
                        <h3 className="mt-1.5 font-serif text-2xl font-light text-[#F5F3EF]">
                          {amenity.title}
                        </h3>
                        <p className="mt-2 font-sans text-xs leading-relaxed text-[#9BA3B0]">
                          {amenity.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-col gap-3 border-t border-white/10 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-10">
              <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]">
                The Solenne · Brickell Bay, Miami
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRequestTour(null)}
              >
                Schedule Private Tour
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
