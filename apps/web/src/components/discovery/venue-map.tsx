"use client";

import { useEffect, useRef } from "react";
import type { PublicEvent } from "@/components/discovery/types";

interface LeafletMapInstance {
  remove: () => void;
  setView: (center: [number, number], zoom: number) => LeafletMapInstance;
}

interface LeafletGlobal {
  map: (el: HTMLElement) => LeafletMapInstance;
  tileLayer: (
    url: string,
    options: { attribution: string; maxZoom: number }
  ) => { addTo: (map: LeafletMapInstance) => void };
  marker: (coords: [number, number]) => {
    addTo: (map: LeafletMapInstance) => {
      bindPopup: (html: string) => void;
    };
  };
}

declare global {
  interface Window {
    L?: LeafletGlobal;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function VenueMap({ events }: { events: PublicEvent[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMapInstance | null>(null);

  useEffect(() => {
    let cancelled = false;

    function initMap() {
      if (cancelled || !containerRef.current || !window.L) {
        return;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const L = window.L;
      const map = L.map(containerRef.current).setView([49.2488, -122.9805], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const byVenue = new Map<string, PublicEvent[]>();
      for (const event of events) {
        const list = byVenue.get(event.venue.id) ?? [];
        list.push(event);
        byVenue.set(event.venue.id, list);
      }

      for (const venueEvents of byVenue.values()) {
        const venue = venueEvents[0].venue;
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
        L.marker([venue.latitude, venue.longitude]).addTo(map).bindPopup(popup);
      }

      mapRef.current = map;
    }

    if (window.L) {
      initMap();
    } else {
      if (!document.getElementById("leaflet-css")) {
        const link = document.createElement("link");
        link.id = "leaflet-css";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = initMap;
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [events]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div ref={containerRef} className="h-[460px] w-full" />
    </div>
  );
}
