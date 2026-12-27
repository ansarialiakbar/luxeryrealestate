"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { ResidenceDTO } from "@/lib/types";

interface TowerViewProps {
  residences: ResidenceDTO[];
  onSelectFloor: (residence: ResidenceDTO) => void;
}

export function TowerView({ residences, onSelectFloor }: TowerViewProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [zoomTarget, setZoomTarget] = useState<{
    residence: ResidenceDTO;
    originY: number;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sortedResidences = useMemo(
    () => [...residences].sort((a, b) => b.floorNumber - a.floorNumber),
    [residences]
  );

  const activeResidence = useMemo(
    () => residences.find((r) => r.id === activeId) ?? null,
    [residences, activeId]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleEnterResidence = (residence: ResidenceDTO) => {
    if (zoomTarget) return;
    const originY = residence.hoverBandTopPct + residence.hoverBandHeightPct / 2;
    setActiveId(residence.id);
    setZoomTarget({ residence, originY });

    timerRef.current = setTimeout(() => {
      onSelectFloor(residence);
    }, 620);
  };

  return (
    <section
      className="relative h-screen w-screen overflow-hidden bg-[#070A10]"
      aria-label="The Solenne tower explorer"
    >
      {/* Background Tower with Cinematic Zoom */}
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={{
          transformOrigin: zoomTarget
            ? `50% ${zoomTarget.originY}%`
            : "50% 50%",
        }}
        initial={{ scale: 1.04, opacity: 0.9 }}
        animate={
          zoomTarget
            ? { scale: 2.4, opacity: 0 }
            : { scale: 1.0, opacity: 1 }
        }
        transition={
          zoomTarget
            ? { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/tower-twilight.png"
          alt="The Solenne luxury residential tower at twilight in Brickell Bay, Miami"
          className="h-full w-full object-cover object-center select-none pointer-events-none"
          draggable={false}
        />

        {/* Interactive Floor Hit-Zones aligned to tower facade */}
        <div className="absolute inset-y-0 left-[22%] right-[22%] sm:left-[32%] sm:right-[32%] lg:left-[40%] lg:right-[40%] z-10">
          {sortedResidences.map((residence) => {
            const isHovered = activeId === residence.id;
            return (
              <button
                key={residence.id}
                type="button"
                onMouseEnter={() => !zoomTarget && setActiveId(residence.id)}
                onMouseLeave={() => !zoomTarget && setActiveId(null)}
                onFocus={() => !zoomTarget && setActiveId(residence.id)}
                onClick={() => handleEnterResidence(residence)}
                style={{
                  top: `${residence.hoverBandTopPct}%`,
                  height: `${residence.hoverBandHeightPct}%`,
                }}
                className="group absolute inset-x-0 cursor-pointer focus:outline-none"
                aria-label={`Floor ${residence.floorNumber}: ${residence.title}, ${residence.priceLabel}`}
              >
                <span
                  className={`block h-full w-full transition-all duration-300 ${
                    isHovered
                      ? "bg-gradient-to-r from-transparent via-[#D4AF6A]/28 to-transparent border-y border-[#D4AF6A]/60 shadow-[0_0_40px_rgba(212,175,106,0.35)]"
                      : "bg-transparent border-y border-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Ambient Scrims for Legibility */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#070A10]/70 via-[#070A10]/25 to-transparent z-20" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#070A10]/85 via-[#070A10]/30 to-transparent z-20" />

      {/* Floating Glassmorphic Info Card */}
      <AnimatePresence mode="wait">
        {activeResidence && !zoomTarget && (
          <motion.aside
            key={activeResidence.id}
            initial={{ opacity: 0, x: 18, y: "-50%" }}
            animate={{ opacity: 1, x: 0, y: "-50%" }}
            exit={{ opacity: 0, x: 12, y: "-50%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => handleEnterResidence(activeResidence)}
            className="glass-panel fixed top-1/2 right-4 sm:right-[6%] lg:right-[9%] z-30 w-[260px] sm:w-[290px] p-6 cursor-pointer transition-colors hover:border-[#D4AF6A]/45"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[10px] tracking-[0.22em] text-[#D4AF6A] uppercase font-medium">
                FLOOR {activeResidence.floorNumber}
              </span>
              <span className="text-[9px] tracking-[0.18em] text-[#9BA3B0] uppercase">
                {activeResidence.unitCode}
              </span>
            </div>

            <div className="font-serif text-6xl font-normal leading-none text-[#F5F3EF] mb-3">
              {activeResidence.floorNumber}
            </div>

            <h2 className="font-serif text-2xl font-normal text-[#F5F3EF] leading-tight mb-1.5">
              {activeResidence.title}
            </h2>

            <p className="text-xs text-[#9BA3B0] tracking-wide mb-4">
              {activeResidence.bedrooms} Bed · {activeResidence.bathrooms} Bath ·{" "}
              {activeResidence.sqft.toLocaleString()} SF
            </p>

            <div className="inline-flex items-center gap-1.5 border border-[#D4AF6A]/45 bg-[#D4AF6A]/12 px-2.5 py-1 text-[10px] tracking-[0.16em] text-[#D4AF6A] uppercase mb-5">
              <span>{activeResidence.status}</span>
              <span className="text-[#D4AF6A]/60">·</span>
              <span>{activeResidence.priceLabel}</span>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/10 text-[10px] tracking-[0.2em] uppercase text-[#F5F3EF]">
              <span>ENTER RESIDENCE</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#D4AF6A]" />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Bottom-Left Helper Text */}
      <div className="fixed bottom-7 left-5 sm:left-8 lg:left-12 z-30 pointer-events-none">
        <p className="text-[10px] tracking-[0.22em] text-[#9BA3B0] uppercase">
          HOVER A FLOOR TO EXPLORE
        </p>
      </div>

      {/* Bottom-Right Vertical Quick-Floor Selector */}
      <nav
        className="fixed bottom-7 right-5 sm:right-8 lg:right-12 z-30 flex flex-col items-end gap-2.5"
        aria-label="Quick floor selector"
      >
        {sortedResidences.map((residence) => {
          const isActive = activeId === residence.id;
          return (
            <button
              key={residence.id}
              type="button"
              onMouseEnter={() => !zoomTarget && setActiveId(residence.id)}
              onFocus={() => !zoomTarget && setActiveId(residence.id)}
              onClick={() => handleEnterResidence(residence)}
              className="group flex items-center gap-3 cursor-pointer focus:outline-none"
              aria-label={`Select floor ${residence.floorNumber}`}
            >
              <span
                className={`text-[10px] tracking-[0.2em] uppercase transition-colors ${
                  isActive
                    ? "text-[#D4AF6A]"
                    : "text-[#9BA3B0]/80 group-hover:text-[#F5F3EF]"
                }`}
              >
                {residence.floorNumber}
              </span>
              <span
                className={`block transition-all duration-300 ${
                  isActive
                    ? "h-1.5 w-6 bg-[#D4AF6A] shadow-[0_0_12px_rgba(212,175,106,0.7)]"
                    : "h-1.5 w-1.5 rounded-full bg-white/40 group-hover:bg-[#D4AF6A]"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </section>
  );
}
