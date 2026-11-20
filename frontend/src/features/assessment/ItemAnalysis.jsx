import { useEffect, useState } from "react";
import { scannerApi } from "../../api/services/scannerApi";
import { downloadCSV } from "../../utils/csvExport";

import Card from "../../components/common/Card";
import EmptyState from "../../components/common/EmptyState";
import Select from "../../components/common/Select";
import Badge from "../../components/common/Badge";
import { BarChart3, Camera, Download } from "lucide-react";
import SecondaryButton from "../../components/common/SecondaryButton";
import StatCard from "../../components/common/StatCard";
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
    } catch (err) {}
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
    return <LoadingState label="Analyzing assessment statistics..." />;
  }

  if (analysis.summary.valid_scans === 0) {
    return (
      <Card padding="none">
        <EmptyState
          bare
          icon={BarChart3}
          tone="primary"
          title="No item analysis yet"
          description="Grade at least one paper to see how each question performed."
          action={
            <PrimaryButton onClick={() => navigate("../scanner")}>
              <Camera size={14} aria-hidden="true" /> Grade papers
            </PrimaryButton>
          }
        />
      </Card>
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
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="type-section-title text-stone-900">
            Item analysis
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Based on {analysis.summary.valid_scans} valid scans.
          </p>
        </div>
        <SecondaryButton onClick={handleExport}>
          <Download size={14} /> Export results
        </SecondaryButton>
      </div>

      <div className="grid grid-cols-2 overflow-hidden rounded-card border border-stone-200 bg-white lg:grid-cols-4">
        <StatCard
          title="Items"
          value={sortedItems.length}
          color="primary"
          subtitle="questions analyzed"
        />
        <StatCard
          title="Easy"
          value={highMasteryCount}
          color="success"
          subtitle="90%+ answered correctly"
        />
        <StatCard
          title="Difficult"
          value={needsReviewCount}
          color={needsReviewCount > 0 ? "danger" : "neutral"}
          subtitle="under 50% correct"
        />
        <StatCard
          title="Avg. success"
          value={`${avgSuccess}%`}
          subtitle="across all items"
        />
      </div>

      <Card padding="none">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-5 py-3">
          <div>
            <h2 className="type-card-title text-stone-900">
              Per-item results
            </h2>
            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 type-caption text-stone-500">
              {Object.values(DIFFICULTY).map((d) => (
                <li key={d.label} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${d.bar}`}
                  />
                  {d.label} · {d.range}
                </li>
              ))}
            </ul>
          </div>
          <Select
            className="h-8 w-full sm:w-auto"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort items"
          >
            <option value="item">Sort: Item number</option>
            <option value="lowest">Sort: Lowest success first</option>
          </Select>
        </div>

        {/* Below md: one row card per item instead of the table. */}
        <ul className="divide-y divide-stone-100 md:hidden">
          {sortedItems.map((item) => {
            const level = levelFor(item.correct_percentage);
            const pct = Math.max(0, Math.min(100, item.correct_percentage));
            return (
              <li
                key={item.item_number}
                className={`px-4 py-3 ${
                  level === DIFFICULTY.hard ? "bg-danger-subtle/30" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold tabular-nums text-stone-800">
                      Item {item.item_number}
                    </span>
                    <span
                      className="grid h-6 w-6 place-items-center rounded-full border border-stone-300 text-xs font-semibold text-stone-800"
                      title="Correct answer"
                    >
                      {item.correct_answer}
                    </span>
                  </div>
                  <Badge variant={level.badge}>{level.label}</Badge>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100"
                  >
                    <div
                      className={`h-full rounded-full ${level.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span
                    className={`w-11 text-right text-sm font-semibold tabular-nums ${level.text}`}
                  >
                    {item.correct_percentage}%
                  </span>
                </div>
                <p className="mt-1 type-caption tabular-nums text-stone-500">
                  {item.correct_count} correct ·{" "}
                  {analysis.summary.valid_scans - item.correct_count} wrong
                </p>
              </li>
            );
          })}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-left">
            <thead className="bg-stone-50/60">
              <tr>
                {[
                  ["Item", ""],
                  ["Answer", ""],
                  ["Correct", "text-right"],
                  ["Wrong", "text-right"],
                  ["Success rate", "w-[34%]"],
                  ["Difficulty", ""],
                ].map(([h, cls]) => (
                  <th
                    key={h}
                    className={`border-b border-stone-100 px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-stone-500 ${cls}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sortedItems.map((item) => {
                const isHard = item.correct_percentage < 50;
                const isEasy = item.correct_percentage >= 90;
                const level = isHard
                  ? DIFFICULTY.hard
                  : isEasy
                    ? DIFFICULTY.easy
                    : DIFFICULTY.moderate;
                const pct = Math.max(
                  0,
                  Math.min(100, item.correct_percentage),
                );

                return (
                  <tr
                    key={item.item_number}
                    className={
                      isHard
                        ? "bg-danger-subtle/30 hover:bg-danger-subtle/50"
                        : "hover:bg-stone-50"
                    }
                  >
                    <td className="px-5 py-2.5 text-sm font-semibold tabular-nums text-stone-800">
                      {item.item_number}
                    </td>
                    <td className="px-5 py-2.5">
                      <span className="grid h-6 w-6 place-items-center rounded-full border border-stone-300 text-xs font-semibold text-stone-800">
                        {item.correct_answer}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-right text-sm tabular-nums text-stone-700">
                      {item.correct_count}
                    </td>
                    <td className="px-5 py-2.5 text-right text-sm tabular-nums text-stone-700">
                      {analysis.summary.valid_scans - item.correct_count}
                    </td>
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-3">
                        <div
                          aria-hidden="true"
                          className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100"
                        >
                          <div
                            className={`h-full rounded-full ${level.bar}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={`w-11 text-right text-sm font-semibold tabular-nums ${level.text}`}
                        >
                          {item.correct_percentage}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-2.5">
                      <Badge variant={level.badge}>{level.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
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
const DIFFICULTY = {
  easy: {
    label: "Easy",
    range: "90%+",
    badge: "success",
    bar: "bg-success",
    text: "text-success-emphasis",
  },
  moderate: {
    label: "Moderate",
    range: "50–89%",
    badge: "warning",
    bar: "bg-warning",
    text: "text-stone-900",
  },
  hard: {
    label: "Difficult",
    range: "under 50%",
    badge: "danger",
    bar: "bg-danger",
    text: "text-danger",
  },
};
