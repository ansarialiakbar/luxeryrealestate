"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import type { ResidenceDTO, RoomDTO } from "@/lib/types";

interface RoomViewProps {
  residence: ResidenceDTO;
  room: RoomDTO;
  onSelectRoom: (room: RoomDTO) => void;
  onBackToFloorplan: () => void;
}

export function RoomView({
  residence,
  room,
  onSelectRoom,
  onBackToFloorplan,
}: RoomViewProps) {
  const sortedRooms = useMemo(
    () => [...residence.rooms].sort((a, b) => a.sortOrder - b.sortOrder),
    [residence.rooms]
  );

  return (
    <section
      className="relative h-screen w-screen overflow-hidden bg-[#070A10]"
      aria-label={`${room.name} in ${residence.title}`}
    >
      {/* Full-Bleed Interior Image with Zoom/Crossfade */}
      <AnimatePresence mode="wait">
        <motion.div
          key={room.id}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1.0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={room.imageUrl}
            alt={`${room.name} — Floor ${residence.floorNumber} ${residence.title}`}
            className="h-full w-full object-cover object-center select-none"
            draggable={false}
          />
        </motion.div>
      </AnimatePresence>

      {/* Subtle Top & Bottom Gradient Scrims */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-32 bg-gradient-to-b from-black/55 to-transparent z-20" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/85 via-black/35 to-transparent z-20" />

      {/* Persistent Bottom Navigation Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 px-6 md:px-12 pb-8 pt-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        {/* Left: Back Link + Eyebrow + Room Title */}
        <div>
          <button
            type="button"
            onClick={onBackToFloorplan}
            className="inline-flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#9BA3B0] hover:text-[#D4AF6A] transition-colors mb-4 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>BACK TO FLOOR PLAN</span>
          </button>

          <p className="text-[10px] tracking-[0.22em] text-[#D4AF6A] uppercase mb-1.5">
            FLOOR {residence.floorNumber} · {residence.title}
          </p>

          <AnimatePresence mode="wait">
            <motion.h1
              key={room.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-4xl md:text-5xl font-normal text-[#F5F3EF] leading-none"
            >
              {room.name}
            </motion.h1>
          </AnimatePresence>
        </div>

        {/* Right: Horizontal Segmented Room Switcher */}
        <nav
          className="flex flex-wrap items-center gap-2"
          aria-label="Room switcher"
        >
          {sortedRooms.map((item) => {
            const isActive = item.id === room.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRoom(item)}
                className={`px-3.5 py-2 text-[10px] tracking-[0.18em] uppercase border transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#F5F3EF] text-[#0B0F17] border-[#F5F3EF] font-medium"
                    : "border-white/20 text-[#F5F3EF]/80 hover:border-[#D4AF6A] hover:text-[#F5F3EF] bg-black/30 backdrop-blur-sm"
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
