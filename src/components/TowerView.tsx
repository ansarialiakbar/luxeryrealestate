"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, Loader2, Moon, Sun } from "lucide-react";
import type { ResidenceDTO } from "@/lib/types";

type InspectionPhase = "idle" | "zooming-in" | "inspecting" | "zooming-out";

interface TowerViewProps {
  residences: ResidenceDTO[];
  onSelectFloor: (residence: ResidenceDTO) => void;
  lastVisitedFloorId?: number | null;
  highlightReturn?: boolean;
  inspectionPhase?: InspectionPhase;
  onPhaseChange?: (phase: InspectionPhase) => void;
  onClearReturnHighlight?: () => void;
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
    y: 12.5,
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
    y: 82,
  },
];

interface PointerTrack {
  id: number;
  x: number;
  y: number;
  time: number;
  targetFloorId?: number;
  targetHotspotId?: string;
}

const TAP_MAX_DISTANCE_PX = 10;
const TAP_MAX_DURATION_MS = 350;
const ZOOM_IN_DURATION_MS = 780;
const ZOOM_IN_OVERLAP_MS = 685; // ~88% completion for seamless drawer entrance
const ZOOM_OUT_DURATION_MS = 620;

function detectLowPowerOrTouchOnly(): boolean {
  if (typeof window === "undefined") return true;
  const prefersReduced = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
  if (prefersReduced || isCoarsePointer) return true;
  if (typeof navigator !== "undefined" && navigator.hardwareConcurrency <= 2) {
    return true;
  }
  return false;
}

