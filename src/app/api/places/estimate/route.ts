import { NextResponse } from "next/server";
import { z } from "zod";

const estimateSchema = z.object({
  points: z
    .array(
      z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
    )
    .min(2)
    .max(7),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = estimateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { distanceMiles: null, durationMinutes: null, routeCoords: [] },
        { status: 400 }
      );
    }

    const coordsPath = parsed.data.points
      .map((p) => `${p.lng},${p.lat}`)
      .join(";");

    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coordsPath}?overview=full&geometries=geojson`,
      { cache: "no-store" }
    );

    if (!res.ok) {
      return NextResponse.json({
        distanceMiles: null,
        durationMinutes: null,
        routeCoords: [],
      });
    }

    const data = (await res.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };

    const route = data.routes?.[0];
    if (!route) {
      return NextResponse.json({
        distanceMiles: null,
        durationMinutes: null,
        routeCoords: [],
      });
    }

    const distanceMiles = Number((route.distance / 1609.344).toFixed(1));
    const durationMinutes = Math.max(1, Math.round(route.duration / 60));

    // OSRM GeoJSON viene como [lng, lat] -> Leaflet usa [lat, lng]
    const routeCoords: Array<[number, number]> = (
      route.geometry?.coordinates ?? []
    ).map(([lng, lat]) => [lat, lng]);

    return NextResponse.json({ distanceMiles, durationMinutes, routeCoords });
  } catch {
    return NextResponse.json({
      distanceMiles: null,
      durationMinutes: null,
      routeCoords: [],
    });
  }
}
