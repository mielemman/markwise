import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// rounded-control / rounded-card are app radius tokens (index.css), so a
// caller's rounded-* override replaces them instead of stacking.
const twMerge = extendTailwindMerge({
  extend: { theme: { radius: ["control", "card"] } },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
