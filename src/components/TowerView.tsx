"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, Moon, Sun } from "lucide-react";
import type { ResidenceDTO } from "@/lib/types";

interface TowerViewProps {
  residences: ResidenceDTO[];
  onSelectFloor: (residence: ResidenceDTO) => void;
}

interface TowerHotspot {
  id: string;
  label: string;
  eyebrow: string;
  spec: string;
  x: number; // % across container
  y: number; // % down container
}

const TOWER_HOTSPOTS: TowerHotspot[] = [
  {
    id: "rooftop-terrace",
    label: "Rooftop Terrace",
    eyebrow: "LEVEL 35 · CROWN DECK",
    spec: "Private sky lounge, heated plunge pools, and 360° Biscayne Bay sunset deck.",
    x: 44,
    y: 11.5,
  },
  {
    id: "living-pavilion",
    label: "Living Pavilion",
    eyebrow: "LEVEL 18 · SKY ATRIUM",
    spec: "Double-height residents' salon with travertine bar, library, and bayfront veranda.",
    x: 56,
    y: 44.5,
  },
  {
    id: "infinity-pool",
    label: "Pool",
    eyebrow: "LEVEL 02 · WATERFRONT PODIUM",
    spec: "110-ft cantilevered bayfront infinity pool with private shaded cabanas and marina slips.",
    x: 42,
    y: 84,
  },
];

function detectLowPowerOrNoWebGL(): boolean {
  if (typeof window === "undefined") return false;
  const prefersReduced = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (prefersReduced) return true;
  if (typeof navigator !== "undefined" && navigator.hardwareConcurrency <= 2) {
    return true;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    return !gl;
  } catch {
    return true;
  }
}

