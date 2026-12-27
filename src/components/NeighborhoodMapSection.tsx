"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { NEIGHBORHOOD_HIGHLIGHTS } from "@/data/portfolio-data";

const NeighborhoodLeafletMap = dynamic(
  () => import("@/components/NeighborhoodLeafletMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] items-center justify-center bg-[#070A10] text-xs uppercase tracking-[0.2em] text-[#9BA3B0]">
        Loading Brickell Bay Map...
      </div>
    ),
  }
);

export function NeighborhoodMapSection() {
  const [activeId, setActiveId] = useState(NEIGHBORHOOD_HIGHLIGHTS[0].id);

  return (
    <section
      id="neighborhood"
      className="solenne-map relative border-t border-white/10 bg-[#070A10] px-6 py-24 md:px-12 lg:px-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D4AF6A]">
              PRIME WATERFRONT ADDRESS
            </p>
            <h2 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[#F5F3EF] md:text-5xl">
              Brickell Bay &amp; Beyond
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#9BA3B0]">
            Positioned on Biscayne Bay moments from Miami&apos;s cultural landmarks,
            Michelin dining, and private aviation corridors.
          </p>
        </div>

        <div className="glass-panel grid grid-cols-1 overflow-hidden lg:grid-cols-12">
          <div className="border-b border-white/10 lg:col-span-4 lg:border-b-0 lg:border-r">
            {NEIGHBORHOOD_HIGHLIGHTS.map((item) => {
              const active = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`flex w-full items-start gap-3 border-b border-white/10 px-6 py-4 text-left transition-colors last:border-b-0 ${
                    active
                      ? "bg-[#D4AF6A]/10"
                      : "hover:bg-white/[0.03]"
                  }`}
                >
                  <MapPin
                    className={`mt-1 h-4 w-4 shrink-0 ${
                      active ? "text-[#D4AF6A]" : "text-[#9BA3B0]/70"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] uppercase tracking-[0.18em] text-[#D4AF6A]">
                        {item.category}
                      </span>
                      <span className="text-[10px] text-[#9BA3B0]">
                        {item.distance}
                      </span>
                    </div>
                    <p className="mt-0.5 font-serif text-xl text-[#F5F3EF]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#9BA3B0]">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="h-[440px] lg:col-span-8 lg:h-auto">
            <NeighborhoodLeafletMap
              highlights={NEIGHBORHOOD_HIGHLIGHTS}
              activeId={activeId}
              onSelect={setActiveId}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
