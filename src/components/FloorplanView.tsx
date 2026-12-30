"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Play, Square, X } from "lucide-react";
import type { ResidenceDTO, RoomDTO } from "@/lib/types";

interface FloorplanViewProps {
  residence: ResidenceDTO;
  onSelectRoom: (room: RoomDTO) => void;
  onBackToTower: () => void;
  onRequestFloorPlan: (residence: ResidenceDTO) => void;
}

type TourStage = "idle" | "drop-in" | "walking" | "exit";

interface RoomSweepProfile {
  panStartX: number; // %
  panEndX: number; // %
  panStartY: number; // %
  panEndY: number; // %
  scaleStart: number; // mimics wider FOV in tighter rooms when slightly lower/wider
  scaleEnd: number;
  fovLabel: string;
  yawStartDeg: number;
  yawEndDeg: number;
  walkDurationMs: number;
  holdDurationMs: number;
  swayAmpPx: number;
}

// Per-room handheld smartphone / gimbal camera sweep choreography
const ROOM_SWEEPS: Record<string, RoomSweepProfile> = {
  "great-room": {
    panStartX: -4.5,
    panEndX: 4.5,
    panStartY: 1.0,
    panEndY: -0.6,
    scaleStart: 1.13,
    scaleEnd: 1.19,
    fovLabel: "24mm",
    yawStartDeg: 1.8,
    yawEndDeg: -1.4,
    walkDurationMs: 1200,
    holdDurationMs: 3600,
    swayAmpPx: 3.2,
  },
  "chefs-kitchen": {
    panStartX: 4.8,
    panEndX: -4.0,
    panStartY: -0.8,
    panEndY: 0.9,
    scaleStart: 1.09, // slightly wider framing for tighter kitchen on portrait mobile
    scaleEnd: 1.15,
    fovLabel: "20mm",
    yawStartDeg: -1.6,
    yawEndDeg: 1.4,
    walkDurationMs: 1400,
    holdDurationMs: 3400,
    swayAmpPx: 3.5,
  },
  "primary-suite": {
    panStartX: -4.0,
    panEndX: 4.2,
    panStartY: 0.6,
    panEndY: -0.8,
    scaleStart: 1.12,
    scaleEnd: 1.18,
    fovLabel: "24mm",
    yawStartDeg: 1.5,
    yawEndDeg: -1.2,
    walkDurationMs: 1400,
    holdDurationMs: 3400,
    swayAmpPx: 2.8,
  },
  "spa-bath": {
    panStartX: 4.2,
    panEndX: -3.8,
    panStartY: -0.6,
    panEndY: 0.6,
    scaleStart: 1.08, // wider open framing for soaking tub + vanity + skyline
    scaleEnd: 1.14,
    fovLabel: "19mm",
    yawStartDeg: -1.4,
    yawEndDeg: 1.2,
    walkDurationMs: 1400,
    holdDurationMs: 3500,
    swayAmpPx: 2.6,
  },
};

const DEFAULT_SWEEP: RoomSweepProfile = {
  panStartX: -4.0,
  panEndX: 4.0,
  panStartY: 0.5,
  panEndY: -0.5,
  scaleStart: 1.1,
  scaleEnd: 1.16,
  fovLabel: "24mm",
  yawStartDeg: 1.5,
  yawEndDeg: -1.5,
  walkDurationMs: 1350,
  holdDurationMs: 3200,
  swayAmpPx: 3.0,
};

const DROP_IN_MS = 1650; // dive from isometric overview into Great Room entry
const EXIT_SLOW_MO_MS = 3200; // slow-motion power3.out pull-back to isometric overview

const DISMISS_DISTANCE_PX = 120;
const DISMISS_VELOCITY_PX_PER_S = 500;
const MIN_FLICK_DISTANCE_PX = 40;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function padIndex(idx: number): string {
  return String(idx + 1).padStart(2, "0");
}

interface WalkthroughFrame {
  stage: TourStage;
  roomIndex: number;
  prevRoomIndex: number;
  transitionProgress: number; // 0..1 crossfade from prevRoom -> roomIndex during indoor walk
  roomProgress: number; // 0..1 within current room hold/walk
  overallProgress: number; // 0..100
  cutawayX: number; // %
  cutawayY: number; // %
  cutawayScale: number;
  cutawayPitchDeg: number;
  interiorOpacity: number;
  interiorPanX: number; // %
  interiorPanY: number; // %
  interiorScale: number;
  interiorYawDeg: number;
  prevPanX: number;
  prevPanY: number;
  prevScale: number;
  prevYawDeg: number;
  swayY: number; // px
  swayRollDeg: number;
  isWalkingTransition: boolean;
}

