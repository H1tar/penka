import type { ItemKind } from "@/domain/catalog";

/** Plakát před načtením 3D (a náhradní obrázek, když 3D není k dispozici). Čisté SVG, žádné stahování. */
export function Poster({ kind, className }: { kind: ItemKind; className?: string }) {
  const c1 = "var(--poster-a, #c6b49c)";
  const c2 = "var(--poster-b, #b19f87)";
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Náhled nábytku">
      <ellipse cx="160" cy="170" rx="110" ry="10" fill="currentColor" opacity="0.12" />
      {kind === "sofa" && (
        <g>
          <rect x="62" y="70" width="196" height="50" rx="16" fill={c2} />
          <rect x="44" y="92" width="34" height="70" rx="14" fill={c2} />
          <rect x="242" y="92" width="34" height="70" rx="14" fill={c2} />
          <rect x="70" y="112" width="180" height="48" rx="16" fill={c1} />
        </g>
      )}
      {kind === "armchair" && (
        <g>
          <rect x="112" y="58" width="96" height="60" rx="16" fill={c2} />
          <rect x="96" y="96" width="28" height="66" rx="12" fill={c2} />
          <rect x="196" y="96" width="28" height="66" rx="12" fill={c2} />
          <rect x="118" y="112" width="84" height="48" rx="14" fill={c1} />
        </g>
      )}
      {kind === "mattress" && (
        <g>
          <rect x="60" y="118" width="200" height="40" rx="14" fill="#efebe4" stroke="#cfd8e0" strokeWidth="2" />
          <path d="M80 138h160" stroke="#cfd8e0" strokeWidth="2" strokeDasharray="4 10" />
        </g>
      )}
      {kind === "chair" && (
        <g>
          <rect x="138" y="54" width="44" height="56" rx="8" fill="#9aa6b2" />
          <rect x="128" y="110" width="64" height="14" rx="6" fill="#9aa6b2" />
          <path d="M136 124v40M184 124v40" stroke="#9b7350" strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {kind === "other" && (
        <g>
          <rect x="120" y="96" width="80" height="66" rx="20" fill={c1} />
          <text x="160" y="140" textAnchor="middle" fontSize="28" fontWeight="600" fill="#ffffff" opacity="0.9">?</text>
        </g>
      )}
    </svg>
  );
}
