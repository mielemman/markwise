// Deterministic class color: each classroom always gets the same one of
// six muted colors (tokens --class-1 … --class-6 in styles/variables.css).
// White text passes AA on every one (4.9:1 or more). Purely visual.

const CLASS_COLOR_COUNT = 6;

function hash(text) {
  // FNV-1a: small, stable across sessions and browsers.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Index 1–6 for a classroom (by id, falling back to its name). */
export function classColorIndex(classroom) {
  const key = String(classroom?.id ?? classroom?.name ?? "");
  return (hash(key) % CLASS_COLOR_COUNT) + 1;
}

/** CSS color value for inline styles, e.g. style={{ background: … }}. */
export default function classColor(classroom) {
  return `var(--class-${classColorIndex(classroom)})`;
}

/** Up to two initials for a colored tile ("BIO 101" -> "B1"). */
export function classInitials(classroom) {
  const words = String(classroom?.name ?? "")
    .split(/[\s—–-]+/)
    .filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}
