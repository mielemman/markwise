/**
 * A page section: heading (+ optional one-line description and actions)
 * over a divider, then content. Replaces a rounded card per section.
 */
export default function Section({
  title,
  description,
  actions,
  as: Heading = "h2",
  className,
  children,
}) {
  return (
    <section className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-stone-200 pb-2.5">
        <div className="min-w-0">
          <Heading className="type-section-title text-stone-900">{title}</Heading>
          {description && (
            <div className="mt-0.5 type-caption text-stone-600">{description}</div>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {children}
    </section>
  );
}
