import { useEffect, useRef } from "react";

export default function Tabs({ items, value, onChange, className = "" }) {
  const scrollerRef = useRef(null);

  // On narrow screens the tab row scrolls sideways; keep the active tab
  // in view (e.g. "Semester gradebook" on a phone).
  useEffect(() => {
    const scroller = scrollerRef.current;
    const active = scroller?.querySelector('[aria-current="page"]');
    if (!scroller || !active) return;
    const left = active.offsetLeft - scroller.offsetLeft;
    const right = left + active.offsetWidth;
    if (left < scroller.scrollLeft) {
      scroller.scrollLeft = left - 16;
    } else if (right > scroller.scrollLeft + scroller.clientWidth) {
      scroller.scrollLeft = right - scroller.clientWidth + 16;
    }
  }, [value]);

  return (
    <div
      ref={scrollerRef}
      className={`-mx-page flex gap-5 overflow-x-auto px-page [scrollbar-width:none] md:-mx-2 md:px-0 ${className}`}
    >
      <div className="flex min-w-max gap-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={value === item.id ? "page" : undefined}
            onClick={() => onChange(item.id)}
            className={`relative min-h-10 whitespace-nowrap rounded-control px-2 py-3 text-[13px] font-medium transition-colors duration-120 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
              value === item.id
                ? "text-primary"
                : "text-stone-600 hover:text-stone-800"
            }`}
          >
            {item.label}

            {item.count !== undefined && (
              <span className="ml-1.5 type-num text-[11px] text-stone-600">
                {item.count}
              </span>
            )}

            {value === item.id && (
              <span className="absolute inset-x-1 bottom-0 h-0.5 bg-primary" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
