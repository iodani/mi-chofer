"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Props {
  lat: number;
  lng: number;
  onSelectCoords: (lat: number, lng: number) => void;
}

const BRAND_CAR_PIN_ICON = L.divIcon({
  className: "",
  iconSize: [40, 48],
  iconAnchor: [20, 48],
  html: `
    <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 0C8.954 0 0 8.954 0 20C0 33.8 20 48 20 48C20 48 40 33.8 40 20C40 8.954 31.046 0 20 0Z" fill="#F97316"/>
      <circle cx="20" cy="19" r="13.5" fill="#FFFFFF"/>
      <g transform="translate(9.5, 9) scale(1.22)">
        <path fill="#F97316" d="M12.469 8.128l-.758-1.955a.816.816 0 0 0-.726-.498H6.054a.816.816 0 0 0-.727.498L4.57 8.128a1.43 1.43 0 0 0-1.052 1.375v2.046c0 .175.142.317.317.317h.496v1.147c0 .131.106.237.238.237h.892a.238.238 0 0 0 .237-.237v-1.147h5.644v1.147c0 .131.106.237.237.237h.892a.238.238 0 0 0 .238-.237v-1.147h.496a.318.318 0 0 0 .317-.317V9.503a1.43 1.43 0 0 0-1.052-1.375zm-7.445.582a.792.792 0 1 0 .792.792.792.792 0 0 0-.792-.792zm5.96-2.402a.192.192 0 0 1 .137.094l.65 1.676H5.267l.65-1.676a.192.192 0 0 1 .136-.094h4.93zm1.04 2.402a.792.792 0 1 0 .792.792.792.792 0 0 0-.791-.792z"/>
      </g>
    </svg>
  `,
});

export function LeafletMapCanvas({ lat, lng, onSelectCoords }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const callbackRef = useRef(onSelectCoords);

  useEffect(() => {
    callbackRef.current = onSelectCoords;
  }, [onSelectCoords]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      maxZoom: 22,
      maxNativeZoom: 20,
      subdomains: ["mt0", "mt1", "mt2", "mt3"],
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: BRAND_CAR_PIN_ICON,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      callbackRef.current(pos.lat, pos.lng);
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      callbackRef.current(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const current = markerRef.current.getLatLng();
    const moved =
      Math.abs(current.lat - lat) > 0.00005 ||
      Math.abs(current.lng - lng) > 0.00005;

    if (moved) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], 16, { animate: true });
    }
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className="relative isolate z-0 h-[260px] w-full overflow-hidden rounded-2xl border border-slate-200 sm:h-[320px]"
    />
  );
}
