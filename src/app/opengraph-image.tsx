import { ImageResponse } from "next/og";

export const alt = "Mi Chofer · Tu conductor privado, puntual y asegurado";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        background:
          "radial-gradient(circle at 85% 20%, rgba(249, 115, 22, 0.25) 0%, transparent 45%), linear-gradient(135deg, #090D16 0%, #1E293B 100%)",
        padding: "64px 76px",
        color: "#FFFFFF",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          maxWidth: 670,
          gap: 22,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "rgba(249, 115, 22, 0.16)",
            border: "1px solid rgba(249, 115, 22, 0.45)",
            color: "#FDBA74",
            padding: "10px 20px",
            borderRadius: 999,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.04em",
          }}
        >
          SERVICIO PRIVADO · RESERVA CONFIRMADA
        </div>

        <div
          style={{
            fontSize: 74,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            display: "flex",
          }}
        >
          Mi Chofer
        </div>

        <div
          style={{
            fontSize: 28,
            color: "#CBD5E1",
            lineHeight: 1.4,
            display: "flex",
          }}
        >
          Traslados al aeropuerto, citas de negocios y reservas por hora con
          puntualidad garantizada y pase en Google Calendar.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 310,
          height: 310,
          borderRadius: 64,
          background: "#FFFFFF",
          boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
          border: "6px solid #F97316",
        }}
      >
        <svg width="230" height="230" viewBox="-1 0 19 19" fill="#F97316">
          <path d="M16.417 9.583A7.917 7.917 0 1 1 8.5 1.666a7.917 7.917 0 0 1 7.917 7.917zm-3.948-1.455-.758-1.955a.816.816 0 0 0-.726-.498H6.054a.816.816 0 0 0-.727.498L4.57 8.128a1.43 1.43 0 0 0-1.052 1.375v2.046a.318.318 0 0 0 .317.317h.496v1.147a.238.238 0 0 0 .238.237h.892a.238.238 0 0 0 .237-.237v-1.147h5.644v1.147a.238.238 0 0 0 .237.237h.892a.238.238 0 0 0 .238-.237v-1.147h.496a.318.318 0 0 0 .317-.317V9.503a1.43 1.43 0 0 0-1.052-1.375zm-7.445.582a.792.792 0 1 0 .792.792.792.792 0 0 0-.792-.792zm5.96-2.402a.192.192 0 0 1 .137.094l.65 1.676H5.267l.65-1.676a.192.192 0 0 1 .136-.094h4.93zm1.04 2.402a.792.792 0 1 0 .792.792.792.792 0 0 0-.791-.792z" />
        </svg>
      </div>
    </div>,
    { ...size }
  );
}
