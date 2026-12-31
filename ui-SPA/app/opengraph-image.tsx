import { ImageResponse } from "next/og";

export const alt = "jesuschrist — Scripture in your terminal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "80px", background: "#09090b", color: "#ebe9e4", fontFamily: "sans-serif" }}><div style={{ display: "flex", alignItems: "center", gap: 18, color: "#e8a16a", fontSize: 30 }}>▣ jesuschrist</div><div style={{ marginTop: 36, fontSize: 76, fontWeight: 700, letterSpacing: -4 }}>Scripture in your terminal.</div><div style={{ marginTop: 30, color: "#98989e", fontSize: 28 }}>A fast, keyboard-first Bible CLI for Node.js developers.</div><div style={{ marginTop: 54, color: "#e8a16a", fontSize: 24 }}>npm install -g jesuschrist</div></div>, size);
}
