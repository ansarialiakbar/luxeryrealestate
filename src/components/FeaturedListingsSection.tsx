"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  X,
} from "lucide-react";
import type {
  FeaturedListing,
  ListingMode,
  ListingPropertyType,
} from "@/lib/types";
import { FEATURED_LISTINGS } from "@/data/portfolio-data";

interface FeaturedListingsSectionProps {
  onBookViewing: (listing: FeaturedListing) => void;
}

const BUY_PRICE_RANGES = [
  { id: "all", label: "All Prices", min: 0, max: Infinity },
  { id: "under-5", label: "Under $5M", min: 0, max: 4999999 },
  { id: "5-7", label: "$5M – $7M", min: 5000000, max: 7000000 },
  { id: "over-7", label: "$7M+", min: 7000001, max: Infinity },
];

const RENT_PRICE_RANGES = [
  { id: "all", label: "All Rates", min: 0, max: Infinity },
  { id: "under-25k", label: "Under $25k", min: 0, max: 24999 },
  { id: "over-25k", label: "$25k+ / mo", min: 25000, max: Infinity },
];

const PROPERTY_TYPES: { id: "all" | ListingPropertyType; label: string }[] = [
  { id: "all", label: "All Types" },
  { id: "penthouse", label: "Penthouse" },
  { id: "residence", label: "Residence" },
  { id: "villa", label: "Villa" },
];