export function TowerView({ residences, onSelectFloor }: TowerViewProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [lighting, setLighting] = useState<"twilight" | "day">("twilight");
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [parallaxOffset, setParallaxOffset] = useState({ x: 0, y: 0 });
  const [useStaticFallback, setUseStaticFallback] = useState(false);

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

  const activeHotspot = useMemo(
    () => TOWER_HOTSPOTS.find((h) => h.id === activeHotspotId) ?? null,
    [activeHotspotId]
  );

  useEffect(() => {
    setUseStaticFallback(detectLowPowerOrNoWebGL());
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (useStaticFallback || zoomTarget) return;
    const x = (e.clientX / window.innerWidth - 0.5) * -12;
    const y = (e.clientY / window.innerHeight - 0.5) * -8;
    setParallaxOffset({ x, y });
  };

  const handleEnterResidence = (residence: ResidenceDTO) => {
    if (zoomTarget) return;
    const originY = residence.hoverBandTopPct + residence.hoverBandHeightPct / 2;
    setActiveId(residence.id);
    setActiveHotspotId(null);
    setZoomTarget({ residence, originY });

    timerRef.current = setTimeout(() => {
      onSelectFloor(residence);
    }, 620);
  };

  const scrollToListings = () => {
    const el = document.getElementById("listings");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="hero"
      onPointerMove={handlePointerMove}
      className="relative h-screen w-screen overflow-hidden bg-[#070A10]"
      aria-label="The Solenne tower explorer"
    >
      {/* Background Tower with Day/Twilight Crossfade + Lightweight Parallax Fallback */}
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
            : {
                scale: 1.02,
                opacity: 1,
                x: useStaticFallback ? 0 : parallaxOffset.x,
                y: useStaticFallback ? 0 : parallaxOffset.y,
              }
        }
        transition={
          zoomTarget
            ? { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Twilight Render */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/tower-twilight.png"
          alt="The Solenne luxury residential tower at twilight in Brickell Bay, Miami"
          className={`h-full w-full object-cover object-center select-none pointer-events-none transition-opacity duration-1000 ${
            lighting === "twilight" ? "opacity-100" : "opacity-0"
          }`}
          draggable={false}
        />

        {/* Daytime Render */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/tower-day.png"
          alt="The Solenne luxury residential tower in golden afternoon sunlight"
          className={`absolute inset-0 h-full w-full object-cover object-center select-none pointer-events-none transition-opacity duration-1000 ${
            lighting === "day" ? "opacity-100" : "opacity-0"
          }`}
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
                onMouseEnter={() => {
                  if (!zoomTarget) {
                    setActiveId(residence.id);
                    setActiveHotspotId(null);
                  }
                }}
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

        {/* 3 Interactive Pulsing Architectural Hotspots */}
        {!zoomTarget &&
          TOWER_HOTSPOTS.map((spot) => {
            const isOpen = activeHotspotId === spot.id;
            return (
              <div
                key={spot.id}
                style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
              >
                <button
                  type="button"
                  onMouseEnter={() => {
                    setActiveHotspotId(spot.id);
                    setActiveId(null);
                  }}
                  onMouseLeave={() => setActiveHotspotId(null)}
                  onClick={() => {
                    setActiveHotspotId((curr) =>
                      curr === spot.id ? null : spot.id
                    );
                    setActiveId(null);
                  }}
                  aria-label={spot.label}
                  className="group relative flex h-7 w-7 cursor-pointer items-center justify-center focus:outline-none"
                >
                  <span className="animate-hotspot-pulse absolute inset-0 rounded-full border border-[#D4AF6A]/80" />
                  <span
                    className={`h-2.5 w-2.5 rounded-full border border-[#070A10] transition-transform duration-300 ${
                      isOpen
                        ? "scale-125 bg-[#D4AF6A] shadow-[0_0_16px_rgba(212,175,106,1)]"
                        : "bg-[#F5F3EF] group-hover:scale-125 group-hover:bg-[#D4AF6A]"
                    }`}
                  />
                </button>
              </div>
            );
          })}
      </motion.div>

      {/* Ambient Scrims for Legibility */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-32 z-20 transition-colors duration-700 ${
          lighting === "twilight"
            ? "bg-gradient-to-b from-[#070A10]/70 via-[#070A10]/25 to-transparent"
            : "bg-gradient-to-b from-[#070A10]/55 via-[#070A10]/15 to-transparent"
        }`}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#070A10]/90 via-[#070A10]/35 to-transparent z-20" />

      {/* Floating Day / Twilight Lighting Switch */}
      <div className="glass-panel absolute left-5 top-[88px] z-30 inline-flex items-center p-1 sm:left-8 lg:left-12">
        <button
          type="button"
          onClick={() => setLighting("day")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.18em] transition-colors ${
            lighting === "day"
              ? "bg-[#F5F3EF] text-[#0B0F17]"
              : "text-[#9BA3B0] hover:text-[#F5F3EF]"
          }`}
          aria-label="Switch to daytime lighting"
        >
          <Sun className="h-3 w-3" />
          Day
        </button>
        <button
          type="button"
          onClick={() => setLighting("twilight")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.18em] transition-colors ${
            lighting === "twilight"
              ? "bg-[#D4AF6A] text-[#0B0F17]"
              : "text-[#9BA3B0] hover:text-[#F5F3EF]"
          }`}
          aria-label="Switch to twilight lighting"
        >
          <Moon className="h-3 w-3" />
          Twilight
        </button>
      </div>

      {/* Floating Hotspot Spec Card */}
      <AnimatePresence mode="wait">
        {activeHotspot && !zoomTarget && (
          <motion.aside
            key={activeHotspot.id}
            initial={{ opacity: 0, x: -14, y: "-50%" }}
            animate={{ opacity: 1, x: 0, y: "-50%" }}
            exit={{ opacity: 0, x: -10, y: "-50%" }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel pointer-events-none absolute left-5 top-1/2 z-30 w-[260px] p-5 sm:left-[6%] lg:left-[8%]"
          >
            <p className="text-[9px] font-medium uppercase tracking-[0.22em] text-[#D4AF6A]">
              {activeHotspot.eyebrow}
            </p>
            <h3 className="mt-1.5 font-serif text-2xl font-normal text-[#F5F3EF]">
              {activeHotspot.label}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#9BA3B0]">
              {activeHotspot.spec}
            </p>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Floating Glassmorphic Residence Info Card */}
      <AnimatePresence mode="wait">
        {activeResidence && !zoomTarget && (
          <motion.aside
            key={activeResidence.id}
            initial={{ opacity: 0, x: 18, y: "-50%" }}
            animate={{ opacity: 1, x: 0, y: "-50%" }}
            exit={{ opacity: 0, x: 12, y: "-50%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => handleEnterResidence(activeResidence)}
            className="glass-panel absolute top-1/2 right-4 sm:right-[6%] lg:right-[9%] z-30 w-[260px] sm:w-[290px] p-6 cursor-pointer transition-colors hover:border-[#D4AF6A]/45"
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
      <div className="absolute bottom-7 left-5 sm:left-8 lg:left-12 z-30 pointer-events-none">
        <p className="text-[10px] tracking-[0.22em] text-[#9BA3B0] uppercase">
          HOVER A FLOOR TO EXPLORE
        </p>
      </div>

      {/* Bottom-Center Scroll Cue */}
      <button
        type="button"
        onClick={scrollToListings}
        className="absolute bottom-6 left-1/2 z-30 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-[#F5F3EF]/75 transition-colors hover:text-[#D4AF6A] sm:flex"
      >
        <span>EXPLORE PORTFOLIO</span>
        <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#D4AF6A]" />
      </button>

      {/* Bottom-Right Vertical Quick-Floor Selector */}
      <nav
        className="absolute bottom-7 right-5 sm:right-8 lg:right-12 z-30 flex flex-col items-end gap-2.5"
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
