import { useEffect, useState } from "react";
import { gradebookApi } from "../../api/services/gradebookApi";
import api from "../../api/client";
import { downloadCSV } from "../../utils/csvExport";
import toast from "react-hot-toast";

import Modal from "../../components/common/Modal";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import ActionMenu from "../../components/common/ActionMenu";
import StatusDot from "../../components/common/StatusDot";
import Panel, { PanelToolbar } from "../../components/common/Panel";
import {
  cardItemClass,
  cardListClass,
  tableClass,
  tbodyClass,
  tdClass,
  thClass,
  trClass,
} from "../../components/common/table";
import AnnotationViewer from "../scanner/components/AnnotationViewer";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import FormField from "../../components/common/FormField";
import Button from "../../components/common/Button";
import PrimaryButton from "../../components/common/PrimaryButton";
import SecondaryButton from "../../components/common/SecondaryButton";
import {
  AlertTriangle,
  Download,
  ImageMinus,
  Loader2,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useConfirm } from "../../components/common/confirmContext";

export default function Gradebook({ classroomId, templateId, onQuotaChange }) {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [scans, setScans] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [loading, setLoading] = useState(false);

  // Modals & Assignments
  const [selectedScan, setSelectedScan] = useState(null);
  const [assignableStudents, setAssignableStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [newScore, setNewScore] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [summary, setSummary] = useState({
    total_students: 0,
    scanned_students: 0,
    missing_students: 0,
    highest_score: 0,
    lowest_score: 0,
    average_score: 0,
  });

  async function fetchScans() {
    if (!templateId) return;
    setLoading(true);
    try {
      const data = await gradebookApi.getForTemplate(templateId);
      setSummary(data.summary);
      setScans(data.records);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!templateId) return;
    fetchScans();
  }, [templateId]);

  // --- SEAMLESS DELETION METHODS ---
  const handleDeleteRecord = async (scanId) => {
    const confirmed = await confirm({
      title: "Delete record",
      message:
        "The grade and the paper image are deleted. This can't be undone.",
      confirmLabel: "Delete record",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      setScans((prev) => prev.filter((s) => s.scan_id !== scanId));
      await api.delete(`/scans/${scanId}`);
      if (onQuotaChange) onQuotaChange();
    } catch (error) {
      fetchScans();
    }
  };

  const handleDeleteImage = async (scanId) => {
    const confirmed = await confirm({
      title: "Delete paper image",
      message: "Delete the paper image? The grade will be kept.",
      confirmLabel: "Delete image",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      setScans((prev) =>
        prev.map((s) =>
          s.scan_id === scanId ? { ...s, original_image_url: null } : s,
        ),
      );
      await api.delete(`/scans/${scanId}/image`);
      if (onQuotaChange) onQuotaChange();
    } catch (error) {
      fetchScans();
    }
  };

  const handleBulkDeleteImages = async () => {
    const confirmed = await confirm({
      title: "Delete all paper images",
      message:
        "Every paper image in this assessment is deleted to free space. Grades are kept.",
      confirmLabel: "Delete images",
      variant: "danger",
    });
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      const scansWithImages = scans.filter(
        (s) => s.original_image_url && s.scan_id,
      );
      await Promise.all(
        scansWithImages.map((s) => api.delete(`/scans/${s.scan_id}/image`)),
      );

      setScans((prev) => prev.map((s) => ({ ...s, original_image_url: null })));
      setIsBulkDeleteModalOpen(false);
      if (onQuotaChange) onQuotaChange();
    } catch (error) {
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDeleteRecords = async () => {
    const confirmed = await confirm({
      title: "Delete all records",
      message:
        "Every grade and paper image in this assessment is deleted. This can't be undone.",
      confirmLabel: "Delete everything",
      variant: "danger",
    });
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      const validScans = scans.filter((s) => s.scan_id);
      await Promise.all(
        validScans.map((s) => api.delete(`/scans/${s.scan_id}`)),
      );

      await fetchScans();
      setIsBulkDeleteModalOpen(false);
      if (onQuotaChange) onQuotaChange();
    } catch (error) {
    } finally {
      setIsDeleting(false);
    }
  };

  // --- NEW: SPLIT-PANE WORKSPACE ACTIONS ---
  const handleOpenReview = async (scan) => {
    setSelectedScan(scan);
    setNewScore(scan.score !== null ? scan.score : "");
    setSelectedStudent("");

    // Automatically fetch assignable students if it's flagged for review
    if (scan.status === "Needs Review") {
      try {
        const { data: students } = await api.get(
          `/scans/${scan.scan_id}/assignable-students`,
        );
        setAssignableStudents(students);
      } catch (err) {}
    }
  };

  const handleModalAssignStudent = async () => {
    if (!selectedStudent || !selectedScan) return;
    setIsUpdating(true);
    try {
      await api.put(`/scans/${selectedScan.scan_id}/assign-student`, {
        student_id: selectedStudent,
      });
      await fetchScans(); // Refresh table
      setSelectedScan(null); // Close modal on success
    } catch (error) {
    } finally {
      setIsUpdating(false);
    }
  };

  const handleModalOverrideScore = async () => {
    if (!selectedScan || newScore === "") return;
    setIsUpdating(true);
    try {
      await api.put(`/scans/${selectedScan.scan_id}/override`, {
        score: Number(newScore),
      });
      // Optimistically update the UI so they don't have to wait for fetch
      setScans((prev) =>
        prev.map((s) =>
          s.scan_id === selectedScan.scan_id
            ? { ...s, score: Number(newScore) }
            : s,
        ),
      );
      setSelectedScan((prev) => ({ ...prev, score: Number(newScore) }));
      toast.success("Score updated.");
    } catch (error) {
    } finally {
      setIsUpdating(false);
    }
  };

  const handleExport = () => {
    const headers = ["Student ID", "Student Name", "Raw Score", "Status"];
    const rows = processedScans.map((scan) => [
      scan.student_id || "N/A",
      scan.student_name || "Unknown",
      scan.score !== null ? scan.score : "—",
      scan.status === "Not Scanned" ? "Missing" : scan.status,
    ]);
    downloadCSV("assessment_gradebook", headers, rows);
  };

  if (!classroomId)
    return (
      <EmptyState
        title="No classroom selected"
        description="Open a classroom to see its gradebook."
      />
    );

  const processedScans = scans
    .filter((scan) => {
      const search = searchTerm.toLowerCase();
      const matchesSearch =
        scan.student_name.toLowerCase().includes(search) ||
        scan.student_id.toLowerCase().includes(search);
      const matchesStatus =
        statusFilter === "all" || scan.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === "highest") {
        const scoreA = a.score !== null ? a.score : -1;
        const scoreB = b.score !== null ? b.score : -1;
        return scoreB - scoreA;
      }
      if (sortBy === "lowest") {
        const scoreA = a.score !== null ? a.score : 999999;
        const scoreB = b.score !== null ? b.score : 999999;
        return scoreA - scoreB;
      }
      return a.student_name.localeCompare(b.student_name);
    });

  const statusFilters = [
    { id: "all", label: "All", count: scans.length },
    {
      id: "Scanned",
      label: "Graded",
      count: scans.filter((s) => s.status === "Scanned").length,
      dot: "bg-success",
    },
    {
      id: "Needs Review",
      label: "Needs review",
      count: scans.filter((s) => s.status === "Needs Review").length,
      dot: "bg-warning",
    },
    {
      id: "Not Scanned",
      label: "Missing",
      count: scans.filter((s) => s.status === "Not Scanned").length,
      dot: "bg-stone-300",
    },
  ];
  const hasImages = scans.some((s) => s.original_image_url && s.scan_id);
  const hasRecords = scans.some((s) => s.scan_id);
  const filtersActive = searchTerm !== "" || statusFilter !== "all";

  const rowMenu = (scan) => (
    <ActionMenu
      label={`More actions for ${scan.student_name}`}
      items={[
        scan.original_image_url && {
          label: "Delete paper image…",
          icon: ImageMinus,
          variant: "danger",
          onSelect: () => handleDeleteImage(scan.scan_id),
        },
        {
          label: "Delete record…",
          icon: Trash2,
          variant: "danger",
          onSelect: () => handleDeleteRecord(scan.scan_id),
        },
      ]}
    />
  );

  return (
    <div>
      <Panel
        flush
        title="Results"
        description={
          <>
            Raw scores for every student in this class.
            {isDeleting && (
              <span className="ml-2 inline-flex items-center gap-1 text-danger-emphasis">
                <Loader2
                  size={12}
                  className="animate-spin"
                  aria-hidden="true"
                />
                Deleting...
              </span>
            )}
          </>
        }
        actions={
          <>
            <SecondaryButton
              onClick={handleExport}
              disabled={scans.length === 0}
            >
              <Download size={14} aria-hidden="true" /> Export results
            </SecondaryButton>
            <ActionMenu
              label="More gradebook actions"
              items={[
                {
                  label: "Delete all paper images…",
                  icon: ImageMinus,
                  variant: "danger",
                  disabled: isDeleting || !hasImages,
                  onSelect: handleBulkDeleteImages,
                },
                {
                  label: "Delete all records…",
                  icon: Trash2,
                  variant: "danger",
                  disabled: isDeleting || !hasRecords,
                  onSelect: handleBulkDeleteRecords,
                },
              ]}
            />
          </>
        }
      >
        <PanelToolbar className="sm:flex-wrap">
          <div className="relative flex-1 sm:min-w-56">
            <Search
              size={14}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-600"
            />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
              placeholder="Search by name or student ID"
              aria-label="Search students"
            />
          </div>

          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full sm:w-48"
            aria-label="Sort gradebook"
          >
            <option value="name">Sort: Name (A–Z)</option>
            <option value="highest">Sort: Highest score</option>
            <option value="lowest">Sort: Lowest score</option>
          </Select>

          <div
            role="group"
            aria-label="Filter by status"
            className="flex flex-wrap gap-1.5 sm:basis-full"
          >
            {statusFilters.map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(f.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-[13px] font-medium transition-colors duration-120 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary max-md:h-10 max-md:px-3.5 ${
                    active
                      ? "border-primary-line bg-primary-subtle text-primary"
                      : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {f.dot && (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${f.dot}`}
                    />
                  )}
                  {f.label}
                  <span
                    className={`tabular-nums ${active ? "text-primary" : "text-stone-600"}`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        </PanelToolbar>

        {loading ? (
          <LoadingState label="Loading gradebook…" />
        ) : scans.length === 0 ? (
          <div className="p-4 md:p-5">
            <EmptyState
              title="No students in this class yet"
              description="Add students to the roster so graded papers can be matched to them."
              action={
                <PrimaryButton
                  onClick={() => navigate(`/classrooms/${classroomId}/roster`)}
                >
                  <UserPlus size={14} aria-hidden="true" /> Open roster
                </PrimaryButton>
              }
            />
          </div>
        ) : processedScans.length === 0 ? (
          <div className="p-4 md:p-5">
            <EmptyState
              title="No students match"
              description="Try a different name or ID, or clear the filters."
              action={
                filtersActive && (
                  <SecondaryButton
                    onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("all");
                    }}
                  >
                    Clear filters
                  </SecondaryButton>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Below md: one card per student instead of the table. */}
            <ul className={cardListClass}>
              {processedScans.map((scan) => (
                <li
                  key={scan.scan_id ?? scan.student_id}
                  className={cardItemClass}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900">
                        {scan.student_name}
                      </p>
                      <p className="mt-0.5 type-num text-xs text-stone-600">
                        {scan.student_id || "—"}
                      </p>
                    </div>
                    <StatusChip status={scan.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <ScoreIndicator
                      score={scan.score}
                      total={scan.total_items}
                    />
                    {scan.scan_id && (
                      <div className="-mr-2 flex shrink-0 items-center">
                        <Button
                          variant="ghost"
                          className={
                            scan.status === "Needs Review"
                              ? "font-semibold text-warning-emphasis hover:text-warning-emphasis"
                              : "font-semibold text-primary hover:text-primary"
                          }
                          onClick={() => handleOpenReview(scan)}
                        >
                          {scan.status === "Needs Review"
                            ? "Resolve"
                            : "Review"}
                        </Button>
                        {rowMenu(scan)}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className={`${tableClass} min-w-[760px]`}>
                <colgroup>
                  <col className="w-36" />
                  <col />
                  <col className="w-64" />
                  <col className="w-36" />
                  <col className="w-32" />
                </colgroup>
                <thead>
                  <tr>
                    <th className={thClass}>Student ID</th>
                    <th className={thClass}>Student</th>
                    <th className={`${thClass} text-right`}>Score</th>
                    <th className={thClass}>Status</th>
                    <th className={thClass}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className={tbodyClass}>
                  {processedScans.map((scan) => (
                    <tr
                      key={scan.scan_id ?? scan.student_id}
                      className={trClass}
                    >
                      <td
                        className={`${tdClass} type-num text-[13px] text-stone-600`}
                      >
                        {scan.student_id || "—"}
                      </td>
                      <td
                        className={`${tdClass} truncate font-medium text-stone-900`}
                      >
                        {scan.student_name}
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <ScoreIndicator
                          score={scan.score}
                          total={scan.total_items}
                          className="justify-end"
                        />
                      </td>
                      <td className={tdClass}>
                        <StatusChip status={scan.status} />
                      </td>
                      <td className={tdClass}>
                        {scan.scan_id ? (
                          <div className="-mr-2 flex items-center justify-end gap-0.5">
                            <button
                              type="button"
                              className={`rounded-control px-2 py-1 text-[13px] font-semibold transition-colors duration-120 hover:underline ${
                                scan.status === "Needs Review"
                                  ? "text-warning-emphasis"
                                  : "text-primary"
                              }`}
                              onClick={() => handleOpenReview(scan)}
                            >
                              {scan.status === "Needs Review"
                                ? "Resolve"
                                : "Review"}
                            </button>
                            {rowMenu(scan)}
                          </div>
                        ) : (
                          <span className="block text-right text-stone-600">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      <Modal
        open={!!selectedScan}
        title={
          selectedScan
            ? `Reviewing: ${selectedScan.student_name}`
            : "Paper Review"
        }
        onClose={() => setSelectedScan(null)}
        width="1100px" // Wider modal to fit both panels comfortably
      >
        {selectedScan && (
          <div className="mt-2 grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-[2fr_1fr]">
            {/* LEFT COLUMN: The Visual Paper */}
            {/* Container only; AnnotationViewer brings its own frame. */}
            <div className="overflow-hidden rounded-card border-stone-200 md:border md:bg-stone-50">
              {selectedScan.original_image_url ? (
                <AnnotationViewer
                  imageUrl={selectedScan.original_image_url}
                  annotations={selectedScan.annotations_json}
                />
              ) : (
                <div className="p-10 flex items-center justify-center h-full">
                  <EmptyState
                    title="No image available"
                    description="The image for this paper was deleted to save space. The grade is kept."
                  />
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: The Control Panel */}
            <div className="flex flex-col divide-y divide-stone-200">
              {/* Paper summary */}
              <section className="pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="type-caption text-stone-600">Current score</p>
                    <p className="mt-1 text-2xl font-semibold leading-none type-num text-stone-900">
                      {selectedScan.score !== null ? selectedScan.score : "—"}
                      <span className="ml-1 text-sm font-medium text-stone-600">
                        / {selectedScan.total_items}
                      </span>
                    </p>
                  </div>
                  <StatusChip status={selectedScan.status} />
                </div>
                <ScoreIndicator
                  bar
                  score={selectedScan.score}
                  total={selectedScan.total_items}
                  className="mt-3"
                />
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
                  <dt className="text-stone-600">Student</dt>
                  <dd className="truncate font-medium text-stone-900">
                    {selectedScan.student_name}
                  </dd>
                  <dt className="text-stone-600">Student ID</dt>
                  <dd className="font-medium type-num text-stone-900">
                    {selectedScan.student_id || "—"}
                  </dd>
                </dl>
              </section>

              {/* Identity Resolution Card */}
              {selectedScan.status === "Needs Review" && (
                <section className="py-4">
                  <div className="mb-1.5 flex items-center gap-2">
                    <AlertTriangle
                      size={15}
                      className="shrink-0 text-warning"
                      aria-hidden="true"
                    />
                    <h3 className="type-card-title text-stone-900">
                      Confirm the student
                    </h3>
                  </div>
                  <p className="mb-3 type-caption text-stone-600">
                    The scanner couldn't verify this student, or the ID was a
                    duplicate. Check the handwritten name on the paper and pick
                    the right student.
                  </p>

                  <FormField label="Student">
                    <Select
                      className="w-full"
                      value={selectedStudent}
                      onChange={(e) => setSelectedStudent(e.target.value)}
                    >
                      <option value="">Select student...</option>
                      {assignableStudents.map((s) => (
                        <option key={s.student_id} value={s.student_id}>
                          {s.student_name}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <Button
                    variant="warning"
                    fullWidth
                    className="mt-3"
                    onClick={handleModalAssignStudent}
                    disabled={!selectedStudent || isUpdating}
                  >
                    <UserCheck size={14} aria-hidden="true" />
                    {isUpdating ? "Saving..." : "Assign & resolve"}
                  </Button>
                </section>
              )}

              {/* Score Override Card */}
              <section className="pt-4">
                <h3 className="type-card-title text-stone-900">
                  Override score
                </h3>
                <p className="mt-0.5 mb-3 type-caption text-stone-600">
                  Use this if a smudge or stray mark was graded incorrectly.
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="New score"
                    className="w-20 text-center text-sm type-num"
                    type="number"
                    min="0"
                    max={selectedScan.total_items}
                    value={newScore}
                    onChange={(e) => setNewScore(e.target.value)}
                  />
                  <span className="text-sm font-medium text-stone-600">
                    / {selectedScan.total_items}
                  </span>
                  <SecondaryButton
                    className="ml-auto"
                    onClick={handleModalOverrideScore}
                    disabled={isUpdating || newScore === ""}
                  >
                    {isUpdating ? "Saving..." : "Update score"}
                  </SecondaryButton>
                </div>
              </section>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const STATUS_STYLES = {
  Scanned: { label: "Graded", tone: "success" },
  "Needs Review": { label: "Needs review", tone: "warning" },
  "Not Scanned": { label: "Missing", tone: "neutral" },
};

function StatusChip({ status }) {
  const style = STATUS_STYLES[status] ?? { tone: "neutral", label: status };
  return <StatusDot tone={style.tone}>{style.label}</StatusDot>;
}

// Score as a share of total items: one hue (cobalt) on a stone track, so
// the table doesn't turn into a wall of red. Status carries the meaning.
function ScoreIndicator({ score, total, bar = false, className = "" }) {
  if (score === null || score === undefined) {
    return bar ? null : <span className="text-sm text-stone-600">—</span>;
  }
  const pct = total > 0 ? Math.max(0, Math.min(100, (score / total) * 100)) : 0;
  const track = (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
  if (bar) return <div className={className}>{track}</div>;
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span className="min-w-14 whitespace-nowrap text-sm font-semibold type-num text-stone-900">
        {score}
        <span className="font-normal text-stone-600"> / {total}</span>
      </span>
      <div className="w-20" aria-hidden="true">
        {track}
      </div>
      <span className="w-9 text-right text-xs type-num text-stone-600">
        {Math.round(pct)}%
      </span>
    </div>
  );
}
