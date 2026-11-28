import { ImageResponse } from "next/og";

// Lucide "check-check" (ISC licence), the placeholder DoneDone mark (D33).
const CHECK_CHECK_PATHS = ["M18 6 7 17l-5-5", "m22 10-7.5 7.5L13 16"];

/** Renders the app mark: white double check on the warm near-black primary. */
export function renderIconMark(size: number, { maskable = false } = {}) {
  // Maskable icons keep the artwork inside the central 80% safe zone.
  const glyph = Math.round(size * (maskable ? 0.46 : 0.56));
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#1c1b1a",
      }}
    >
      <svg
        width={glyph}
        height={glyph}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#ffffff"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {CHECK_CHECK_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </div>,
    { width: size, height: size },
  );
}
