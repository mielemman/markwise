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
import Panel from "../../components/common/Panel";

export default function Overview({ templateId }) {
  const [overview, setOverview] = useState(null);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const navigate = useNavigate();

  async function fetchOverview() {
    try {
      const data = await scannerApi.getOverview(templateId);
      setOverview(data);
    } catch {
      // Error toast handled globally by the Axios interceptor.
    }
  }

  useEffect(() => {
    if (!templateId) return;
    setOverview(null);
    fetchOverview();
  }, [templateId]);

  if (!overview) {
    return <LoadingState label="Loading assessment…" />;
  }

  const { assessment, progress, performance } = overview;
  const hasScannedPapers = progress.scanned_students > 0;
  const answerKey = assessment.answer_key ?? [];
  const hasKey = answerKey.length > 0;
  const itemCount = answerKey.length || assessment.num_items || 0;
  const outOf = itemCount ? `out of ${itemCount} items` : "raw score";

  // Raw scores straight from the backend payload; shown as "—" until a
  // paper has been graded so zeros don't read as real results.
  const show = (value) => (hasScannedPapers ? (value ?? 0) : "—");

  return (
    <div className="space-y-section">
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
          title="Needs review"
          value={progress.needs_review}
          subtitle={
            progress.needs_review === 1
              ? "paper flagged by the scanner"
              : "papers flagged by the scanner"
          }
        />
      </StatStrip>

      <Panel
        title="Answer key"
        description={
          hasKey
            ? [
                `${answerKey.length} items`,
                assessment.num_choices > 0 &&
                  `${assessment.num_choices} choices each`,
              ]
                .filter(Boolean)
                .join(" · ")
            : "No answer key saved yet"
        }
        actions={
          <>
            <SecondaryButton
              onClick={() => setShowAnswerKey(true)}
              disabled={!hasKey}
            >
              <Eye size={14} aria-hidden="true" /> Preview key
            </SecondaryButton>
            <PrimaryButton onClick={() => navigate("scanner")}>
              <Camera size={14} aria-hidden="true" /> Grade papers
            </PrimaryButton>
          </>
        }
      >
        {hasKey ? (
          // Same answer_key the Preview key modal shows, as "1 A" cells.
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-1.5">
            {answerKey.map((answer, index) => (
              <li
                key={index}
                className="flex items-baseline gap-2 rounded-control border border-stone-200 bg-stone-50 px-2.5 py-1.5"
              >
                <span className="w-5 text-right type-num text-xs text-stone-600">
                  {index + 1}
                </span>
                <span className="text-sm font-semibold text-stone-900">
                  {answer}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            title="No answer key yet"
            description="Set the key with Edit layout on the Assessments tab. Papers can't be graded without it."
          />
        )}
      </Panel>

      <Modal
        open={showAnswerKey}
        title="Answer key"
        onClose={() => setShowAnswerKey(false)}
        width="500px"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th className="border-b border-stone-200 py-2.5 pr-4 text-xs font-medium text-stone-600">
                  Item
                </th>
                <th className="border-b border-stone-200 py-2.5 text-xs font-medium text-stone-600">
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
    </div>
  );
}
