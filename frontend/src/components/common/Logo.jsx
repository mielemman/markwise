import { cn } from "../../lib/cn";

/**
 * Markwise mark: an answer-sheet bubble whose check mark breaks out of the
 * ring. Same drawing as public/markwise.svg, colored from tokens. The
 * second (ink) stroke under the check cuts the ring where they cross.
 *
 * `onDark` is for dark surfaces (sidebar, drawer, login panel): a white
 * tile with the ring and check in the sidebar navy, and a white wordmark.
 */
export default function Logo({
  size = 32,
  showWordmark = true,
  onDark = false,
  className,
}) {
  // Tile fill and the color the check "cuts" the ring with.
  const tile = onDark ? "fill-white" : "fill-primary";
  const ink = onDark ? "stroke-sidebar" : "stroke-white";
  const cut = onDark ? "stroke-white" : "stroke-primary";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        className="shrink-0"
        role={showWordmark ? undefined : "img"}
        aria-label={showWordmark ? undefined : "Markwise"}
        aria-hidden={showWordmark ? "true" : undefined}
        focusable="false"
      >
        <rect width="64" height="64" rx="14" className={tile} />
        <circle
          cx="30"
          cy="34"
          r="16"
          fill="none"
          strokeWidth="5"
          className={ink}
        />
        <path
          d="M21.5 34.5 L28.5 41.5 L46 20.5"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cut}
        />
        <path
          d="M21.5 34.5 L28.5 41.5 L46 20.5"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={ink}
        />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            "whitespace-nowrap leading-none tracking-[-0.02em]",
            onDark ? "text-white" : "text-stone-900",
          )}
          style={{ fontSize: Math.round(size * 0.56) }}
        >
          <span className="font-bold">Mark</span>
          <span className="font-normal">wise</span>
        </span>
      )}
    </span>
  );
}
