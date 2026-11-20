import Card from "../../../components/common/Card";

export default function BatchSummary({ batchSession, overview }) {
  if (batchSession.total <= 1) {
    return null;
  }

  return (
    <Card className="p-4 md:p-5">
      <h3 className="type-card-title mb-1 text-stone-900">
        Batch Scan Complete
      </h3>

      <p className="mb-5 text-xs text-stone-500">
        Successfully processed{" "}
        <strong className="font-medium text-stone-700">
          {batchSession.total}
        </strong>{" "}
        paper(s).
        {overview?.progress?.needs_review > 0 ? (
          <>
            {" "}
            <strong className="font-medium text-stone-700">
              {overview.progress.needs_review}
            </strong>{" "}
            paper(s) require manual review.
          </>
        ) : (
          <> All papers were graded successfully.</>
        )}
      </p>

      {overview && (
        <div className="grid grid-cols-[1fr_auto] gap-y-3 border-t border-stone-100 pt-4 text-xs">
          <span className="text-stone-500">Students</span>
          <span className="font-medium text-stone-900">
            {overview.progress.total_students}
          </span>

          <span className="text-stone-500">Successfully Graded</span>
          <span className="font-medium text-success">
            {overview.progress.scanned_students}
          </span>

          <span className="text-stone-500">Needs Review</span>
          <span className="font-medium text-warning">
            {overview.progress.needs_review}
          </span>

          <span className="text-stone-500">Missing</span>
          <span className="font-medium text-danger">
            {overview.progress.missing_students}
          </span>

          <span className="text-stone-500">Completion</span>
          <span className="font-medium text-stone-900">
            {overview.progress.completion_percentage}%
          </span>
        </div>
      )}

      <div
        className={`mt-5 rounded-control bg-stone-50 px-3 py-2 text-xs font-semibold ${
          batchSession.failed === 0 ? "text-success-emphasis" : "text-warning-emphasis"
        }`}
      >
        {batchSession.failed === 0
          ? "✓ Batch completed successfully."
          : `⚠ ${batchSession.failed} paper(s) need attention.`}
      </div>
    </Card>
  );
}
