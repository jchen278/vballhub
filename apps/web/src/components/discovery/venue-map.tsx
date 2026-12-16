"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PublicEvent } from "@/components/discovery/types";

const PIN_ICON = L.divIcon({
  className: "",
  html: `<div style="width:24px;height:24px;border-radius:9999px 9999px 9999px 0;background:#0f172a;border:2px solid #ffffff;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(15,23,42,0.35);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 24],
  popupAnchor: [0, -24],
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function VenueMap({ events }: { events: PublicEvent[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const map = L.map(containerRef.current).setView([49.2488, -122.9805], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      markersLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) {
      return;
    }

    markersLayer.clearLayers();

    const byVenue = new Map<string, PublicEvent[]>();
    for (const event of events) {
      const list = byVenue.get(event.venue.id) ?? [];
      list.push(event);
      byVenue.set(event.venue.id, list);
    }

    for (const venueEvents of byVenue.values()) {
      const venue = venueEvents[0].venue;
      if (!Number.isFinite(venue.latitude) || !Number.isFinite(venue.longitude)) {
        continue;
      }
      const titles = venueEvents
        .slice(0, 4)
        .map(
          (ev) =>
            `<li><strong>${escapeHtml(ev.title)}</strong> (${escapeHtml(ev.startDate)})</li>`
        )
        .join("");
      const popup = `
        <div style="min-width:180px">
          <div style="font-weight:600;margin-bottom:4px">${escapeHtml(venue.name)}</div>
          <div style="font-size:12px;color:#64748b;margin-bottom:6px">${escapeHtml(venue.address)}</div>
          <ul style="font-size:12px;padding-left:16px;margin:0">${titles}</ul>
        </div>
      `;
      L.marker([venue.latitude, venue.longitude], { icon: PIN_ICON })
        .bindPopup(popup)
        .addTo(markersLayer);
    }
  }, [events]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div ref={containerRef} className="h-[460px] w-full" />
    </div>
  );
}
