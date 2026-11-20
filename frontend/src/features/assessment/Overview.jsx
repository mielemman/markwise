import { useEffect, useState } from "react";
import { scannerApi } from "../../api/services/scannerApi";
import { useNavigate } from "react-router-dom";
import { Camera, Eye } from "lucide-react";
import SecondaryButton from "../../components/common/SecondaryButton";
import PrimaryButton from "../../components/common/PrimaryButton";
import LoadingState from "../../components/common/LoadingState";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import StatCard, { StatStrip } from "../../components/common/StatCard";

export default function Overview({ templateId }) {
  const [overview, setOverview] = useState(null);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const navigate = useNavigate();

  async function fetchOverview() {
    try {
      const data = await scannerApi.getOverview(templateId);
      setOverview(data);
    } catch (err) {}
  }

  useEffect(() => {
    if (!templateId) return;
    setOverview(null);
    fetchOverview();
  }, [templateId]);

  if (!overview) {
    return <LoadingState label="Loading assessment overview..." />;
  }

  const { assessment, progress, performance } = overview;
  const hasScannedPapers = progress.scanned_students > 0;
  const itemCount = assessment.answer_key?.length || assessment.num_items || 0;
  const outOf = itemCount ? `out of ${itemCount} items` : "raw score";

  // Raw scores straight from the backend payload; shown as "—" until a
  // paper has been graded so zeros don't read as real results.
  const show = (value) => (hasScannedPapers ? (value ?? 0) : "—");

  return (
    <>
      <StatStrip className="lg:grid-cols-5">
        <StatCard
          title="Average"
          value={show(performance.average_raw)}
          subtitle={
            hasScannedPapers
              ? `${outOf} · ${performance.average_percentage ?? 0}%`
              : "No graded papers yet"
          }
        />
        <StatCard
          title="Highest"
          value={show(performance.highest_raw)}
          subtitle={hasScannedPapers ? outOf : "No graded papers yet"}
        />
        <StatCard
          title="Lowest"
          value={show(performance.lowest_raw)}
          subtitle={hasScannedPapers ? outOf : "No graded papers yet"}
        />
        <StatCard
          title="Graded"
          value={`${progress.scanned_students} / ${progress.total_students}`}
          subtitle={`students · ${progress.completion_percentage ?? 0}% complete`}
        />
        <StatCard
          title="Need review"
          value={progress.needs_review}
          subtitle={
            progress.needs_review === 1
              ? "paper flagged by the scanner"
              : "papers flagged by the scanner"
          }
        />
      </StatStrip>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-stone-200 py-3">
        <div className="min-w-0">
          <h2 className="type-card-title text-stone-900">Answer key</h2>
          <p className="type-caption text-stone-500">
                {assessment.answer_key?.length > 0
                  ? [
                      `${assessment.answer_key.length} items`,
                      assessment.num_choices > 0 &&
                        `${assessment.num_choices} choices each`,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "No answer key saved yet"}
          </p>
        </div>
        <SecondaryButton
          size="sm"
          onClick={() => setShowAnswerKey(true)}
          disabled={!assessment.answer_key?.length}
        >
          <Eye size={14} aria-hidden="true" /> Preview key
        </SecondaryButton>
      </div>

      {!hasScannedPapers && (
        <EmptyState
          title="No graded papers yet"
          description="Upload photos of completed answer sheets to see scores here."
          action={
            <PrimaryButton onClick={() => navigate("scanner")}>
              <Camera size={14} aria-hidden="true" /> Grade papers
            </PrimaryButton>
          }
        />
      )}

      <Modal
        open={showAnswerKey}
        title="Answer Key"
        onClose={() => setShowAnswerKey(false)}
        width="500px"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th className="border-b border-stone-200 py-2.5 pr-4 text-xs font-medium text-stone-500">
                  Item
                </th>
                <th className="border-b border-stone-200 py-2.5 text-xs font-medium text-stone-500">
                  Answer
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {assessment.answer_key.map((answer, index) => (
                <tr key={index}>
                  <td className="py-2 pr-4 type-num text-xs text-stone-600">
                    {index + 1}
                  </td>
                  <td className="py-2 text-sm font-semibold text-stone-900">
                    {answer}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
