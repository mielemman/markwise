import { cn } from "../../lib/cn";

/**
 * Label + control wrapper. Wraps its control in a <label> so clicking the
 * text focuses the field without needing ids.
 */
export default function FormField({
  label,
  required = false,
  hint,
  error,
  className,
  children,
}) {
  return (
    <label className={cn("block", className)}>
      {label && (
        <span className="mb-field block type-label text-stone-700">
          {label}
          {required && <span className="text-danger"> *</span>}
        </span>
      )}
      {children}
      {error ? (
        <span className="mt-1 block type-caption text-danger">{error}</span>
      ) : (
        hint && <span className="mt-1 block type-caption text-stone-500">{hint}</span>
      )}
    </label>
  );
}
