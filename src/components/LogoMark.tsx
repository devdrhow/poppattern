/**
 * Traced from docs/brand/logo-reference.jpg (concept 4, Structured & Minimal).
 * Coordinates are pixels in that image, shifted so the mark starts near 0,0.
 * Radii are the colored cores of each dot. This is a recreation, not the original file.
 */
export const LOGO_DOTS: { x: number; y: number; r: number; fill: string }[] = [
  { x: 36, y: 30, r: 15, fill: "#2A61F2" },
  { x: 60, y: 19, r: 13, fill: "#265FE2" },
  { x: 95, y: 26, r: 15, fill: "#7140CF" },
  { x: 130, y: 26, r: 12, fill: "#A248AC" },
  { x: 23, y: 67, r: 13, fill: "#306CE8" },
  { x: 60, y: 57, r: 14, fill: "#295CD9" },
  { x: 99, y: 54, r: 9, fill: "#773DB8" },
  { x: 142, y: 56, r: 13, fill: "#DB5049" },
  { x: 170, y: 56, r: 14, fill: "#ED654B" },
  { x: 23, y: 96, r: 16, fill: "#3B7AE4" },
  { x: 60, y: 98, r: 15, fill: "#5D3EC8" },
  { x: 102, y: 107, r: 9, fill: "#DD5442" },
  { x: 138, y: 106, r: 14, fill: "#E36F4A" },
  { x: 183, y: 92, r: 13, fill: "#EC7A55" },
  { x: 23, y: 140, r: 13, fill: "#5456D1" },
  { x: 60, y: 140, r: 12, fill: "#E4723C" },
  { x: 98, y: 151, r: 14, fill: "#E75D39" },
  { x: 130, y: 144, r: 13, fill: "#DD7649" },
  { x: 35, y: 188, r: 14, fill: "#FA9835" },
  { x: 66, y: 174, r: 13, fill: "#ED8B32" },
  { x: 32, y: 226, r: 15, fill: "#EF9131" },
  { x: 60, y: 216, r: 16, fill: "#E88832" },
];

export function LogoMark({ size = 72 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size * (248 / 202)} viewBox="0 0 202 248" aria-hidden="true" focusable="false">
      {LOGO_DOTS.map((dot) => (
        <circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r={dot.r} fill={dot.fill} />
      ))}
    </svg>
  );
}

export function HeroBubbles() {
  return (
    <div className="bubbles" aria-hidden="true">
      <span style={{ width: 88, height: 88, background: "#3B82F6", right: -18, top: 6 }} />
      <span style={{ width: 54, height: 54, background: "#F59E0B", right: 58, top: 28 }} />
      <span style={{ width: 40, height: 40, background: "#F43F5E", right: 22, top: 86 }} />
      <span style={{ width: 32, height: 32, background: "#8B5CF6", right: 96, top: 8 }} />
    </div>
  );
}