export function TowerView({
  residences,
  onSelectFloor,
  lastVisitedFloorId = null,
  highlightReturn = false,
  inspectionPhase = "idle",
  onPhaseChange,
  onClearReturnHighlight,
}: TowerViewProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [returningFloorId, setReturningFloorId] = useState<number | null>(null);
  const [pendingFloorId, setPendingFloorId] = useState<number | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [lighting, setLighting] = useState<"twilight" | "day">("twilight");
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [parallaxOffset, setParallaxOffset] = useState({ x: 0, y: 0 });
  const [disableParallax, setDisableParallax] = useState(true);
  const [isPointerFine, setIsPointerFine] = useState(false);
  const [imageReady, setImageReady] = useState(false);

  const [zoomTarget, setZoomTarget] = useState<{
    residence: ResidenceDTO;
    originY: number;
  } | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const twilightImgRef = useRef<HTMLImageElement | null>(null);
  const pointerTrackRef = useRef<PointerTrack | null>(null);
  const handledPointerTapRef = useRef(false);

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
    setDisableParallax(detectLowPowerOrTouchOnly());
    setIsPointerFine(window.matchMedia?.("(pointer: fine)").matches ?? false);

    const updateViewport = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport, { passive: true });

    // Handle images already loaded/cached before React hydration attached onLoad
    if (twilightImgRef.current?.complete && twilightImgRef.current.naturalWidth > 0) {
      setImageReady(true);
    }
    const safetyTimer = setTimeout(() => {
      setImageReady(true);
    }, 1500);

    return () => {
      window.removeEventListener("resize", updateViewport);
      clearTimeout(safetyTimer);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Handle smooth zoom-out return glide before settling to idle + highlighting exited floor
  useEffect(() => {
    if (inspectionPhase !== "zooming-out") return;
    const zoomOutTimer = setTimeout(() => {
      onPhaseChange?.("idle");
    }, ZOOM_OUT_DURATION_MS);
    return () => clearTimeout(zoomOutTimer);
  }, [inspectionPhase, onPhaseChange]);

  // Trigger smooth gold pulse highlight on the exited floor when returning from detail view
  useEffect(() => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }

    if (highlightReturn && lastVisitedFloorId != null) {
      setReturningFloorId(lastVisitedFloorId);
      highlightTimerRef.current = setTimeout(() => {
        setReturningFloorId(null);
        onClearReturnHighlight?.();
        highlightTimerRef.current = null;
      }, 3200);
    } else {
      setReturningFloorId(null);
    }

    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = null;
      }
    };
  }, [highlightReturn, lastVisitedFloorId, onClearReturnHighlight]);

  const handleEnterResidence = useCallback(
    (residence: ResidenceDTO) => {
      // Ignore accidental double-taps on the same floor while zooming in
      if (pendingFloorId === residence.id && zoomTarget?.residence.id === residence.id) {
        return;
      }

      // Cancel any active return highlight immediately
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = null;
      }
      // If user taps a DIFFERENT floor mid-zoom, cancel previous zoom timer and retarget smoothly
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      setReturningFloorId(null);
      onClearReturnHighlight?.();
      setActiveHotspotId(null);

      const originY =
        residence.hoverBandTopPct + residence.hoverBandHeightPct / 2;
      setActiveId(residence.id);
      setPendingFloorId(residence.id);
      setZoomTarget({ residence, originY });
      onPhaseChange?.("zooming-in");

      // Open drawer/cutaway at ~88% of zoom-in duration for seamless overlap
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setPendingFloorId(null);
        onSelectFloor(residence);
      }, ZOOM_IN_OVERLAP_MS);
    },
    [pendingFloorId, zoomTarget, onSelectFloor, onClearReturnHighlight, onPhaseChange]
  );

  // Resolve responsive transform origin & target offset for camera framing
  const lastVisitedResidence = useMemo(
    () => residences.find((r) => r.id === lastVisitedFloorId) ?? null,
    [residences, lastVisitedFloorId]
  );

  const isZoomingOut = inspectionPhase === "zooming-out" && !!lastVisitedResidence;
  const zoomOriginX = isMobileViewport ? "50%" : "44%";
  const zoomOriginY = zoomTarget
    ? `${zoomTarget.originY}%`
    : isZoomingOut && lastVisitedResidence
    ? `${lastVisitedResidence.hoverBandTopPct + lastVisitedResidence.hoverBandHeightPct / 2}%`
    : "50%";

  // On mobile portrait, bias zoomed frame upward so floor stays visible above bottom sheet;
  // on desktop, bias slightly left to clear the right-hand spec drawer.
  const zoomOffsetX = isMobileViewport ? 0 : -48;
  const zoomOffsetY = isMobileViewport ? -56 : 0;

  // Floating HUD floor badge synced with inspectionPhase
  const badgeResidence =
    inspectionPhase === "zooming-in" && zoomTarget
      ? zoomTarget.residence
      : inspectionPhase === "zooming-out" && lastVisitedResidence
      ? lastVisitedResidence
      : null;

  const badgeMode =
    inspectionPhase === "zooming-in"
      ? "zooming-in"
      : inspectionPhase === "zooming-out"
      ? "zooming-out"
      : null;

  const getAvailabilityMeta = (status: string) => {
    const normalized = status.toUpperCase();
    if (normalized.includes("SOLD")) {
      return { dotClass: "bg-[#9BA3B0]/70", label: "Sold Out" };
    }
    if (normalized.includes("RESERV") || normalized.includes("LIMIT")) {
      return { dotClass: "bg-amber-400", label: "1 Reserved" };
    }
    return { dotClass: "bg-emerald-400", label: "Available" };
  };

  const handlePointerMoveParallax = (e: React.PointerEvent<HTMLElement>) => {
    if (disableParallax || zoomTarget || e.pointerType === "touch") return;
    const x = (e.clientX / window.innerWidth - 0.5) * -10;
    const y = (e.clientY / window.innerHeight - 0.5) * -7;
    setParallaxOffset({ x, y });
  };

  // Explicit pointer tap detection that distinguishes a crisp tap from a vertical scroll
  const handleFloorPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    residenceId: number
  ) => {
    handledPointerTapRef.current = false;
    pointerTrackRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      targetFloorId: residenceId,
    };
  };

  const handleFloorPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    residence: ResidenceDTO
  ) => {
    const start = pointerTrackRef.current;
    pointerTrackRef.current = null;
    if (!start || start.id !== e.pointerId || start.targetFloorId !== residence.id) {
      return;
    }
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    const dt = performance.now() - start.time;

    if (dx <= TAP_MAX_DISTANCE_PX && dy <= TAP_MAX_DISTANCE_PX && dt <= TAP_MAX_DURATION_MS) {
      handledPointerTapRef.current = true;
      handleEnterResidence(residence);
    }
  };

  const handleFloorPointerCancel = () => {
    pointerTrackRef.current = null;
  };

  const handleHotspotPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    spotId: string
  ) => {
    handledPointerTapRef.current = false;
    pointerTrackRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      targetHotspotId: spotId,
    };
  };

  const handleHotspotPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    spotId: string
  ) => {
    const start = pointerTrackRef.current;
    pointerTrackRef.current = null;
    if (!start || start.id !== e.pointerId || start.targetHotspotId !== spotId) {
      return;
    }
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    const dt = performance.now() - start.time;

    if (dx <= TAP_MAX_DISTANCE_PX && dy <= TAP_MAX_DISTANCE_PX && dt <= TAP_MAX_DURATION_MS) {
      handledPointerTapRef.current = true;
      setActiveHotspotId((curr) => (curr === spotId ? null : spotId));
      setActiveId(null);
    }
  };

  const scrollToListings = () => {
    const el = document.getElementById("listings");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="hero"
      onPointerMove={handlePointerMoveParallax}
      className="relative h-[100dvh] min-h-[560px] w-full overflow-hidden bg-[#070A10] touch-pan-y"
      aria-label="The Solenne tower explorer"
    >
      {/* Clean Initial Loading Indicator */}
      <AnimatePresence>
        {!imageReady && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#070A10]"
          >
            <Loader2 className="h-5 w-5 animate-spin text-[#D4AF6A]" />
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#9BA3B0]">
              Preparing Residence View
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background Tower with Day/Twilight Crossfade + Eased Camera Zoom */}
      <motion.div
        className="absolute inset-0 will-change-transform touch-pan-y"
        style={{
          transformOrigin: `${zoomOriginX} ${zoomOriginY}`,
        }}
        initial={
          isZoomingOut
            ? { scale: isMobileViewport ? 1.75 : 1.9, opacity: 0.92, x: zoomOffsetX, y: zoomOffsetY }
            : { scale: 1.03, opacity: 0.94 }
        }
        animate={
          zoomTarget
            ? {
                scale: isMobileViewport ? 2.15 : 2.45,
                opacity: 0.15,
                x: zoomOffsetX,
                y: zoomOffsetY,
              }
            : {
                scale: 1.01,
                opacity: 1,
                x: disableParallax ? 0 : parallaxOffset.x,
                y: disableParallax ? 0 : parallaxOffset.y,
              }
        }
        transition={
          zoomTarget
            ? {
                duration: ZOOM_IN_DURATION_MS / 1000,
                ease: [0.22, 1, 0.36, 1], // cubic-out / power3.out feel
              }
            : isZoomingOut
            ? {
                duration: ZOOM_OUT_DURATION_MS / 1000,
                ease: [0.22, 1, 0.36, 1],
              }
            : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Twilight Render */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={twilightImgRef}
          src="/images/tower-twilight.png"
          alt="The Solenne luxury residential tower at twilight in Brickell Bay, Miami"
          onLoad={() => setImageReady(true)}
          onError={() => setImageReady(true)}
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

        {/* Generous Padded Invisible Floor Hit-Zones (aligned across facade for mobile + desktop) */}
        <div className="absolute inset-y-0 left-[6%] right-[6%] sm:left-[26%] sm:right-[26%] lg:left-[38%] lg:right-[38%] z-10 touch-pan-y">
          {sortedResidences.map((residence) => {
            const isHovered = activeId === residence.id;
            const isReturning = returningFloorId === residence.id && !zoomTarget;
            return (
              <button
                key={residence.id}
                type="button"
                onPointerDown={(e) => handleFloorPointerDown(e, residence.id)}
                onPointerUp={(e) => handleFloorPointerUp(e, residence)}
                onPointerCancel={handleFloorPointerCancel}
                onMouseEnter={() => {
                  if (isPointerFine && !zoomTarget) {
                    setActiveId(residence.id);
                    setActiveHotspotId(null);
                    if (returningFloorId && returningFloorId !== residence.id) {
                      setReturningFloorId(null);
                      onClearReturnHighlight?.();
                    }
                  }
                }}
                onMouseLeave={() => {
                  if (isPointerFine && !zoomTarget) {
                    setActiveId(null);
                  }
                }}
                onFocus={() => {
                  if (isPointerFine && !zoomTarget) {
                    setActiveId(residence.id);
                  }
                }}
                onClick={(e) => {
                  // Keyboard / assistive activation fallback (pointer tap already handled above)
                  if (handledPointerTapRef.current) {
                    handledPointerTapRef.current = false;
                    e.preventDefault();
                    return;
                  }
                  handleEnterResidence(residence);
                }}
                style={{
                  top: `${residence.hoverBandTopPct}%`,
                  height: `${residence.hoverBandHeightPct}%`,
                }}
                className="group absolute inset-x-0 min-h-[44px] -translate-y-1 sm:translate-y-0 cursor-pointer touch-pan-y focus:outline-none [-webkit-tap-highlight-color:transparent]"
                aria-label={`Floor ${residence.floorNumber}: ${residence.title}, ${residence.priceLabel}`}
              >
                <span
                  className={`pointer-events-none block h-full w-full transition-all duration-500 ${
                    isHovered
                      ? "bg-gradient-to-r from-transparent via-[#D4AF6A]/32 to-transparent border-y border-[#D4AF6A]/70 shadow-[0_0_40px_rgba(212,175,106,0.4)]"
                      : isReturning
                      ? "bg-gradient-to-r from-transparent via-[#D4AF6A]/38 to-transparent border-y border-[#D4AF6A] shadow-[0_0_52px_rgba(212,175,106,0.55)] animate-pulse"
                      : "bg-transparent border-y border-transparent"
                  }`}
                />

                {/* Minimal Floating "Just Viewed" Badge (pointer-events-none so taps pass straight through) */}
                <AnimatePresence>
                  {isReturning && (
                    <motion.span
                      key={`just-viewed-${residence.id}`}
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.97 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="pointer-events-none absolute left-1/2 -top-8 z-30 -translate-x-1/2 whitespace-nowrap border border-[#D4AF6A]/70 bg-[#0A0E16]/90 px-3 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-[#D4AF6A] backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                    >
                      Floor {residence.floorNumber} · Just Viewed
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            );
          })}
        </div>

        {/* 3 Interactive Pulsing Architectural Hotspots (44x44px minimum tap area) */}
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
                  onPointerDown={(e) => handleHotspotPointerDown(e, spot.id)}
                  onPointerUp={(e) => handleHotspotPointerUp(e, spot.id)}
                  onPointerCancel={handleFloorPointerCancel}
                  onMouseEnter={() => {
                    if (isPointerFine) {
                      setActiveHotspotId(spot.id);
                      setActiveId(null);
                    }
                  }}
                  onMouseLeave={() => {
                    if (isPointerFine) setActiveHotspotId(null);
                  }}
                  onClick={(e) => {
                    if (handledPointerTapRef.current) {
                      handledPointerTapRef.current = false;
                      e.preventDefault();
                      return;
                    }
                    setActiveHotspotId((curr) =>
                      curr === spot.id ? null : spot.id
                    );
                    setActiveId(null);
                  }}
                  aria-label={spot.label}
                  className="group relative flex h-11 w-11 cursor-pointer items-center justify-center touch-pan-y focus:outline-none [-webkit-tap-highlight-color:transparent]"
                >
                  <span className="animate-hotspot-pulse pointer-events-none absolute h-6 w-6 rounded-full border border-[#D4AF6A]/85" />
                  <span
                    className={`pointer-events-none h-3 w-3 rounded-full border border-[#070A10] transition-transform duration-300 ${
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

      {/* Ambient Scrims for Legibility (pointer-events-none so they NEVER block taps) */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-28 z-20 transition-colors duration-700 ${
          lighting === "twilight"
            ? "bg-gradient-to-b from-[#070A10]/70 via-[#070A10]/25 to-transparent"
            : "bg-gradient-to-b from-[#070A10]/55 via-[#070A10]/15 to-transparent"
        }`}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#070A10]/90 via-[#070A10]/35 to-transparent z-20" />

      {/* Minimal Floating Top-Center Floor HUD Badge (synced with inspectionPhase) */}
      <div
        className="pointer-events-none fixed left-1/2 top-[max(5.25rem,calc(env(safe-area-inset-top)+4.75rem))] z-40 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2"
        aria-live="polite"
      >
        <AnimatePresence mode="wait">
          {badgeResidence && badgeMode && (() => {
            const avail = getAvailabilityMeta(badgeResidence.status);
            const floorLabel =
              badgeResidence.type === "penthouse"
                ? `Penthouse Level · ${badgeResidence.floorNumber}`
                : `Floor ${badgeResidence.floorNumber}`;

            return (
              <motion.div
                key={`hud-badge-${badgeResidence.id}-${badgeMode}`}
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-3 whitespace-nowrap border border-[#C5A880]/45 bg-[#0B0B0D]/72 px-4 py-2 text-[#F5F3EF] backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
              >
                <span className="font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#F5F3EF]">
                  {floorLabel}
                </span>
                <span className="h-3 w-px bg-white/15" />
                {badgeMode === "zooming-out" ? (
                  <span className="font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#C5A880]">
                    Just Viewed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-[#F5F3EF]/90">
                    <span
                      className={`h-2 w-2 rounded-full ${avail.dotClass} shadow-[0_0_8px_currentColor]`}
                    />
                    {avail.label}
                  </span>
                )}
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>

      {/* Floating Day / Twilight Lighting Switch (44px tall touch targets) */}
      <div className="glass-panel absolute left-4 top-[82px] z-30 inline-flex items-center p-1 sm:left-8 lg:left-12">
        <button
          type="button"
          onClick={() => setLighting("day")}
          className={`inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors cursor-pointer ${
            lighting === "day"
              ? "bg-[#F5F3EF] text-[#0B0F17]"
              : "text-[#9BA3B0] hover:text-[#F5F3EF]"
          }`}
          aria-label="Switch to daytime lighting"
        >
          <Sun className="h-3.5 w-3.5" />
          Day
        </button>
        <button
          type="button"
          onClick={() => setLighting("twilight")}
          className={`inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors cursor-pointer ${
            lighting === "twilight"
              ? "bg-[#D4AF6A] text-[#0B0F17]"
              : "text-[#9BA3B0] hover:text-[#F5F3EF]"
          }`}
          aria-label="Switch to twilight lighting"
        >
          <Moon className="h-3.5 w-3.5" />
          Twilight
        </button>
      </div>

      {/* Floating Hotspot Spec Card (Bottom Sheet Pill on Mobile, Side Card on Desktop) */}
      <AnimatePresence mode="wait">
        {activeHotspot && !zoomTarget && (
          <motion.aside
            key={activeHotspot.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel-strong absolute inset-x-4 bottom-[84px] z-30 p-5 md:inset-x-auto md:bottom-auto md:left-[6%] md:top-1/2 md:w-[270px] md:-translate-y-1/2 lg:left-[8%]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-medium uppercase tracking-[0.22em] text-[#D4AF6A]">
                  {activeHotspot.eyebrow}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-normal text-[#F5F3EF]">
                  {activeHotspot.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveHotspotId(null)}
                className="flex h-8 w-8 items-center justify-center border border-white/15 text-xs text-[#9BA3B0] md:hidden"
                aria-label="Close hotspot card"
              >
                ×
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9BA3B0]">
              {activeHotspot.spec}
            </p>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop Floating Glassmorphic Residence Info Card */}
      <AnimatePresence mode="wait">
        {activeResidence && !zoomTarget && (
          <motion.aside
            key={activeResidence.id}
            initial={{ opacity: 0, x: 18, y: "-50%" }}
            animate={{ opacity: 1, x: 0, y: "-50%" }}
            exit={{ opacity: 0, x: 12, y: "-50%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => handleEnterResidence(activeResidence)}
            className="glass-panel hidden md:block absolute top-1/2 right-[6%] lg:right-[9%] z-30 w-[285px] p-6 cursor-pointer transition-colors hover:border-[#D4AF6A]/45"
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

      {/* Bottom-Left Helper Text (above mobile sticky bar) */}
      <div className="pointer-events-none absolute bottom-[86px] left-4 z-30 md:bottom-7 md:left-8 lg:left-12">
        <p className="text-[10px] tracking-[0.22em] text-[#F5F3EF]/85 uppercase md:text-[#9BA3B0]">
          <span className="md:hidden">TAP A FLOOR TO INSPECT</span>
          <span className="hidden md:inline">HOVER A FLOOR TO EXPLORE</span>
        </p>
      </div>

      {/* Bottom-Center Scroll Cue (Desktop) */}
      <button
        type="button"
        onClick={scrollToListings}
        className="absolute bottom-6 left-1/2 z-30 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-[#F5F3EF]/75 transition-colors hover:text-[#D4AF6A] md:flex cursor-pointer"
      >
        <span>EXPLORE PORTFOLIO</span>
        <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#D4AF6A]" />
      </button>

      {/* Right-Edge Vertical Quick-Floor Selector (44x44px touch targets on mobile) */}
      <nav
        className="absolute bottom-[80px] right-2 z-30 flex flex-col items-end md:bottom-7 md:right-8 lg:right-12"
        aria-label="Quick floor selector"
      >
        {sortedResidences.map((residence) => {
          const isActive =
            activeId === residence.id || returningFloorId === residence.id;
          return (
            <button
              key={residence.id}
              type="button"
              onMouseEnter={() => {
                if (isPointerFine && !zoomTarget) setActiveId(residence.id);
              }}
              onFocus={() => {
                if (isPointerFine && !zoomTarget) setActiveId(residence.id);
              }}
              onClick={() => handleEnterResidence(residence)}
              className="group flex min-h-[44px] min-w-[44px] items-center justify-end gap-2.5 pr-2 cursor-pointer focus:outline-none [-webkit-tap-highlight-color:transparent]"
              aria-label={`Inspect floor ${residence.floorNumber}`}
            >
              <span
                className={`text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                  isActive
                    ? "text-[#D4AF6A]"
                    : "text-[#F5F3EF]/85 group-hover:text-[#F5F3EF]"
                }`}
              >
                {residence.floorNumber}
              </span>
              <span
                className={`block transition-all duration-300 ${
                  isActive
                    ? "h-1.5 w-6 bg-[#D4AF6A] shadow-[0_0_12px_rgba(212,175,106,0.7)]"
                    : "h-2 w-2 rounded-full bg-white/55 group-hover:bg-[#D4AF6A]"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </section>
  );
}
