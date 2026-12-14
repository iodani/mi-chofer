"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Coords {
  lat: number;
  lng: number;
  label?: string;
}

interface Props {
  pickup: Coords;
  stops: Coords[];
  dropoff: Coords;
  routeCoords: Array<[number, number]>;
}

function makeCarPinIcon(colorHex: string) {
  return L.divIcon({
    className: "",
    iconSize: [40, 48],
    iconAnchor: [20, 48],
    html: `
      <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 0C8.954 0 0 8.954 0 20C0 33.8 20 48 20 48C20 48 40 33.8 40 20C40 8.954 31.046 0 20 0Z" fill="${colorHex}"/>
        <circle cx="20" cy="19" r="13.5" fill="#FFFFFF"/>
        <g transform="translate(9.5, 9) scale(1.22)">
          <path fill="${colorHex}" d="M12.469 8.128l-.758-1.955a.816.816 0 0 0-.726-.498H6.054a.816.816 0 0 0-.727.498L4.57 8.128a1.43 1.43 0 0 0-1.052 1.375v2.046c0 .175.142.317.317.317h.496v1.147c0 .131.106.237.238.237h.892a.238.238 0 0 0 .237-.237v-1.147h5.644v1.147c0 .131.106.237.237.237h.892a.238.238 0 0 0 .238-.237v-1.147h.496a.318.318 0 0 0 .317-.317V9.503a1.43 1.43 0 0 0-1.052-1.375zm-7.445.582a.792.792 0 1 0 .792.792.792.792 0 0 0-.792-.792zm5.96-2.402a.192.192 0 0 1 .137.094l.65 1.676H5.267l.65-1.676a.192.192 0 0 1 .136-.094h4.93zm1.04 2.402a.792.792 0 1 0 .792.792.792.792 0 0 0-.791-.792z"/>
        </g>
      </svg>
    `,
  });
}

function makeStopPinIcon(index: number) {
  return L.divIcon({
    className: "",
    iconSize: [34, 42],
    iconAnchor: [17, 42],
    html: `
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M17 0C7.611 0 0 7.611 0 17C0 28.9 17 42 17 42C17 42 34 28.9 34 17C34 7.611 26.389 0 17 0Z" fill="#DC2626"/>
        <circle cx="17" cy="16.5" r="10.5" fill="#FFFFFF"/>
        <text x="17" y="20.5" text-anchor="middle" fill="#DC2626" font-family="sans-serif" font-size="12" font-weight="800">${index}</text>
      </svg>
    `,
  });
}

export function RoutePreviewCanvas({
  pickup,
  stops,
  dropoff,
  routeCoords,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [pickup.lat, pickup.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      maxZoom: 22,
      maxNativeZoom: 20,
      subdomains: ["mt0", "mt1", "mt2", "mt3"],
    }).addTo(map);

    const allPoints: Array<[number, number]> = [
      [pickup.lat, pickup.lng],
      ...stops.map((s) => [s.lat, s.lng] as [number, number]),
      [dropoff.lat, dropoff.lng],
    ];

    if (routeCoords.length >= 2) {
      L.polyline(routeCoords, {
        color: "#EA580C",
        weight: 5,
        opacity: 0.9,
      }).addTo(map);
    } else {
      L.polyline(allPoints, {
        color: "#EA580C",
        weight: 4,
        dashArray: "8 8",
      }).addTo(map);
    }

    L.marker([pickup.lat, pickup.lng], { icon: makeCarPinIcon("#F97316") })
      .bindPopup(`<strong>Recogida:</strong> ${pickup.label || ""}`)
      .addTo(map);

    stops.forEach((s, i) => {
      L.marker([s.lat, s.lng], { icon: makeStopPinIcon(i + 1) })
        .bindPopup(`<strong>Parada ${i + 1}:</strong> ${s.label || ""}`)
        .addTo(map);
    });

    L.marker([dropoff.lat, dropoff.lng], { icon: makeCarPinIcon("#DC2626") })
      .bindPopup(`<strong>Destino:</strong> ${dropoff.label || ""}`)
      .addTo(map);

    const bounds = L.latLngBounds(
      routeCoords.length >= 2 ? routeCoords : allPoints
    );

    const timer = setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [44, 44] });
    }, 220);

    return () => {
      clearTimeout(timer);
      map.remove();
    };
  }, [pickup, stops, dropoff, routeCoords]);

  return (
    <div
      ref={containerRef}
      className="relative isolate z-0 h-[230px] w-full overflow-hidden rounded-2xl border border-slate-200 sm:h-[270px]"
    />
  );
}
