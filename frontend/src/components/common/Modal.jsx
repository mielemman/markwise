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

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ maxWidth: width }}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full",
          "max-h-[80vh]",
          "overflow-y-auto",
          "rounded-lg",
          "bg-white",
          "p-6",
          "shadow-xl",
        )}
      >
        <div className="mb-5 flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 id={titleId} className="text-base font-semibold text-gray-900">
            {title}
          </h2>

          {showClose && <SecondaryButton onClick={onClose}>Close</SecondaryButton>}
        </div>

        <div className="flex flex-col gap-4">{children}</div>

        {footer && (
          <div className="mt-6 flex justify-end gap-3">{footer}</div>
        )}
      </div>
    </div>
  );
}
