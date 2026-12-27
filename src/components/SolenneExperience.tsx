"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  FeaturedListing,
  InquiryType,
  ResidenceDTO,
  RoomDTO,
  ViewState,
} from "@/lib/types";
import { TopNav } from "@/components/TopNav";
import { TowerView } from "@/components/TowerView";
import { FloorplanView } from "@/components/FloorplanView";
import { RoomView } from "@/components/RoomView";
import { InquiryModal } from "@/components/InquiryModal";
import {
  CollectionOverlay,
  type OverlayTab,
} from "@/components/CollectionOverlay";
import { FeaturedListingsSection } from "@/components/FeaturedListingsSection";
import { MortgageCalculator } from "@/components/MortgageCalculator";
import { NeighborhoodMapSection } from "@/components/NeighborhoodMapSection";
import { NewsletterFooter } from "@/components/NewsletterFooter";
import { ScrollProgressIndicator } from "@/components/ScrollProgressIndicator";
import { MobileBottomBar } from "@/components/MobileBottomBar";
import { ToastProvider } from "@/components/ui/toast";

type InspectionPhase = "idle" | "zooming-in" | "inspecting" | "zooming-out";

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
  const [lastVisitedFloorId, setLastVisitedFloorId] = useState<number | null>(
    null
  );
  const [highlightReturn, setHighlightReturn] = useState(false);
  const [inspectionPhase, setInspectionPhase] =
    useState<InspectionPhase>("idle");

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

  // Lock body scroll only inside full-bleed spatial views ('floorplan' | 'room')
  useEffect(() => {
    if (view === "tower") {
      document.body.style.overflowY = "auto";
    } else {
      window.scrollTo({ top: 0 });
      document.body.style.overflowY = "hidden";
    }
    return () => {
      document.body.style.overflowY = "auto";
    };
  }, [view]);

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
    const exitedId = selectedResidence?.id ?? lastVisitedFloorId;
    if (selectedResidence) {
      setLastVisitedFloorId(selectedResidence.id);
    }
    setView("tower");
    setSelectedResidence(null);
    setSelectedRoom(null);
    syncHistory("tower", null, null, "push");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (exitedId != null) {
      setInspectionPhase("zooming-out");
      setHighlightReturn(true);
    } else {
      setInspectionPhase("idle");
    }
  }, [syncHistory, selectedResidence, lastVisitedFloorId]);

  const goToFloorplan = useCallback(
    (residence: ResidenceDTO) => {
      setActiveTab(null);
      setHighlightReturn(false);
      setLastVisitedFloorId(residence.id);
      setSelectedResidence(residence);
      setSelectedRoom(null);
      setInspectionPhase("inspecting");
      setView("floorplan");
      syncHistory("floorplan", residence, null, "push");
    },
    [syncHistory]
  );

  const handlePhaseChange = useCallback((phase: InspectionPhase) => {
    setInspectionPhase(phase);
  }, []);

  const handleClearReturnHighlight = useCallback(() => {
    setHighlightReturn(false);
  }, []);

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

  const handleBookListingViewing = useCallback(
    (listing: FeaturedListing) => {
      const matched =
        initialResidences.find((r) => r.id === listing.residenceId) ?? null;
      handleOpenTour(matched);
    },
    [initialResidences, handleOpenTour]
  );

  const handleOpenFloorPlanRequest = useCallback((residence: ResidenceDTO) => {
    setInquiryType("floor_plan");
    setInquiryResidence(residence);
    setInquiryOpen(true);
  }, []);

  const handleToggleTab = useCallback((tab: Exclude<OverlayTab, null>) => {
    setActiveTab((current) => (current === tab ? null : tab));
  }, []);

  return (
    <ToastProvider>
      <main className="relative min-h-screen w-full bg-[#070A10] text-[#F5F3EF]">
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
              className="w-full"
            >
              <TowerView
                residences={initialResidences}
                onSelectFloor={goToFloorplan}
                lastVisitedFloorId={lastVisitedFloorId}
                highlightReturn={highlightReturn}
                inspectionPhase={inspectionPhase}
                onPhaseChange={handlePhaseChange}
                onClearReturnHighlight={handleClearReturnHighlight}
              />
              <FeaturedListingsSection
                onBookViewing={handleBookListingViewing}
              />
              <MortgageCalculator />
              <NeighborhoodMapSection />
              <div className="pb-[64px] md:pb-0">
                <NewsletterFooter />
              </div>
              <ScrollProgressIndicator />
              <MobileBottomBar
                onInspectFloors={() => handleToggleTab("residences")}
                onBookTour={() => handleOpenTour(null)}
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
              className="fixed inset-0 z-30 h-[100dvh] w-full overflow-hidden"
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
              className="fixed inset-0 z-30 h-[100dvh] w-full overflow-hidden"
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
    </ToastProvider>
  );
}
