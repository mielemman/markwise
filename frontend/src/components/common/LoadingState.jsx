import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn";
import Logo from "./Logo";

/**
 * Spinner + label while a screen's data loads. `fullScreen` is the app
 * boot screen: the logo centered on the page above the spinner.
 */
export default function LoadingState({
  label = "Loading...",
  fullScreen = false,
  className,
}) {
  const spinner = (
    <span className="flex items-center gap-2 type-caption text-stone-500">
      <Loader2 size={16} className="animate-spin text-stone-400" aria-hidden="true" />
      {label}
    </span>
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        fullScreen
          ? "flex h-screen w-full flex-col items-center justify-center gap-5 bg-stone-50"
          : "flex items-center justify-center py-14",
        className,
      )}
    >
      {fullScreen && <Logo size={36} />}
      {spinner}
    </div>
  );
}
