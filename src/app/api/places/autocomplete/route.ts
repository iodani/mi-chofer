import { NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  q: z.string().trim().min(3).max(120),
});

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

function formatPhotonLabel(
  p: NonNullable<PhotonFeature["properties"]>
): string {
  const streetPart = [p.housenumber, p.street].filter(Boolean).join(" ").trim();
  const primary =
    p.name && p.name !== streetPart ? p.name : streetPart || p.city || "";
  const secondary =
    streetPart && p.name && p.name !== streetPart ? streetPart : "";

  const parts = [primary, secondary, p.city, p.state, p.country].filter(
    (part): part is string => Boolean(part && part.trim().length > 0)
  );

  // Eliminar duplicados consecutivos manteniendo el orden
  return parts.filter((item, idx) => parts.indexOf(item) === idx).join(", ");
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      q: searchParams.get("q") ?? "",
    });

    if (!parsed.success) {
      return NextResponse.json({ suggestions: [] });
    }

    const url = new URL("https://photon.komoot.io/api/");
    url.searchParams.set("q", parsed.data.q);
    url.searchParams.set("limit", "6");
    // Sesgo geográfico inicial (Miami/Florida; Photon igual busca globalmente)
    url.searchParams.set("lat", "25.7617");
    url.searchParams.set("lon", "-80.1918");

    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json({ suggestions: [] });
    }

    const data = (await res.json()) as { features?: PhotonFeature[] };
    const seen = new Set<string>();
    const suggestions: Array<{ label: string; lat: number; lng: number }> = [];

    for (const f of data.features ?? []) {
      const coords = f.geometry?.coordinates;
      const props = f.properties;
      if (!coords || coords.length < 2 || !props) continue;

      const label = formatPhotonLabel(props);
      if (!label || seen.has(label)) continue;
      seen.add(label);

      suggestions.push({
        label,
        lng: coords[0],
        lat: coords[1],
      });
    }

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}