export function FeaturedListingsSection({
  onBookViewing,
}: FeaturedListingsSectionProps) {
  const [mode, setMode] = useState<ListingMode>("buy");
  const [priceRangeId, setPriceRangeId] = useState("all");
  const [propertyType, setPropertyType] = useState<"all" | ListingPropertyType>(
    "all"
  );
  const [selectedListing, setSelectedListing] =
    useState<FeaturedListing | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);

  const priceRanges = mode === "buy" ? BUY_PRICE_RANGES : RENT_PRICE_RANGES;

  const filteredListings = useMemo(() => {
    const activeRange =
      priceRanges.find((r) => r.id === priceRangeId) ?? priceRanges[0];
    return FEATURED_LISTINGS.filter((item) => {
      if (item.mode !== mode) return false;
      if (propertyType !== "all" && item.propertyType !== propertyType) {
        return false;
      }
      if (
        item.priceValue < activeRange.min ||
        item.priceValue > activeRange.max
      ) {
        return false;
      }
      return true;
    });
  }, [mode, priceRangeId, propertyType, priceRanges]);

  const openListing = (listing: FeaturedListing) => {
    setSelectedListing(listing);
    setGalleryIndex(0);
  };

  const switchMode = (next: ListingMode) => {
    setMode(next);
    setPriceRangeId("all");
  };

  const whatsappUrl = selectedListing
    ? `https://wa.me/13055550194?text=${encodeURIComponent(
        `Hello The Solenne concierge, I would like private details regarding ${selectedListing.title} (${selectedListing.priceLabel}).`
      )}`
    : "#";

  return (
    <section
      id="listings"
      className="relative border-t border-white/10 bg-[#070A10] px-6 py-24 md:px-12 lg:px-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D4AF6A]">
              CURATED PORTFOLIO
            </p>
            <h2 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[#F5F3EF] md:text-5xl">
              Featured Residences
            </h2>
          </div>

          {/* Buy / Rent Toggle */}
          <div className="inline-flex self-start border border-white/15 bg-white/[0.03] p-1">
            {(["buy", "rent"] as ListingMode[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => switchMode(opt)}
                className={`px-6 py-2 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors ${
                  mode === opt
                    ? "bg-[#F5F3EF] text-[#0B0F17]"
                    : "text-[#9BA3B0] hover:text-[#F5F3EF]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mb-10 flex flex-col gap-5 border-y border-white/10 py-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]">
              Type:
            </span>
            {PROPERTY_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPropertyType(t.id)}
                className={`border px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  propertyType === t.id
                    ? "border-[#D4AF6A] bg-[#D4AF6A]/15 text-[#D4AF6A]"
                    : "border-white/12 text-[#9BA3B0] hover:border-white/30 hover:text-[#F5F3EF]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]">
              Price:
            </span>
            {priceRanges.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setPriceRangeId(r.id)}
                className={`border px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  priceRangeId === r.id
                    ? "border-[#F5F3EF] bg-[#F5F3EF]/10 text-[#F5F3EF]"
                    : "border-white/12 text-[#9BA3B0] hover:border-white/30 hover:text-[#F5F3EF]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Listing Grid */}
        {filteredListings.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center py-20 text-center">
            <p className="font-serif text-2xl text-[#F5F3EF]">
              No matching residences
            </p>
            <p className="mt-2 text-sm text-[#9BA3B0]">
              Adjust your price range or property type filters to view available inventory.
            </p>
            <button
              type="button"
              onClick={() => {
                setPriceRangeId("all");
                setPropertyType("all");
              }}
              className="mt-6 border border-[#D4AF6A]/50 px-5 py-2 text-[10px] uppercase tracking-[0.2em] text-[#D4AF6A] hover:bg-[#D4AF6A]/10"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((listing) => (
              <motion.article
                key={listing.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => openListing(listing)}
                className="group glass-panel flex cursor-pointer flex-col overflow-hidden transition-colors hover:border-[#D4AF6A]/50"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0F17]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={listing.images[0]}
                    alt={listing.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070A10]/80 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 border border-[#D4AF6A]/45 bg-[#070A10]/75 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-[#D4AF6A] backdrop-blur-md">
                    {listing.badge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                        {listing.subtitle}
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-normal text-[#F5F3EF]">
                        {listing.title}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3 flex items-center gap-1.5 text-xs text-[#9BA3B0]">
                    <MapPin className="h-3.5 w-3.5 text-[#D4AF6A]" />
                    {listing.location}
                  </p>

                  <div className="mt-5 flex items-center gap-4 border-t border-white/10 pt-4 text-[11px] uppercase tracking-[0.14em] text-[#F5F3EF]/85">
                    <span>{listing.bedrooms} BD</span>
                    <span className="text-white/25">·</span>
                    <span>{listing.bathrooms} BA</span>
                    <span className="text-white/25">·</span>
                    <span>{listing.sqft.toLocaleString()} SF</span>
                  </div>

                  <div className="mt-5 flex items-center justify-between pt-2">
                    <span className="font-serif text-2xl text-[#D4AF6A]">
                      {listing.priceLabel}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#F5F3EF]/75 transition-colors group-hover:text-[#D4AF6A]">
                      DETAILS →
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      {/* Smooth Side Detail Drawer */}
      <AnimatePresence>
        {selectedListing && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedListing(null)}
              className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              key="drawer-panel"
              initial={{ y: "100%", x: 0 }}
              animate={{ y: 0, x: 0 }}
              exit={{ y: "100%", x: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="glass-panel-strong fixed inset-x-0 bottom-0 z-[90] flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-2xl shadow-[0_0_80px_rgba(0,0,0,0.85)] [-webkit-overflow-scrolling:touch] md:inset-x-auto md:inset-y-0 md:right-0 md:max-h-none md:max-w-xl md:rounded-none"
            >
              {/* Mobile Sheet Handle */}
              <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-white/25 md:hidden" />

              {/* Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0A0E16]/90 px-5 py-4 backdrop-blur-md md:px-6 md:py-5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                    {selectedListing.badge}
                  </p>
                  <p className="text-xs text-[#9BA3B0]">
                    {selectedListing.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedListing(null)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/15 text-[#9BA3B0] transition-colors hover:border-[#D4AF6A] hover:text-[#F5F3EF]"
                  aria-label="Close listing details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Image Gallery */}
              <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#070A10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedListing.images[galleryIndex]}
                  alt={`${selectedListing.title} photo ${galleryIndex + 1}`}
                  className="h-full w-full object-cover"
                />
                {selectedListing.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryIndex(
                          (idx) =>
                            (idx - 1 + selectedListing.images.length) %
                            selectedListing.images.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 border border-white/20 bg-black/55 p-2 text-[#F5F3EF] backdrop-blur-sm transition-colors hover:border-[#D4AF6A]"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryIndex(
                          (idx) => (idx + 1) % selectedListing.images.length
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 border border-white/20 bg-black/55 p-2 text-[#F5F3EF] backdrop-blur-sm transition-colors hover:border-[#D4AF6A]"
                      aria-label="Next photo"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnails */}
              <div className="grid grid-cols-4 gap-2 border-b border-white/10 p-4">
                {selectedListing.images.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setGalleryIndex(i)}
                    className={`aspect-[16/10] overflow-hidden border transition-all ${
                      galleryIndex === i
                        ? "border-[#D4AF6A] opacity-100"
                        : "border-white/10 opacity-55 hover:opacity-90"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="font-serif text-3xl font-normal text-[#F5F3EF]">
                    {selectedListing.title}
                  </h3>
                  <span className="font-serif text-2xl text-[#D4AF6A]">
                    {selectedListing.priceLabel}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-4 text-center">
                  <div>
                    <p className="font-serif text-2xl text-[#F5F3EF]">
                      {selectedListing.bedrooms}
                    </p>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#9BA3B0]">
                      Bedrooms
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-2xl text-[#F5F3EF]">
                      {selectedListing.bathrooms}
                    </p>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#9BA3B0]">
                      Baths
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-2xl text-[#F5F3EF]">
                      {selectedListing.sqft.toLocaleString()}
                    </p>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#9BA3B0]">
                      Sq Ft
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-[#9BA3B0]">
                  {selectedListing.description}
                </p>

                <div className="mt-6">
                  <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-[#D4AF6A]">
                    RESIDENCE AMENITIES
                  </p>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {selectedListing.amenities.map((amenity) => (
                      <li
                        key={amenity}
                        className="flex items-center gap-2 text-xs text-[#F5F3EF]/85"
                      >
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#D4AF6A]" />
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTAs */}
                <div className="mt-auto grid grid-cols-1 gap-3 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedListing;
                      setSelectedListing(null);
                      onBookViewing(target);
                    }}
                    className="min-h-[46px] bg-[#F5F3EF] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#0B0F17] transition-colors hover:bg-[#D4AF6A]"
                  >
                    Book Viewing
                  </button>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#D4AF6A]/60 bg-[#D4AF6A]/10 px-5 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4AF6A] transition-colors hover:bg-[#D4AF6A]/20"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat on WhatsApp
                  </a>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </section>
  );
}
