import { NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

interface PhotonFeature {
  properties?: {
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      lat: searchParams.get("lat"),
      lng: searchParams.get("lng"),
    });

    if (!parsed.success) {
      return NextResponse.json({ address: null }, { status: 400 });
    }

    const { lat, lng } = parsed.data;
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`,
      { headers: { Accept: "application/json" }, cache: "no-store" }
    );

    if (!res.ok) {
      return NextResponse.json({ address: null });
    }

    const data = (await res.json()) as { features?: PhotonFeature[] };
    const p = data.features?.[0]?.properties;
    if (!p) {
      return NextResponse.json({ address: null });
    }

    const streetPart = [p.housenumber, p.street]
      .filter(Boolean)
      .join(" ")
      .trim();
    const primary =
      p.name && p.name !== streetPart ? p.name : streetPart || p.city || "";
    const secondary =
      streetPart && p.name && p.name !== streetPart ? streetPart : "";

    const parts = [primary, secondary, p.city, p.state, p.country].filter(
      (part): part is string => Boolean(part && part.trim().length > 0)
    );

    const address = parts
      .filter((item, idx) => parts.indexOf(item) === idx)
      .join(", ");

    return NextResponse.json({ address: address || null });
  } catch {
    return NextResponse.json({ address: null });
  }
}
