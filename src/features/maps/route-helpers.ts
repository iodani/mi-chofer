export interface RoutePoint {
  address?: string;
  lat?: number | null;
  lng?: number | null;
}

function formatPointForGoogleMaps(point: RoutePoint): string | null {
  if (
    typeof point.lat === "number" &&
    typeof point.lng === "number" &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng)
  ) {
    return `${point.lat},${point.lng}`;
  }
  const text = point.address?.trim();
  return text && text.length > 0 ? text : null;
}

export function buildGoogleMapsRouteUrl(params: {
  pickup: RoutePoint;
  stops?: RoutePoint[];
  dropoff: RoutePoint;
}): string | null {
  const pickupStr = formatPointForGoogleMaps(params.pickup);
  const dropoffStr = formatPointForGoogleMaps(params.dropoff);

  if (!dropoffStr) return null;

  const waypoints = [
    ...(pickupStr ? [pickupStr] : []),
    ...(params.stops ?? [])
      .map(formatPointForGoogleMaps)
      .filter((p): p is string => Boolean(p)),
  ];

  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  // Al omitir 'origin', Google Maps usa automáticamente el GPS actual del conductor
  if (waypoints.length > 0) {
    url.searchParams.set("waypoints", waypoints.join("|"));
  }
  url.searchParams.set("destination", dropoffStr);
  url.searchParams.set("travelmode", "driving");

  return url.toString();
}
