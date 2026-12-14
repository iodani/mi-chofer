import type { AddressValue } from "@/components/shared/address-autocomplete";

export async function getCurrentLocationAddress(): Promise<AddressValue> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    throw new Error("Tu navegador no soporta geolocalización.");
  }

  const coords = await new Promise<{ lat: number; lng: number }>(
    (resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }),
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            reject(
              new Error(
                "Permiso de ubicación denegado. Actívalo en tu navegador o escribe tu dirección."
              )
            );
          } else if (err.code === err.TIMEOUT) {
            reject(
              new Error(
                "Tiempo de espera agotado obteniendo tu GPS. Inténtalo de nuevo."
              )
            );
          } else {
            reject(new Error("No se pudo obtener tu ubicación actual."));
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10_000,
          maximumAge: 60_000,
        }
      );
    }
  );

  let resolvedAddress = `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`;

  try {
    const res = await fetch(
      `/api/places/reverse?lat=${encodeURIComponent(
        coords.lat
      )}&lng=${encodeURIComponent(coords.lng)}`
    );
    const data = (await res.json()) as { address?: string | null };
    if (data.address) {
      resolvedAddress = data.address;
    }
  } catch {
    // Si falla el reverse geocoding, conservamos las coordenadas exactas
  }

  return {
    address: resolvedAddress,
    lat: coords.lat,
    lng: coords.lng,
  };
}
