import StatusDot from "../../../components/common/StatusDot";

export default function BatchSummary({ batchSession, overview }) {
  if (batchSession.total <= 1) {
    return null;
  }

  return (
    <div>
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
        <dl className="grid grid-cols-[1fr_auto] border-y border-stone-200 text-xs [&>*]:py-2 [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-stone-200">
          <dt className="text-stone-500">Students</dt>
          <dd className="type-num font-medium text-stone-900">
            {overview.progress.total_students}
          </dd>

          <dt><StatusDot tone="success">Successfully Graded</StatusDot></dt>
          <dd className="type-num font-medium text-stone-900">
            {overview.progress.scanned_students}
          </dd>

          <dt><StatusDot tone="warning">Needs Review</StatusDot></dt>
          <dd className="type-num font-medium text-stone-900">
            {overview.progress.needs_review}
          </dd>

          <dt><StatusDot tone="danger">Missing</StatusDot></dt>
          <dd className="type-num font-medium text-stone-900">
            {overview.progress.missing_students}
          </dd>

          <dt className="text-stone-500">Completion</dt>
          <dd className="type-num font-medium text-stone-900">
            {overview.progress.completion_percentage}%
          </dd>
        </dl>
      )}

      <p className="mt-4">
        <StatusDot tone={batchSession.failed === 0 ? "success" : "warning"}>
          {batchSession.failed === 0
            ? "Batch completed successfully."
            : `${batchSession.failed} paper(s) need attention.`}
        </StatusDot>
      </p>
    </div>
  );
}