const IDLE_FRAME: WalkthroughFrame = {
  stage: "idle",
  roomIndex: -1,
  prevRoomIndex: -1,
  transitionProgress: 1,
  roomProgress: 0,
  overallProgress: 0,
  cutawayX: 0,
  cutawayY: 0,
  cutawayScale: 1,
  cutawayPitchDeg: 0,
  interiorOpacity: 0,
  interiorPanX: 0,
  interiorPanY: 0,
  interiorScale: 1.1,
  interiorYawDeg: 0,
  prevPanX: 0,
  prevPanY: 0,
  prevScale: 1.1,
  prevYawDeg: 0,
  swayY: 0,
  swayRollDeg: 0,
  isWalkingTransition: false,
};

export function FloorplanView({
  residence,
  onSelectRoom,
  onBackToTower,
  onRequestFloorPlan,
}: FloorplanViewProps) {
  const [hoveredRoomSlug, setHoveredRoomSlug] = useState<string | null>(null);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const [frame, setFrame] = useState<WalkthroughFrame>(IDLE_FRAME);

  const dragStartRef = useRef<{
    id: number;
    y: number;
    time: number;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const sortedRooms = useMemo(
    () => [...residence.rooms].sort((a, b) => a.sortOrder - b.sortOrder),
    [residence.rooms]
  );

  // Build cumulative timeline segments dynamically from whatever rooms exist
  const timeline = useMemo(() => {
    const segments: {
      room: RoomDTO;
      sweep: RoomSweepProfile;
      index: number;
      walkStart: number;
      holdStart: number;
      end: number;
      fromX: number;
      fromY: number;
      ctrlX: number;
      ctrlY: number;
    }[] = [];

    let cursor = DROP_IN_MS;
    sortedRooms.forEach((room, i) => {
      const sweep = ROOM_SWEEPS[room.slug] ?? DEFAULT_SWEEP;
      const walkMs = i === 0 ? 0 : sweep.walkDurationMs;
      const walkStart = cursor;
      const holdStart = cursor + walkMs;
      const end = holdStart + sweep.holdDurationMs;

      const prev = i > 0 ? sortedRooms[i - 1] : room;
      // Direct indoor walkway midpoint (never pull back toward the full-floor center overview)
      const ctrlX = (prev.hotspotX + room.hotspotX) / 2;
      const ctrlY = (prev.hotspotY + room.hotspotY) / 2;

      segments.push({
        room,
        sweep,
        index: i,
        walkStart,
        holdStart,
        end,
        fromX: prev.hotspotX,
        fromY: prev.hotspotY,
        ctrlX,
        ctrlY,
      });

      cursor = end;
    });

    const exitStart = cursor;
    const totalMs = cursor + EXIT_SLOW_MO_MS;

    return { segments, exitStart, totalMs };
  }, [sortedRooms]);

  const isTourActive = frame.stage !== "idle";
  const activeTourRoom =
    isTourActive && frame.roomIndex >= 0 && frame.roomIndex < sortedRooms.length
      ? sortedRooms[frame.roomIndex]
      : null;

  const activeSweep = activeTourRoom
    ? ROOM_SWEEPS[activeTourRoom.slug] ?? DEFAULT_SWEEP
    : DEFAULT_SWEEP;

  // Highlight either the currently touring room or hovered manual room
  const highlightedRoomSlug = activeTourRoom?.slug ?? hoveredRoomSlug;

  const cancelWalkthrough = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setFrame(IDLE_FRAME);
  }, []);

  const stopTour = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    // Reset cleanly back to default isometric overview & restore mobile bottom sheet
    setFrame(IDLE_FRAME);
  }, []);

  const startWalkthrough = useCallback(() => {
    if (sortedRooms.length === 0) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoveredRoomSlug(null);
    startTimeRef.current = performance.now();

    const firstRoom = sortedRooms[0];
    const lastSeg = timeline.segments[timeline.segments.length - 1];
    const isMob = typeof window !== "undefined" && window.innerWidth < 768;
    const targetCutScale = isMob ? 2.15 : 2.05;

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const total = timeline.totalMs;

      if (elapsed >= total) {
        rafRef.current = null;
        setFrame(IDLE_FRAME);
        return;
      }

      const overallProgress = clamp((elapsed / total) * 100, 0, 100);
      const tSec = elapsed / 1000;

      // 1. DROP-IN: Dive smoothly from isometric overview into Great Room entry
      if (elapsed < DROP_IN_MS) {
        const p = easeInOutCubic(elapsed / DROP_IN_MS);
        const dx = clamp((50 - firstRoom.hotspotX) * targetCutScale * 0.72, -32, 32);
        const dy = clamp((50 - firstRoom.hotspotY) * targetCutScale * 0.72, -26, 26);

        const interiorFade = clamp((p - 0.52) / 0.48, 0, 1);
        const firstSweep = ROOM_SWEEPS[firstRoom.slug] ?? DEFAULT_SWEEP;

        setFrame({
          stage: "drop-in",
          roomIndex: 0,
          prevRoomIndex: -1,
          transitionProgress: 1,
          roomProgress: p,
          overallProgress,
          cutawayX: lerp(0, dx, p),
          cutawayY: lerp(0, dy, p),
          cutawayScale: lerp(1, targetCutScale, p),
          cutawayPitchDeg: lerp(0, 4.5, p),
          interiorOpacity: easeOutCubic(interiorFade),
          interiorPanX: firstSweep.panStartX,
          interiorPanY: firstSweep.panStartY,
          interiorScale: lerp(firstSweep.scaleStart + 0.08, firstSweep.scaleStart, p),
          interiorYawDeg: firstSweep.yawStartDeg,
          prevPanX: firstSweep.panStartX,
          prevPanY: firstSweep.panStartY,
          prevScale: firstSweep.scaleStart,
          prevYawDeg: firstSweep.yawStartDeg,
          swayY: Math.sin(tSec * 2.1) * 1.4 * p,
          swayRollDeg: Math.sin(tSec * 1.3) * 0.14 * p,
          isWalkingTransition: false,
        });
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // 2. EXIT: Slow-motion rise & pull-back from Spa Bath to default isometric view
      if (elapsed >= timeline.exitStart) {
        const rawP = clamp((elapsed - timeline.exitStart) / EXIT_SLOW_MO_MS, 0, 1);
        const p = easeOutCubic(rawP); // power3.out slow-motion settle
        const fadeOut = clamp(1 - rawP / 0.42, 0, 1);

        const lastX = clamp(
          (50 - lastSeg.room.hotspotX) * targetCutScale * 0.72,
          -32,
          32
        );
        const lastY = clamp(
          (50 - lastSeg.room.hotspotY) * targetCutScale * 0.72,
          -26,
          26
        );
        const swayDecay = 1 - p;

        setFrame({
          stage: "exit",
          roomIndex: lastSeg.index,
          prevRoomIndex: -1,
          transitionProgress: 1,
          roomProgress: rawP,
          overallProgress,
          cutawayX: lerp(lastX, 0, p),
          cutawayY: lerp(lastY, 0, p),
          cutawayScale: lerp(targetCutScale, 1, p),
          cutawayPitchDeg: lerp(4.2, 0, p),
          interiorOpacity: easeOutCubic(fadeOut),
          interiorPanX: lastSeg.sweep.panEndX,
          interiorPanY: lastSeg.sweep.panEndY,
          interiorScale: lerp(lastSeg.sweep.scaleEnd, lastSeg.sweep.scaleStart, p),
          interiorYawDeg: lerp(lastSeg.sweep.yawEndDeg, 0, p),
          prevPanX: lastSeg.sweep.panEndX,
          prevPanY: lastSeg.sweep.panEndY,
          prevScale: lastSeg.sweep.scaleEnd,
          prevYawDeg: lastSeg.sweep.yawEndDeg,
          swayY: Math.sin(tSec * 1.8) * 1.5 * swayDecay,
          swayRollDeg: Math.sin(tSec * 1.1) * 0.12 * swayDecay,
          isWalkingTransition: false,
        });
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // 3. WALKING & FIRST-PERSON HOLD across every room stop
      const seg =
        timeline.segments.find((s) => elapsed >= s.walkStart && elapsed < s.end) ??
        lastSeg;

      if (elapsed < seg.holdStart) {
        // Direct eye-level indoor walk from previous room -> next room (ZERO pull-back to overview)
        const rawW = clamp(
          (elapsed - seg.walkStart) / Math.max(1, seg.holdStart - seg.walkStart),
          0,
          1
        );
        const w = easeInOutCubic(rawW);
        const prevSeg = seg.index > 0 ? timeline.segments[seg.index - 1] : seg;

        // Track underlying cutaway smoothly at CONSTANT indoor scale (never pulls back)
        const hx = quadBezier(seg.fromX, seg.ctrlX, seg.room.hotspotX, w);
        const hy = quadBezier(seg.fromY, seg.ctrlY, seg.room.hotspotY, w);
        const dx = clamp((50 - hx) * targetCutScale * 0.72, -32, 32);
        const dy = clamp((50 - hy) * targetCutScale * 0.72, -26, 26);

        // Keep interiorOpacity locked at 1 while directly crossfading previous room -> next room
        setFrame({
          stage: "walking",
          roomIndex: seg.index,
          prevRoomIndex: prevSeg.index,
          transitionProgress: w,
          roomProgress: rawW,
          overallProgress,
          cutawayX: dx,
          cutawayY: dy,
          cutawayScale: targetCutScale,
          cutawayPitchDeg: 4.2,
          interiorOpacity: 1,
          interiorPanX: lerp(seg.sweep.panStartX - 2.4, seg.sweep.panStartX, w),
          interiorPanY: seg.sweep.panStartY,
          interiorScale: lerp(seg.sweep.scaleStart + 0.05, seg.sweep.scaleStart, w),
          interiorYawDeg: lerp(seg.sweep.yawStartDeg * 1.25, seg.sweep.yawStartDeg, w),
          prevPanX: lerp(prevSeg.sweep.panEndX, prevSeg.sweep.panEndX + 2.2, w),
          prevPanY: prevSeg.sweep.panEndY,
          prevScale: lerp(prevSeg.sweep.scaleEnd, prevSeg.sweep.scaleEnd + 0.06, w),
          prevYawDeg: lerp(prevSeg.sweep.yawEndDeg, prevSeg.sweep.yawEndDeg * 1.2, w),
          // Gentle footstep rhythm while walking straight into the next room
          swayY: Math.sin(tSec * 5.0) * (seg.sweep.swayAmpPx * 1.05),
          swayRollDeg: Math.sin(tSec * 2.5) * 0.3,
          isWalkingTransition: true,
        });
      } else {
        // Inside room: smooth handheld gimbal pan + subtle breathing rhythm
        const rawH = clamp(
          (elapsed - seg.holdStart) / Math.max(1, seg.end - seg.holdStart),
          0,
          1
        );
        const h = easeInOutCubic(rawH);

        const dx = clamp((50 - seg.room.hotspotX) * targetCutScale * 0.72, -32, 32);
        const dy = clamp((50 - seg.room.hotspotY) * targetCutScale * 0.72, -26, 26);

        setFrame({
          stage: "walking",
          roomIndex: seg.index,
          prevRoomIndex: -1,
          transitionProgress: 1,
          roomProgress: rawH,
          overallProgress,
          cutawayX: dx,
          cutawayY: dy,
          cutawayScale: targetCutScale,
          cutawayPitchDeg: 4.2,
          interiorOpacity: 1,
          interiorPanX: lerp(seg.sweep.panStartX, seg.sweep.panEndX, h),
          interiorPanY: lerp(seg.sweep.panStartY, seg.sweep.panEndY, h),
          interiorScale: lerp(seg.sweep.scaleStart, seg.sweep.scaleEnd, h),
          interiorYawDeg: lerp(seg.sweep.yawStartDeg, seg.sweep.yawEndDeg, h),
          prevPanX: seg.sweep.panStartX,
          prevPanY: seg.sweep.panStartY,
          prevScale: seg.sweep.scaleStart,
          prevYawDeg: seg.sweep.yawStartDeg,
          // Gentle breathing/handheld gimbal sway (no motion sickness)
          swayY:
            Math.sin(tSec * 2.1) * (seg.sweep.swayAmpPx * 0.72) +
            Math.sin(tSec * 0.9) * 1.2,
          swayRollDeg: Math.sin(tSec * 1.25) * 0.24,
          isWalkingTransition: false,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [sortedRooms, timeline]);

  // Track mobile viewport for bottom sheet collapse
  useEffect(() => {
    const update = () => setIsMobileViewport(window.innerWidth < 768);
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);

  // Preload all room photos so doorway transitions never flash blank
  useEffect(() => {
    for (const rm of sortedRooms) {
      const img = new window.Image();
      img.src = rm.imageUrl;
    }
  }, [sortedRooms]);

  // Clean up rAF on unmount or residence change
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [residence.id]);

  useEffect(() => {
    cancelWalkthrough();
  }, [residence.id, cancelWalkthrough]);

  // Manual handlers always cancel the walkthrough cleanly and hand control straight to user
  const handleManualRoomSelect = useCallback(
    (room: RoomDTO) => {
      if (isTourActive) cancelWalkthrough();
      onSelectRoom(room);
    },
    [isTourActive, cancelWalkthrough, onSelectRoom]
  );

  const handleManualBackToTower = useCallback(() => {
    if (isTourActive) cancelWalkthrough();
    onBackToTower();
  }, [isTourActive, cancelWalkthrough, onBackToTower]);

  const handleManualRequestFloorPlan = useCallback(() => {
    if (isTourActive) cancelWalkthrough();
    onRequestFloorPlan(residence);
  }, [isTourActive, cancelWalkthrough, onRequestFloorPlan, residence]);

  // Scrim opacity fades proportionally as the user pulls the mobile sheet downward
  const backdropFade = Math.max(0.25, 1 - Math.max(0, dragY) / 360);

  const triggerDismiss = () => {
    setIsDragging(false);
    setIsDismissing(true);
    setDragY(window.innerHeight);
    window.setTimeout(() => {
      handleManualBackToTower();
    }, 220);
  };

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 768 || isDismissing) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      id: e.pointerId,
      y: e.clientY,
      time: performance.now(),
    };
    setIsDragging(true);
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    e.stopPropagation();
    const rawDy = e.clientY - start.y;
    setDragY(rawDy >= 0 ? rawDy : rawDy * 0.12);
  };

  const handleSheetPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start || start.id !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const dy = e.clientY - start.y;
    const dtSec = Math.max(0.016, (performance.now() - start.time) / 1000);
    const velocity = dy / dtSec;

    if (
      dy >= DISMISS_DISTANCE_PX ||
      (dy >= MIN_FLICK_DISTANCE_PX && velocity >= DISMISS_VELOCITY_PX_PER_S)
    ) {
      triggerDismiss();
    } else {
      setIsDragging(false);
      setDragY(0);
    }
  };

  const mobileCollapseForTour = isMobileViewport && isTourActive;

  return (
    <section
      className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden lg:overflow-hidden bg-[#070A10] pt-[72px] [-webkit-overflow-scrolling:touch]"
      aria-label={`Floor ${residence.floorNumber} ${residence.title} floor plan`}
    >
      {/* Subtle Ambient Radial Glow */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-150"
        style={{
          opacity: 0.4 * backdropFade,
          background:
            "radial-gradient(circle at 36% 52%, rgba(212, 175, 106, 0.08) 0%, rgba(7, 10, 16, 0) 58%)",
        }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row min-h-[calc(100dvh-72px)] lg:h-[calc(100dvh-72px)]">
        {/* Left/Center Isometric Cutaway + First-Person Handheld Walkthrough Viewport */}
        <div
          onPointerDown={() => {
            if (isTourActive) stopTour();
          }}
          className={`relative w-full lg:w-[65%] flex items-center justify-center px-4 py-6 sm:px-10 lg:px-14 lg:py-10 transition-all duration-500 overflow-hidden [perspective:1200px] ${
            mobileCollapseForTour
              ? "min-h-[calc(100dvh-154px)] flex-1"
              : "min-h-[38dvh] lg:min-h-0"
          }`}
          style={{ opacity: backdropFade }}
        >
          {/* Animated Cutaway Camera Layer (Curved Bezier Path) */}
          <div
            className="relative inline-block max-w-full will-change-transform"
            style={{
              transformOrigin: "50% 50%",
              transform: isTourActive
                ? `translate3d(${frame.cutawayX}%, ${frame.cutawayY}%, 0) scale(${frame.cutawayScale}) rotateX(${frame.cutawayPitchDeg}deg)`
                : "translate3d(0%, 0%, 0) scale(1) rotateX(0deg)",
              transition: isTourActive ? "none" : "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
              opacity: isTourActive ? clamp(1 - frame.interiorOpacity * 0.72, 0.28, 1) : 1,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={residence.cutawayImageUrl}
              alt={`${residence.title} isometric cutaway floor plan`}
              className={`block max-w-full w-auto h-auto object-contain select-none transition-all duration-500 ${
                mobileCollapseForTour
                  ? "max-h-[68dvh]"
                  : "max-h-[46dvh] lg:max-h-[calc(100dvh-148px)]"
              }`}
              draggable={false}
            />

            {/* Soft Radial Vignette */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at center, transparent 58%, rgba(7, 10, 16, 0.85) 100%)",
              }}
            />

            {/* Interactive Room Hotspots (44x44px minimum touch targets) */}
            {sortedRooms.map((room) => {
              const isHighlighted = highlightedRoomSlug === room.slug;
              return (
                <div
                  key={room.id}
                  style={{
                    left: `${room.hotspotX}%`,
                    top: `${room.hotspotY}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                >
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseEnter={() => {
                      if (!isTourActive) setHoveredRoomSlug(room.slug);
                    }}
                    onMouseLeave={() => {
                      if (!isTourActive) setHoveredRoomSlug(null);
                    }}
                    onFocus={() => {
                      if (!isTourActive) setHoveredRoomSlug(room.slug);
                    }}
                    onBlur={() => {
                      if (!isTourActive) setHoveredRoomSlug(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleManualRoomSelect(room);
                    }}
                    className="relative flex items-center justify-center min-w-[44px] min-h-[44px] cursor-pointer focus:outline-none [-webkit-tap-highlight-color:transparent]"
                    aria-label={`Enter ${room.name}`}
                  >
                    <span
                      className={`pointer-events-none absolute w-7 h-7 rounded-full border border-[#D4AF6A] animate-hotspot-pulse ${
                        isHighlighted ? "bg-[#D4AF6A]/30" : "bg-transparent"
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute rounded-full border transition-all duration-300 ${
                        isHighlighted
                          ? "w-8 h-8 border-[#C5A880] bg-[#C5A880]/25 shadow-[0_0_24px_rgba(197,168,128,0.55)]"
                          : "w-5 h-5 border-[#F5F3EF]/75 bg-black/40"
                      }`}
                    />
                    <span
                      className={`pointer-events-none relative rounded-full transition-all duration-300 ${
                        isHighlighted
                          ? "w-2.5 h-2.5 bg-[#C5A880] shadow-[0_0_14px_rgba(197,168,128,0.95)]"
                          : "w-2 h-2 bg-[#F5F3EF]"
                      }`}
                    />
                  </button>

                  {/* Manual Hover Tooltip Pill */}
                  <AnimatePresence>
                    {!isTourActive && hoveredRoomSlug === room.slug && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 whitespace-nowrap px-3 py-1 bg-[#0A0E16]/90 backdrop-blur-md border border-[#D4AF6A]/50 text-[10px] tracking-[0.18em] uppercase text-[#F5F3EF]"
                      >
                        {room.name}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* First-Person Handheld / Gimbal Eye-Level Walkthrough Overlay (dual-layer indoor crossfade — ZERO pull-backs) */}
          {isTourActive && activeTourRoom && (() => {
            const prevTourRoom =
              frame.isWalkingTransition &&
              frame.prevRoomIndex >= 0 &&
              frame.prevRoomIndex < sortedRooms.length
                ? sortedRooms[frame.prevRoomIndex]
                : null;

            return (
              <div
                className="pointer-events-none fixed inset-0 top-[72px] z-20 overflow-hidden bg-[#070A10] md:absolute md:inset-3 lg:inset-6 md:border md:border-[#C5A880]/30 md:shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
                style={{
                  opacity: frame.interiorOpacity,
                }}
              >
                {/* Outgoing room base layer keeps viewport 100% indoors during doorway crossfade */}
                {prevTourRoom && (
                  <div
                    className="absolute inset-0 h-full w-full will-change-transform"
                    style={{
                      transformOrigin: "50% 50%",
                      transform: `translate3d(${frame.prevPanX}%, calc(${frame.prevPanY}% + ${frame.swayY}px), 0) scale(${frame.prevScale}) rotateY(${frame.prevYawDeg}deg) rotateZ(${frame.swayRollDeg}deg)`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={prevTourRoom.imageUrl}
                      alt=""
                      className="h-full w-full object-cover object-center select-none"
                      draggable={false}
                    />
                  </div>
                )}

                {/* Active incoming room glides smoothly over top */}
                <div
                  className="absolute inset-0 h-full w-full will-change-transform"
                  style={{
                    opacity: prevTourRoom ? frame.transitionProgress : 1,
                    transformOrigin: "50% 50%",
                    transform: `translate3d(${frame.interiorPanX}%, calc(${frame.interiorPanY}% + ${frame.swayY}px), 0) scale(${frame.interiorScale}) rotateY(${frame.interiorYawDeg}deg) rotateZ(${frame.swayRollDeg}deg)`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeTourRoom.imageUrl}
                    alt={activeTourRoom.name}
                    className="h-full w-full object-cover object-center select-none"
                    draggable={false}
                  />
                </div>

                {/* Subtle cinematic vignette & scrim */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A10]/85 via-transparent to-[#070A10]/40" />

                {/* Subtle Lens / Gimbal Focal Indicator */}
                <div className="pointer-events-none absolute right-4 top-4 inline-flex items-center gap-2 border border-white/15 bg-[#0B0B0D]/60 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-[#C5A880] backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
                  <span>{frame.stage === "exit" ? "EXITING" : activeSweep.fovLabel}</span>
                </div>
              </div>
            );
          })()}

          {/* Minimal Floating Tour Pill (desktop bottom-center of canvas) */}
          <AnimatePresence>
            {isTourActive && (
              <motion.div
                key="desktop-tour-pill"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto hidden md:flex fixed md:absolute bottom-8 lg:bottom-10 left-1/2 -translate-x-1/2 z-30 flex-col overflow-hidden border border-[#C5A880]/50 bg-[#0B0B0D]/82 backdrop-blur-md shadow-[0_18px_48px_rgba(0,0,0,0.7)] min-w-[290px]"
              >
                <div className="flex items-center justify-between gap-5 px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-sans text-[10px] font-medium tracking-[0.2em] text-[#C5A880]">
                      {frame.stage === "exit"
                        ? "OUT"
                        : `${padIndex(frame.roomIndex)} / ${padIndex(sortedRooms.length - 1)}`}
                    </span>
                    <span className="h-3 w-px bg-white/20" />
                    <span className="font-serif text-lg leading-none text-[#F5F3EF] whitespace-nowrap">
                      {frame.stage === "exit"
                        ? "Returning to Overview"
                        : frame.stage === "drop-in"
                        ? `Entering ${activeTourRoom?.name ?? ""}`
                        : activeTourRoom?.name ?? ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={stopTour}
                    className="inline-flex items-center gap-1.5 border border-[#C5A880]/60 bg-[#C5A880]/15 px-3 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-[#C5A880] hover:bg-[#C5A880] hover:text-[#0B0F17] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    Stop Tour
                  </button>
                </div>
                <div className="h-[2px] w-full bg-white/10">
                  <div
                    className="h-full bg-[#C5A880]"
                    style={{ width: `${frame.overallProgress}%` }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Specification Drawer (Swipe-to-Dismiss Bottom Sheet on Mobile < 768px) */}
        <motion.aside
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transform: dragY !== 0 ? `translateY(${dragY}px)` : undefined,
            transition: isDragging
              ? "none"
              : "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`glass-panel-strong w-full lg:w-[35%] lg:h-full rounded-t-2xl lg:rounded-none border-t lg:border-t-0 lg:border-l border-white/14 flex flex-col justify-between will-change-transform transition-all duration-500 z-30 ${
            mobileCollapseForTour ? "fixed bottom-0 inset-x-0 max-h-[96px] overflow-hidden" : ""
          }`}
        >
          {/* Mobile Compact Vertical-Reel STOP TOUR Pill */}
          {mobileCollapseForTour ? (
            <div className="flex flex-col md:hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 pb-[max(0.95rem,env(safe-area-inset-bottom))]">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#C5A880]">
                    {frame.stage === "exit"
                      ? "Slow-Motion Exit · Overview"
                      : activeTourRoom
                      ? `${padIndex(frame.roomIndex)} / ${padIndex(sortedRooms.length - 1)} • ${activeTourRoom.name}`
                      : "Walkthrough"}
                  </p>
                  <div className="mt-2 h-[2px] w-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#C5A880]"
                      style={{ width: `${frame.overallProgress}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={stopTour}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-2 border border-[#C5A880] bg-[#C5A880] px-4 text-[10px] font-medium uppercase tracking-[0.2em] text-[#0B0F17] cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop Tour
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Dedicated Swipe-to-Dismiss Handle / Header Zone */}
              <div
                onPointerDown={handleSheetPointerDown}
                onPointerMove={handleSheetPointerMove}
                onPointerUp={handleSheetPointerEnd}
                onPointerCancel={handleSheetPointerEnd}
                className="flex min-h-[44px] w-full shrink-0 items-center justify-between px-5 pt-2 pb-1 touch-none select-none md:hidden cursor-grab active:cursor-grabbing"
                aria-label="Swipe down to return to tower"
              >
                <span className="w-9" aria-hidden="true" />
                <span className="h-1 w-10 rounded-full bg-white/30" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleManualBackToTower();
                  }}
                  aria-label="Close floor details and return to tower"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[#9BA3B0] hover:text-[#F5F3EF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Details Body */}
              <div className="flex-1 overflow-y-auto px-6 py-4 sm:px-10 lg:px-10 lg:py-10 pb-[max(2rem,env(safe-area-inset-bottom))] [-webkit-overflow-scrolling:touch] flex flex-col justify-between">
                <div>
                  <p className="text-[10px] tracking-[0.22em] text-[#D4AF6A] uppercase font-medium mb-2.5">
                    FLOOR {residence.floorNumber} · {residence.status}
                  </p>

                  <h1 className="font-serif text-[clamp(2rem,6vw,2.75rem)] font-normal leading-[1.08] text-[#F5F3EF] mb-6">
                    {residence.title}
                  </h1>

                  {/* 3-Column Stats Row */}
                  <div className="grid grid-cols-3 border-y border-white/12 py-4 mb-5">
                    <div className="pr-3">
                      <div className="font-serif text-2xl sm:text-3xl font-normal text-[#F5F3EF] leading-none mb-1.5">
                        {residence.bedrooms}
                      </div>
                      <div className="text-[10px] tracking-[0.16em] text-[#9BA3B0] uppercase">
                        BEDROOMS
                      </div>
                    </div>
                    <div className="px-3 border-l border-white/12">
                      <div className="font-serif text-2xl sm:text-3xl font-normal text-[#F5F3EF] leading-none mb-1.5">
                        {residence.bathrooms}
                      </div>
                      <div className="text-[10px] tracking-[0.16em] text-[#9BA3B0] uppercase">
                        BATHS
                      </div>
                    </div>
                    <div className="pl-3 border-l border-white/12">
                      <div className="font-serif text-2xl sm:text-3xl font-normal text-[#F5F3EF] leading-none mb-1.5">
                        {residence.sqft.toLocaleString()}
                      </div>
                      <div className="text-[10px] tracking-[0.16em] text-[#9BA3B0] uppercase">
                        SQ FT
                      </div>
                    </div>
                  </div>

                  <div className="font-serif text-xl text-[#F5F3EF] tracking-wide mb-3.5">
                    {residence.priceLabel}
                  </div>

                  <p className="text-sm text-[#9BA3B0] leading-relaxed mb-7">
                    {residence.description}
                  </p>

                  {/* Handheld Walkthrough Button right above manual room list */}
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={() => (isTourActive ? stopTour() : startWalkthrough())}
                      className={`group flex min-h-[46px] w-full items-center justify-between border px-4 py-3 text-[10px] font-medium uppercase tracking-[0.2em] transition-all duration-300 cursor-pointer ${
                        isTourActive
                          ? "border-[#C5A880] bg-[#C5A880] text-[#0B0F17] hover:bg-[#D4AF6A]"
                          : "border-[#C5A880]/70 bg-[#C5A880]/10 text-[#F5F3EF] hover:bg-[#C5A880] hover:text-[#0B0F17]"
                      }`}
                      aria-pressed={isTourActive}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {isTourActive ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Play className="h-3 w-3 fill-current text-[#C5A880] transition-colors group-hover:text-[#0B0F17]" />
                        )}
                        <span>
                          {isTourActive ? "STOP TOUR" : "EXPLORE INTERIORS"}
                        </span>
                      </span>
                      <span
                        className={`text-[9px] tracking-[0.16em] ${
                          isTourActive
                            ? "text-[#0B0F17]/80"
                            : "text-[#C5A880] group-hover:text-[#0B0F17]/80"
                        }`}
                      >
                        {isTourActive
                          ? frame.stage === "exit"
                            ? "EXITING"
                            : `${frame.roomIndex + 1} / ${sortedRooms.length}`
                          : "WALKTHROUGH"}
                      </span>
                    </button>

                    {/* Continuous Walkthrough Progress Bar */}
                    {isTourActive && (
                      <div className="mt-2.5">
                        <div className="mb-1.5 flex items-center justify-between text-[10px] tracking-[0.12em] text-[#C5A880]">
                          <span>
                            {frame.stage === "exit"
                              ? "Slow-motion exit to overview..."
                              : frame.stage === "drop-in"
                              ? `Entering ${activeTourRoom?.name ?? ""}...`
                              : activeTourRoom
                              ? `Walking ${frame.roomIndex + 1} / ${sortedRooms.length} • ${activeTourRoom.name}`
                              : "Walking..."}
                          </span>
                          <span className="text-[9px] text-[#9BA3B0]">
                            {activeSweep.fovLabel}
                          </span>
                        </div>
                        <div className="h-[2px] w-full bg-white/12 overflow-hidden">
                          <div
                            className="h-full bg-[#C5A880]"
                            style={{ width: `${frame.overallProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Interactive Manual Room List (48px min height touch rows) */}
                  <div className="border-t border-white/10">
                    {sortedRooms.map((room) => {
                      const isHighlighted = highlightedRoomSlug === room.slug;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onMouseEnter={() => {
                            if (!isTourActive) setHoveredRoomSlug(room.slug);
                          }}
                          onMouseLeave={() => {
                            if (!isTourActive) setHoveredRoomSlug(null);
                          }}
                          onFocus={() => {
                            if (!isTourActive) setHoveredRoomSlug(room.slug);
                          }}
                          onBlur={() => {
                            if (!isTourActive) setHoveredRoomSlug(null);
                          }}
                          onClick={() => handleManualRoomSelect(room)}
                          className={`group w-full min-h-[48px] flex items-center justify-between py-3 px-2 border-b border-white/10 transition-colors cursor-pointer text-left ${
                            isHighlighted
                              ? "bg-[#C5A880]/14 text-[#F5F3EF]"
                              : "bg-transparent text-[#F5F3EF]/85 hover:text-[#F5F3EF]"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span
                              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                                isHighlighted
                                  ? "bg-[#C5A880] shadow-[0_0_8px_rgba(197,168,128,0.85)]"
                                  : "bg-white/35 group-hover:bg-[#C5A880]"
                              }`}
                            />
                            <span className="text-xs tracking-[0.12em] uppercase">
                              {room.name}
                            </span>
                          </span>
                          <ArrowRight
                            className={`h-4 w-4 transition-all duration-200 ${
                              isHighlighted
                                ? "text-[#C5A880] translate-x-0.5"
                                : "text-[#9BA3B0] group-hover:text-[#C5A880]"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="pt-7 mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={handleManualBackToTower}
                    className="inline-flex min-h-[44px] items-center justify-center sm:justify-start gap-2 text-[10px] tracking-[0.2em] uppercase text-[#9BA3B0] hover:text-[#D4AF6A] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>BACK TO TOWER</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualRequestFloorPlan}
                    className="min-h-[44px] border border-[#D4AF6A]/65 text-[#F5F3EF] hover:bg-[#D4AF6A] hover:text-[#0B0F17] transition-colors px-5 py-2.5 text-[10px] tracking-[0.18em] uppercase cursor-pointer whitespace-nowrap"
                  >
                    REQUEST FLOOR PLAN
                  </button>
                </div>
              </div>
            </>
          )}
        </motion.aside>
      </div>
    </section>
  );
}
