import { useSyncExternalStore } from "react";

/** Live boolean for a CSS media query, e.g. useMediaQuery("(min-width: 48rem)"). */
export default function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Tailwind's `md` breakpoint (48rem / 768px). */
export const MD_UP = "(min-width: 48rem)";
