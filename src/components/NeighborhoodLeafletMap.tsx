"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { NeighborhoodHighlight } from "@/data/portfolio-data";

interface NeighborhoodLeafletMapProps {
  highlights: NeighborhoodHighlight[];
  activeId: string;
  onSelect: (id: string) => void;
}

export default function NeighborhoodLeafletMap({
  highlights,
  activeId,
  onSelect,
}: NeighborhoodLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [25.771, -80.195],
      zoom: 13,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    highlights.forEach((item) => {
      const isFlagship = item.id === "solenne-tower";
      const icon = L.divIcon({
        className: "solenne-map-pin",
        html: isFlagship
          ? `<div style="position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;">
              <span style="position:absolute;inset:-6px;border-radius:9999px;border:1px solid rgba(212,175,106,0.75);background:rgba(212,175,106,0.18);"></span>
              <span style="width:10px;height:10px;background:#D4AF6A;border:2px solid #F5F3EF;display:block;box-shadow:0 0 14px rgba(212,175,106,0.9);"></span>
            </div>`
          : `<div style="width:10px;height:10px;background:#F5F3EF;border:2px solid #D4AF6A;border-radius:9999px;box-shadow:0 0 10px rgba(0,0,0,0.8);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const marker = L.marker(item.coordinates, { icon })
        .addTo(map)
        .bindPopup(
          `<div style="padding:4px 2px;min-width:160px;">
            <div style="font-size:9px;letter-spacing:0.18em;color:#D4AF6A;text-transform:uppercase;">${item.category}</div>
            <div style="font-size:15px;font-family:Georgia,serif;color:#F5F3EF;margin-top:2px;">${item.name}</div>
            <div style="font-size:11px;color:#9BA3B0;margin-top:3px;">${item.distance}</div>
          </div>`
        );

      marker.on("click", () => onSelect(item.id));
      markersRef.current.set(item.id, marker);
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, [highlights, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const item = highlights.find((h) => h.id === activeId);
    const marker = markersRef.current.get(activeId);
    if (item && marker) {
      map.flyTo(item.coordinates, item.id === "mia-airport" ? 12 : 14, {
        duration: 0.7,
      });
      marker.openPopup();
    }
  }, [activeId, highlights]);

  return <div ref={containerRef} className="h-full w-full min-h-[420px]" />;
}
