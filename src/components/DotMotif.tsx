/** Small dot motifs from the poppattern mark: dividers, a share waffle, and a waiting state. */

export function DotDivider() {
  const colors = ["var(--coral)", "var(--yellow-deep)", "var(--sky)", "var(--lavender)", "var(--coral)"];
  return (
    <div className="dot-divider" aria-hidden="true">
      {colors.map((color, index) => (
        <span key={index} style={{ background: color, width: index % 2 ? 7 : 9, height: index % 2 ? 7 : 9 }} />
      ))}
    </div>
  );
}

export function ShareWaffle({ share, label }: { share: number | null; label: string }) {
  const filled = share === null ? 0 : Math.max(0, Math.min(100, Math.round(share * 100)));
  return (
    <div className="waffle" role="img" aria-label={share === null ? `${label} is not available` : `${label}: ${filled} of 100 dots`}>
      {Array.from({ length: 100 }, (_, index) => (
        <span key={index} className={index < filled ? "on" : "off"} />
      ))}
    </div>
  );
}

export function DotLoader({ label }: { label: string }) {
  return (
    <p className="dot-loader">
      <span className="pulse" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {label}
    </p>
  );
}
