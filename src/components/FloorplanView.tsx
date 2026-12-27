"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ResidenceDTO, RoomDTO } from "@/lib/types";

interface FloorplanViewProps {
  residence: ResidenceDTO;
  onSelectRoom: (room: RoomDTO) => void;
  onBackToTower: () => void;
  onRequestFloorPlan: (residence: ResidenceDTO) => void;
}

export function FloorplanView({
  residence,
  onSelectRoom,
  onBackToTower,
  onRequestFloorPlan,
}: FloorplanViewProps) {
  const [hoveredRoomSlug, setHoveredRoomSlug] = useState<string | null>(null);

  const sortedRooms = useMemo(
    () => [...residence.rooms].sort((a, b) => a.sortOrder - b.sortOrder),
    [residence.rooms]
  );

  return (
    <section
      className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden lg:overflow-hidden bg-[#070A10] pt-[72px] [-webkit-overflow-scrolling:touch]"
      aria-label={`Floor ${residence.floorNumber} ${residence.title} floor plan`}
    >
      {/* Subtle Ambient Radial Glow */}
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 36% 52%, rgba(212, 175, 106, 0.08) 0%, rgba(7, 10, 16, 0) 58%)",
        }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row min-h-[calc(100dvh-72px)] lg:h-[calc(100dvh-72px)]">
        {/* Left/Center Isometric Cutaway Canvas (~65%) */}
        <div className="relative w-full lg:w-[65%] flex items-center justify-center px-4 py-6 sm:px-10 lg:px-14 lg:py-10 min-h-[38dvh] lg:min-h-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative inline-block max-w-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={residence.cutawayImageUrl}
              alt={`${residence.title} isometric cutaway floor plan`}
              className="block max-w-full max-h-[46dvh] lg:max-h-[calc(100dvh-148px)] w-auto h-auto object-contain select-none"
              draggable={false}
            />

            {/* Soft Radial Vignette to Blend Into #070A10 */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at center, transparent 58%, rgba(7, 10, 16, 0.85) 100%)",
              }}
            />

            {/* Interactive Room Hotspots (44x44px minimum touch targets) */}
            {sortedRooms.map((room) => {
              const isHighlighted = hoveredRoomSlug === room.slug;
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
                    onMouseEnter={() => setHoveredRoomSlug(room.slug)}
                    onMouseLeave={() => setHoveredRoomSlug(null)}
                    onFocus={() => setHoveredRoomSlug(room.slug)}
                    onBlur={() => setHoveredRoomSlug(null)}
                    onClick={() => onSelectRoom(room)}
                    className="relative flex items-center justify-center min-w-[44px] min-h-[44px] cursor-pointer focus:outline-none [-webkit-tap-highlight-color:transparent]"
                    aria-label={`Enter ${room.name}`}
                  >
                    <span
                      className={`pointer-events-none absolute w-7 h-7 rounded-full border border-[#D4AF6A] animate-hotspot-pulse ${
                        isHighlighted ? "bg-[#D4AF6A]/25" : "bg-transparent"
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute rounded-full border transition-all duration-200 ${
                        isHighlighted
                          ? "w-7 h-7 border-[#D4AF6A] bg-[#D4AF6A]/20"
                          : "w-5 h-5 border-[#F5F3EF]/75 bg-black/40"
                      }`}
                    />
                    <span
                      className={`pointer-events-none relative rounded-full transition-all duration-200 ${
                        isHighlighted
                          ? "w-2.5 h-2.5 bg-[#D4AF6A] shadow-[0_0_12px_rgba(212,175,106,0.9)]"
                          : "w-2 h-2 bg-[#F5F3EF]"
                      }`}
                    />
                  </button>

                  {/* Floating Tooltip Pill */}
                  <AnimatePresence>
                    {isHighlighted && (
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
          </motion.div>
        </div>

        {/* Right Specification Drawer (Bottom Sheet styling on mobile) */}
        <motion.aside
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel-strong w-full lg:w-[35%] lg:h-full rounded-t-2xl lg:rounded-none border-t lg:border-t-0 lg:border-l border-white/14 px-6 py-6 sm:px-10 lg:px-10 lg:py-10 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-between overflow-y-auto"
        >
          {/* Mobile Sheet Handle */}
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/25 lg:hidden" />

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

            {/* Interactive Room List (48px min height touch rows) */}
            <div>
              <p className="text-[10px] tracking-[0.22em] text-[#9BA3B0] uppercase mb-2.5">
                EXPLORE INTERIORS
              </p>
              <div className="border-t border-white/10">
                {sortedRooms.map((room) => {
                  const isHighlighted = hoveredRoomSlug === room.slug;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onMouseEnter={() => setHoveredRoomSlug(room.slug)}
                      onMouseLeave={() => setHoveredRoomSlug(null)}
                      onFocus={() => setHoveredRoomSlug(room.slug)}
                      onBlur={() => setHoveredRoomSlug(null)}
                      onClick={() => onSelectRoom(room)}
                      className={`group w-full min-h-[48px] flex items-center justify-between py-3 px-2 border-b border-white/10 transition-colors cursor-pointer text-left ${
                        isHighlighted
                          ? "bg-[#D4AF6A]/10 text-[#F5F3EF]"
                          : "bg-transparent text-[#F5F3EF]/85 hover:text-[#F5F3EF]"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            isHighlighted
                              ? "bg-[#D4AF6A] shadow-[0_0_8px_rgba(212,175,106,0.8)]"
                              : "bg-white/35 group-hover:bg-[#D4AF6A]"
                          }`}
                        />
                        <span className="text-xs tracking-[0.12em] uppercase">
                          {room.name}
                        </span>
                      </span>
                      <ArrowRight
                        className={`h-4 w-4 transition-all duration-200 ${
                          isHighlighted
                            ? "text-[#D4AF6A] translate-x-0.5"
                            : "text-[#9BA3B0] group-hover:text-[#D4AF6A]"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="pt-7 mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onBackToTower}
              className="inline-flex min-h-[44px] items-center justify-center sm:justify-start gap-2 text-[10px] tracking-[0.2em] uppercase text-[#9BA3B0] hover:text-[#D4AF6A] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>BACK TO TOWER</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestFloorPlan(residence)}
              className="min-h-[44px] border border-[#D4AF6A]/65 text-[#F5F3EF] hover:bg-[#D4AF6A] hover:text-[#0B0F17] transition-colors px-5 py-2.5 text-[10px] tracking-[0.18em] uppercase cursor-pointer whitespace-nowrap"
            >
              REQUEST FLOOR PLAN
            </button>
          </div>
        </motion.aside>
      </div>
    </section>
  );
}
