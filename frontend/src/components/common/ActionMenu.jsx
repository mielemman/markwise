import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";
import { cn } from "../../lib/cn";

/**
 * Overflow ("⋯") menu for secondary and destructive actions.
 *
 * items: [{ label, onSelect, icon?, variant?: "danger", disabled? }]
 * Each item's onSelect is called as-is; the menu only opens/closes.
 * Clicks never bubble to the parent (cards and rows have their own
 * click handlers). Rendered in a portal with fixed positioning so
 * scrolling/overflow-hidden containers can't clip it.
 *
 * Keyboard: Enter/Space/ArrowDown open and focus the first item,
 * ArrowUp/ArrowDown/Home/End move, Escape or Tab closes and Escape
 * returns focus to the trigger.
 */
export default function ActionMenu({
  items,
  label = "More actions",
  align = "end",
  className,
  triggerClassName,
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const visible = items.filter(Boolean);

  const close = (refocus = false) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const focusItem = (index) => {
    const nodes = menuRef.current?.querySelectorAll(
      '[role="menuitem"]:not([disabled])',
    );
    if (!nodes?.length) return;
    const i = (index + nodes.length) % nodes.length;
    nodes[i].focus();
  };

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const menuH = menuRef.current?.offsetHeight ?? 0;
      const below = r.bottom + 4;
      const top =
        below + menuH > window.innerHeight - 8 && r.top - menuH - 4 > 8
          ? r.top - menuH - 4
          : below;
      setPos(
        align === "end"
          ? { top, right: window.innerWidth - r.right }
          : { top, left: r.left },
      );
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    focusItem(0);
    const onPointerDown = (e) => {
      if (
        !menuRef.current?.contains(e.target) &&
        !triggerRef.current?.contains(e.target)
      ) {
        close();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const onTriggerKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(true);
    }
  };

  const onMenuKeyDown = (e) => {
    e.stopPropagation();
    const nodes = [
      ...(menuRef.current?.querySelectorAll(
        '[role="menuitem"]:not([disabled])',
      ) ?? []),
    ];
    const current = nodes.indexOf(document.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusItem(current + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusItem(current - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusItem(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusItem(nodes.length - 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") {
      close();
    }
  };

  return (
    <div className={cn("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          "grid h-8 w-8 place-items-center rounded-control text-stone-600 transition-colors duration-120 max-md:h-10 max-md:w-10",
          "hover:bg-stone-100 hover:text-stone-700",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          open && "bg-stone-100 text-stone-700",
          triggerClassName,
        )}
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKeyDown}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: pos?.top ?? -9999,
              left: pos?.left,
              right: pos?.right,
            }}
            className="z-[9000] min-w-44 rounded-control border border-stone-200 bg-white py-1 shadow-lg"
          >
            {visible.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  close(true);
                  item.onSelect?.(e);
                }}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium transition-colors max-md:min-h-11 max-md:text-sm",
                  "focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
                  item.variant === "danger"
                    ? "text-danger-emphasis hover:bg-danger-subtle focus:bg-danger-subtle"
                    : "text-stone-700 hover:bg-stone-50 focus:bg-stone-50",
                )}
              >
                {item.icon && (
                  <item.icon size={14} aria-hidden="true" className="shrink-0" />
                )}
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
