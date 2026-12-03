import { useEffect, useState } from "react";
import { scannerApi } from "../../api/services/scannerApi";
import { downloadCSV } from "../../utils/csvExport";

import Panel from "../../components/common/Panel";
import {
  cardItemClass,
  cardListClass,
  tableClass,
  tbodyClass,
  tdClass,
  thClass,
  trClass,
} from "../../components/common/table";
import EmptyState from "../../components/common/EmptyState";
import Select from "../../components/common/Select";
import StatusDot from "../../components/common/StatusDot";
import { Camera, Download } from "lucide-react";
import SecondaryButton from "../../components/common/SecondaryButton";
import StatCard, { StatStrip } from "../../components/common/StatCard";
import PrimaryButton from "../../components/common/PrimaryButton";
import LoadingState from "../../components/common/LoadingState";
import { useNavigate } from "react-router-dom";

export default function ItemAnalysis({ templateId }) {
  const [analysis, setAnalysis] = useState(null);
  const [sortBy, setSortBy] = useState("item");
  const navigate = useNavigate();

  async function fetchAnalysis() {
    try {
      const data = await scannerApi.getItemAnalysis(templateId);
      setAnalysis(data);
    } catch {
      // Error toast handled globally by the Axios interceptor.
    }
  }

  useEffect(() => {
    if (!templateId) return;
    fetchAnalysis();
  }, [templateId]);

  // --- EXPORT FUNCTION ---
  const handleExport = () => {
    if (!analysis) return;
    const headers = [
      "Item Number",
      "Correct Answer",
      "Number Correct",
      "Number Wrong",
      "Success Rate (%)",
      "Difficulty",
    ];

    const rows = sortedItems.map((item) => {
      const isHard = item.correct_percentage < 50;
      const isEasy = item.correct_percentage >= 90;
      let difficulty = "Moderate";
      if (isHard) difficulty = "Difficult";
      if (isEasy) difficulty = "Easy";

      return [
        item.item_number,
        item.correct_answer,
        item.correct_count,
        analysis.summary.valid_scans - item.correct_count,
        `${item.correct_percentage}%`,
        difficulty,
      ];
    });

    downloadCSV("item_analysis", headers, rows);
  };

  if (!analysis) {
    return <LoadingState label="Loading item analysis…" />;
  }

  if (analysis.summary.valid_scans === 0) {
    return (
      <EmptyState
        title="No item analysis yet"
        description="Grade at least one paper to see how each question performed."
        action={
          <PrimaryButton onClick={() => navigate("../scanner")}>
            <Camera size={14} aria-hidden="true" /> Grade papers
          </PrimaryButton>
        }
      />
    );
  }

  const sortedItems = [...analysis.items];

  switch (sortBy) {
    case "highest":
      sortedItems.sort((a, b) => b.correct_percentage - a.correct_percentage);
      break;
    case "lowest":
      sortedItems.sort((a, b) => a.correct_percentage - b.correct_percentage);
      break;
    default:
      sortedItems.sort((a, b) => a.item_number - b.item_number);
  }

  // Calculate summary stats
  const highMasteryCount = sortedItems.filter(
    (i) => i.correct_percentage >= 90,
  ).length;
  const needsReviewCount = sortedItems.filter(
    (i) => i.correct_percentage < 50,
  ).length;

  // Mathematically correct total success rate
  const totalCorrectAnswers = sortedItems.reduce(
    (acc, curr) => acc + curr.correct_count,
    0,
  );
  const totalPossibleAnswers =
    sortedItems.length * analysis.summary.valid_scans;
  const avgSuccess =
    Math.round((totalCorrectAnswers / totalPossibleAnswers) * 100) || 0;

  return (
    <div className="space-y-section">
      <StatStrip className="lg:grid-cols-4">
        <StatCard
          title="Items"
          value={sortedItems.length}
          subtitle="in this assessment"
        />
        <StatCard
          title="Easy"
          value={highMasteryCount}
          subtitle="90% or more correct"
        />
        <StatCard
          title="Difficult"
          value={needsReviewCount}
          subtitle="under 50% correct"
        />
        <StatCard
          title="Average correct"
          value={`${avgSuccess}%`}
          subtitle="across all items"
        />
      </StatStrip>

      <Panel
        flush
        title="Results by item"
        description={`Based on ${analysis.summary.valid_scans} graded ${
          analysis.summary.valid_scans === 1 ? "paper" : "papers"
        }.`}
        actions={
          <>
            <Select
              className="w-full sm:w-auto"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort items"
            >
              <option value="item">Sort: Item number</option>
              <option value="lowest">Sort: Lowest correct first</option>
            </Select>
            <SecondaryButton onClick={handleExport}>
              <Download size={14} aria-hidden="true" /> Export results
            </SecondaryButton>
          </>
        }
      >
        <ul className="flex flex-wrap gap-x-5 gap-y-1 border-b border-stone-200 px-4 py-2.5 type-caption text-stone-600 md:px-5">
          {Object.values(DIFFICULTY).map((d) => (
            <li key={d.label} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${d.dot}`}
              />
              {d.label} · {d.range}
            </li>
          ))}
        </ul>

        {/* Below md: one row card per item instead of the table. */}
        <ul className={cardListClass}>
          {sortedItems.map((item) => {
            const level = levelFor(item.correct_percentage);
            const pct = Math.max(0, Math.min(100, item.correct_percentage));
            return (
              <li key={item.item_number} className={cardItemClass}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="type-num text-sm font-semibold text-stone-800">
                      Item {item.item_number}
                    </span>
                    <AnswerLetter value={item.correct_answer} />
                  </div>
                  <StatusDot tone={level.badge}>{level.label}</StatusDot>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <RateBar pct={pct} bar={level.bar} />
                  <span
                    className={`w-11 text-right text-sm font-semibold tabular-nums ${level.text}`}
                  >
                    {item.correct_percentage}%
                  </span>
                </div>
                <p className="mt-1 type-caption tabular-nums text-stone-600">
                  {item.correct_count} correct ·{" "}
                  {analysis.summary.valid_scans - item.correct_count} wrong
                </p>
              </li>
            );
          })}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className={`${tableClass} min-w-[680px]`}>
            <colgroup>
              <col className="w-20" />
              <col className="w-24" />
              <col className="w-24" />
              <col className="w-24" />
              <col />
              <col className="w-36" />
            </colgroup>
            <thead>
              <tr>
                <th className={thClass}>Item</th>
                <th className={thClass}>Answer</th>
                <th className={`${thClass} text-right`}>Correct</th>
                <th className={`${thClass} text-right`}>Wrong</th>
                <th className={`${thClass} pl-8`}>Success rate</th>
                <th className={thClass}>Difficulty</th>
              </tr>
            </thead>
            <tbody className={tbodyClass}>
              {sortedItems.map((item) => {
                const level = levelFor(item.correct_percentage);
                const pct = Math.max(0, Math.min(100, item.correct_percentage));

                return (
                  <tr key={item.item_number} className={trClass}>
                    <td
                      className={`${tdClass} type-num font-semibold text-stone-800`}
                    >
                      {item.item_number}
                    </td>
                    <td className={tdClass}>
                      <AnswerLetter value={item.correct_answer} />
                    </td>
                    <td
                      className={`${tdClass} text-right tabular-nums text-stone-700`}
                    >
                      {item.correct_count}
                    </td>
                    <td
                      className={`${tdClass} text-right tabular-nums text-stone-700`}
                    >
                      {analysis.summary.valid_scans - item.correct_count}
                    </td>
                    <td className={`${tdClass} pl-8`}>
                      <div className="flex items-center gap-3">
                        <RateBar pct={pct} bar={level.bar} />
                        <span
                          className={`w-11 text-right font-semibold tabular-nums ${level.text}`}
                        >
                          {item.correct_percentage}%
                        </span>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <StatusDot tone={level.badge}>{level.label}</StatusDot>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function AnswerLetter({ value }) {
  return (
    <span
      className="grid h-6 w-6 place-items-center rounded-full border border-stone-300 text-xs font-semibold text-stone-800"
      title="Correct answer"
    >
      {value}
    </span>
  );
}

function RateBar({ pct, bar }) {
  return (
    <div
      aria-hidden="true"
      className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200"
    >
      <div
        className={`h-full rounded-full ${bar}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// Same thresholds as the table rows below md; styling only.
function levelFor(percentage) {
  if (percentage < 50) return DIFFICULTY.hard;
  if (percentage >= 90) return DIFFICULTY.easy;
  return DIFFICULTY.moderate;
}

// Same thresholds as the logic above (<50% difficult, >=90% easy); styling only.
// Bars and percentages are one neutral style (cobalt on stone); only the
// difficulty dot carries the green / amber / red signal.
const DIFFICULTY = {
  easy: {
    label: "Easy",
    range: "90%+",
    badge: "success",
    bar: "bg-primary",
    dot: "bg-success",
    text: "text-stone-900",
  },
  moderate: {
    label: "Moderate",
    range: "50–89%",
    badge: "warning",
    bar: "bg-primary",
    dot: "bg-warning",
    text: "text-stone-900",
  },
  hard: {
    label: "Difficult",
    range: "under 50%",
    badge: "danger",
    bar: "bg-primary",
    dot: "bg-danger",
    text: "text-stone-900",
  },
};
