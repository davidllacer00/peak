import { ImageResponse } from "next/og";

export const alt = "PEAK, el consejo de quien ya ha hecho la ruta";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f2f0eb", color: "#212121" }}>
        <div style={{ display: "flex", fontSize: 260, fontWeight: 700, color: "#006241", letterSpacing: 12 }}>PEAK</div>
        <div style={{ display: "flex", fontSize: 44 }}>El consejo de quien ya ha hecho la ruta</div>
        <div style={{ display: "flex", marginTop: 36, width: 900, height: 22, background: "#cba258" }} />
        <div style={{ display: "flex", width: 900, height: 22, background: "#1e3932" }} />
      </div>
    ),
    size,
  );
}
