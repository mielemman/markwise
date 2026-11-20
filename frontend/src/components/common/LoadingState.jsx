import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn";

/** Centered spinner + label, used while a screen's data is loading. */
export default function LoadingState({ label = "Loading...", className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center justify-center gap-2 py-14 type-caption text-stone-500",
        className,
      )}
    >
      <Loader2 size={16} className="animate-spin text-stone-400" aria-hidden="true" />
      {label}
    </div>
  );
}
