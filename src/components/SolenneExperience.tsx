"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { InquiryType, ResidenceDTO, RoomDTO, ViewState } from "@/lib/types";
import { TopNav } from "@/components/TopNav";
import { TowerView } from "@/components/TowerView";
import { FloorplanView } from "@/components/FloorplanView";
import { RoomView } from "@/components/RoomView";
import { InquiryModal } from "@/components/InquiryModal";
import {
  CollectionOverlay,
  type OverlayTab,
} from "@/components/CollectionOverlay";

interface SolenneExperienceProps {
  initialResidences: ResidenceDTO[];
}

function resolveStateFromSearch(
  search: string,
  residences: ResidenceDTO[]
): {
  view: ViewState;
  residence: ResidenceDTO | null;
  room: RoomDTO | null;
} {
  const params = new URLSearchParams(search);
  const rawView = params.get("view");
  const floorParam = params.get("floor");
  const roomParam = params.get("room");

  if (!floorParam) {
    return { view: "tower", residence: null, room: null };
  }

  const floorNum = Number(floorParam);
  const matchedResidence = residences.find((r) => r.floorNumber === floorNum);
  if (!matchedResidence) {
    return { view: "tower", residence: null, room: null };
  }

  if (rawView === "room" && roomParam) {
    const matchedRoom = matchedResidence.rooms.find(
      (rm) => rm.slug === roomParam
    );
    if (matchedRoom) {
      return {
        view: "room",
        residence: matchedResidence,
        room: matchedRoom,
      };
    }
  }

  if (rawView === "floorplan" || rawView === "room") {
    return { view: "floorplan", residence: matchedResidence, room: null };
  }

  return { view: "tower", residence: null, room: null };
}

function buildSearchString(
  view: ViewState,
  residence: ResidenceDTO | null,
  room: RoomDTO | null
): string {
  if (view === "tower" || !residence) {
    return "";
  }
  const params = new URLSearchParams();
  params.set("view", view);
  params.set("floor", String(residence.floorNumber));
  if (view === "room" && room) {
    params.set("room", room.slug);
  }
  return `?${params.toString()}`;
}

export function SolenneExperience({
  initialResidences,
}: SolenneExperienceProps) {
  const [view, setView] = useState<ViewState>("tower");
  const [selectedResidence, setSelectedResidence] =
    useState<ResidenceDTO | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<RoomDTO | null>(null);

  const [activeTab, setActiveTab] = useState<OverlayTab>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryType, setInquiryType] = useState<InquiryType>("private_tour");
  const [inquiryResidence, setInquiryResidence] = useState<ResidenceDTO | null>(
    null
  );

  // Sync initial URL query params after mount to avoid hydration mismatches
  useEffect(() => {
    const next = resolveStateFromSearch(
      window.location.search,
      initialResidences
    );
    setView(next.view);
    setSelectedResidence(next.residence);
    setSelectedRoom(next.room);

    const handlePopState = () => {
      const popped = resolveStateFromSearch(
        window.location.search,
        initialResidences
      );
      setView(popped.view);
      setSelectedResidence(popped.residence);
      setSelectedRoom(popped.room);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [initialResidences]);

  const syncHistory = useCallback(
    (
      nextView: ViewState,
      nextResidence: ResidenceDTO | null,
      nextRoom: RoomDTO | null,
      mode: "push" | "replace" = "push"
    ) => {
      const search = buildSearchString(nextView, nextResidence, nextRoom);
      const nextUrl = `${window.location.pathname}${search}`;
      if (mode === "push") {
        window.history.pushState(null, "", nextUrl);
      } else {
        window.history.replaceState(null, "", nextUrl);
      }
    },
    []
  );

  const goToTower = useCallback(() => {
    setActiveTab(null);
    setView("tower");
    setSelectedResidence(null);
    setSelectedRoom(null);
    syncHistory("tower", null, null, "push");
  }, [syncHistory]);

  const goToFloorplan = useCallback(
    (residence: ResidenceDTO) => {
      setActiveTab(null);
      setSelectedResidence(residence);
      setSelectedRoom(null);
      setView("floorplan");
      syncHistory("floorplan", residence, null, "push");
    },
    [syncHistory]
  );

  const goToRoom = useCallback(
    (room: RoomDTO) => {
      if (!selectedResidence) return;
      setSelectedRoom(room);
      setView("room");
      syncHistory("room", selectedResidence, room, "push");
    },
    [selectedResidence, syncHistory]
  );

  const handleOpenTour = useCallback((residence?: ResidenceDTO | null) => {
    setInquiryType("private_tour");
    setInquiryResidence(residence ?? null);
    setInquiryOpen(true);
  }, []);

  const handleOpenFloorPlanRequest = useCallback((residence: ResidenceDTO) => {
    setInquiryType("floor_plan");
    setInquiryResidence(residence);
    setInquiryOpen(true);
  }, []);

  const handleToggleTab = useCallback((tab: Exclude<OverlayTab, null>) => {
    setActiveTab((current) => (current === tab ? null : tab));
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070A10] text-[#F5F3EF]">
      <TopNav
        activeTab={activeTab}
        onGoHome={goToTower}
        onOpenTab={handleToggleTab}
        onRequestTour={() => handleOpenTour(selectedResidence)}
      />

      <AnimatePresence mode="wait">
        {view === "tower" && (
          <motion.div
            key="view-tower"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            <TowerView
              residences={initialResidences}
              onSelectFloor={goToFloorplan}
            />
          </motion.div>
        )}

        {view === "floorplan" && selectedResidence && (
          <motion.div
            key={`view-floorplan-${selectedResidence.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            <FloorplanView
              residence={selectedResidence}
              onSelectRoom={goToRoom}
              onBackToTower={goToTower}
              onRequestFloorPlan={handleOpenFloorPlanRequest}
            />
          </motion.div>
        )}

        {view === "room" && selectedResidence && selectedRoom && (
          <motion.div
            key={`view-room-${selectedResidence.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            <RoomView
              residence={selectedResidence}
              room={selectedRoom}
              onSelectRoom={goToRoom}
              onBackToFloorplan={() => goToFloorplan(selectedResidence)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <CollectionOverlay
        activeTab={activeTab}
        onClose={() => setActiveTab(null)}
        residences={initialResidences}
        onSelectResidence={goToFloorplan}
        onRequestTour={(residence) => {
          setActiveTab(null);
          handleOpenTour(residence ?? null);
        }}
      />

      <InquiryModal
        open={inquiryOpen}
        onOpenChange={setInquiryOpen}
        inquiryType={inquiryType}
        residence={inquiryResidence}
      />
    </main>
  );
}
