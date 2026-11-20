import { useEffect, useId, useRef } from "react";
import SecondaryButton from "./SecondaryButton";
import { cn } from "../../lib/cn";

const openModals = [];

export default function Modal({
  open,
  title,
  children,
  onClose,
  footer,
  showClose = true,
  width = "600px",
}) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Escape closes only the topmost open modal (e.g. a confirm over a modal).
  useEffect(() => {
    if (!open) return;
    openModals.push(titleId);
    const onKeyDown = (e) => {
      if (e.key === "Escape" && openModals.at(-1) === titleId) {
        onCloseRef.current?.();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      openModals.splice(openModals.indexOf(titleId), 1);
    };
  }, [open, titleId]);

  if (!open) return null;

  // Below md the dialog is a full-width bottom sheet (up to ~full screen);
  // from md up it is the centred card. Title and footer stay put while the
  // body scrolls, so actions are always reachable.
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-stone-950/40 md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ "--modal-max-w": width }}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex w-full flex-col",
          "max-h-[calc(100dvh-1.5rem)] md:max-h-[80vh] md:max-w-(--modal-max-w)",
          "rounded-t-card md:rounded-card",
          "bg-white",
          "shadow-xl",
        )}
      >
        <div className="mx-4 flex shrink-0 items-center justify-between gap-3 border-b border-stone-200 pb-3 pt-4 md:mx-6 md:mb-5 md:pt-6">
          <h2 id={titleId} className="type-section-title min-w-0 text-stone-900">
            {title}
          </h2>

          {showClose && <SecondaryButton onClick={onClose}>Close</SecondaryButton>}
        </div>

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-stack overflow-y-auto overscroll-contain px-4 pt-4 md:px-6 md:pt-0",
            footer ? "pb-2 md:pb-0" : "pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-6",
          )}
        >
          {children}
        </div>

        {footer && (
          <div className="flex shrink-0 justify-end gap-3 border-t border-stone-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 max-md:[&>*]:flex-1 md:mt-6 md:border-t-0 md:px-6 md:pb-6 md:pt-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
