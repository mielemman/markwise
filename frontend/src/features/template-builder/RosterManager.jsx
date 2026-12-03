import { useState, useEffect, useCallback, useRef } from "react";
import api from "../../api/client";
import { downloadCSV } from "../../utils/csvExport";
import toast from "react-hot-toast";
import Papa from "papaparse";

import PrimaryButton from "../../components/common/PrimaryButton";
import SecondaryButton from "../../components/common/SecondaryButton";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import EmptyState from "../../components/common/EmptyState";
import FormField from "../../components/common/FormField";
import Modal from "../../components/common/Modal";
import ActionMenu from "../../components/common/ActionMenu";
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
import {
  Download,
  Pencil,
  Search,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import Select from "../../components/common/Select";
import { useConfirm } from "../../components/common/confirmContext";

export default function RosterManager({ classroomId, onRosterChange }) {
  const confirm = useConfirm();
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Alphabetical (A–Z)");
  const [formData, setFormData] = useState({
    student_name: "",
    student_id: "",
  });
  const [isAdding, setIsAdding] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    student_name: "",
    student_id: "",
  });

  const fetchRoster = useCallback(async () => {
    if (!classroomId) return;
    try {
      const { data } = await api.get(`/roster/class/${classroomId}`);
      setStudents(data);
    } catch {
      // Error toast handled globally by Axios interceptor.
    }
  }, [classroomId]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  // After a roster change, also refresh the classroom in the store so the
  // overview and dashboard counts update without a page reload.
  const syncRoster = async () => {
    await fetchRoster();
    onRosterChange?.();
  };

  const handleExport = () => {
    const headers = ["Student ID", "Name"];
    const rows = filteredAndSorted.map((s) => [s.student_id || "—", s.name]);
    downloadCSV("class_roster", headers, rows);
  };

  async function handleAddStudent(e) {
    e.preventDefault();
    setIsAdding(true);
    try {
      await api.post(`/roster/class/${classroomId}`, formData);
      setFormData({ student_name: "", student_id: "" });
      await syncRoster();
      toast.success("Student added successfully!"); // Optional: Success feedback
    } catch {
      // Error toast handled globally by the Axios interceptor.
    } finally {
      setIsAdding(false);
    }
  }

  const normalizeStudentId = (id) => (id || "").replace(/\D/g, "");

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,

      complete: async ({ data }) => {
        const bulkData = [];

        let imported = 0;
        let missingIds = 0;
        let missingNames = 0;

        for (const row of data) {
          // Normalize all CSV headers (trim + lowercase)
          const normalizedRow = {};

          Object.entries(row).forEach(([key, value]) => {
            normalizedRow[key.trim().toLowerCase()] = value;
          });

          const studentName = (
            normalizedRow["student name"] ??
            normalizedRow["name"] ??
            normalizedRow["full name"] ??
            ""
          ).trim();

          const studentId = normalizeStudentId(
            normalizedRow["student id"] ??
              normalizedRow["id"] ??
              normalizedRow["student number"] ??
              "",
          );

          if (!studentName) {
            missingNames++;
            continue;
          }

          if (!studentId) {
            missingIds++;
          }

          bulkData.push({
            student_name: studentName,
            student_id: studentId,
          });

          imported++;
        }

        if (bulkData.length === 0) {
          toast.error("No valid CSV data found.");
          setIsUploading(false);
          return;
        }

        try {
          const { data: result } = await api.post(
            `/roster/bulk/class/${classroomId}`,
            bulkData,
          );
          await syncRoster();

          const added = result?.added ?? imported;
          const skipped = result?.skipped_duplicates ?? 0;
          let message = `Imported ${added} students.`;

          const warnings = [];

          if (skipped)
            warnings.push(
              `• ${skipped} student(s) skipped: their Student ID is already in this class or repeated in the file.`,
            );

          if (missingIds)
            warnings.push(`• ${missingIds} student(s) without a Student ID.`);

          if (missingNames)
            warnings.push(
              `• ${missingNames} row(s) skipped because no student name was found.`,
            );

          if (warnings.length) {
            message += "\n\nWarnings:\n" + warnings.join("\n");
          }

          toast.success(message);
        } finally {
          setIsUploading(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        }
      },

      error() {
        toast.error("Unable to read CSV file.");
        setIsUploading(false);
      },
    });
  }

  async function handleDelete(studentId) {
    const confirmed = await confirm({
      title: "Remove student",
      message: "Remove this student?",
      confirmLabel: "Remove student",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await api.delete(`/roster/student/${studentId}`);
      await syncRoster();
      toast.success("Student removed.");
    } catch {
      // Handle error
    }
  }

  async function handleClearRoster() {
    const confirmed = await confirm({
      title: "Clear the roster?",
      message: `All ${students.length} ${
        students.length === 1 ? "student is" : "students are"
      } removed from this classroom. This can't be undone.`,
      confirmLabel: "Clear roster",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      await api.delete(`/roster/class/${classroomId}`);
      await syncRoster();
      toast.success("Roster cleared.");
    } catch {
      // Error toast handled globally by Axios interceptor.
    }
  }

  function startEditing(student) {
    setEditingId(student.id);
    setEditForm({
      student_name: student.name,
      student_id: student.student_id || "",
    });
  }

  async function saveEdit(studentId) {
    try {
      await api.put(`/roster/student/${studentId}`, editForm);
      setEditingId(null);
      await syncRoster();
      toast.success("Student updated.");
    } catch {
      // Handle error
    }
  }

  if (!classroomId) return null;

  const filteredAndSorted = students
    .filter((s) =>
      `${s.name} ${s.student_id}`.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => {
      if (sort.includes("Z–A")) return b.name.localeCompare(a.name);
      return a.name.localeCompare(b.name);
    });

  const editFields = (
    <>
      <FormField label="Full name">
        <Input
          value={editForm.student_name}
          onChange={(e) =>
            setEditForm({ ...editForm, student_name: e.target.value })
          }
        />
      </FormField>
      <FormField label="Student ID">
        <Input
          value={editForm.student_id}
          onChange={(e) =>
            setEditForm({ ...editForm, student_id: e.target.value })
          }
        />
      </FormField>
    </>
  );

  // Same handlers as the old Edit / Remove text buttons.
  const rowActions = (student) => [
    {
      label: "Edit student",
      icon: Pencil,
      onSelect: () => startEditing(student),
    },
    {
      label: "Remove student…",
      icon: Trash2,
      variant: "danger",
      onSelect: () => handleDelete(student.id),
    },
  ];

  return (
    <div className="w-full">
      <input
        type="file"
        accept=".csv"
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
      />

      <Modal
        open={showAddModal}
        title="Add student"
        onClose={() => setShowAddModal(false)}
        showClose={false}
        width="440px"
        footer={
          <>
            <SecondaryButton onClick={() => setShowAddModal(false)}>
              Done
            </SecondaryButton>
            <PrimaryButton
              type="submit"
              form="add-student-form"
              disabled={isAdding}
            >
              <UserPlus size={14} aria-hidden="true" />
              {isAdding ? "Adding..." : "Add student"}
            </PrimaryButton>
          </>
        }
      >
        <form
          id="add-student-form"
          onSubmit={handleAddStudent}
          className="flex flex-col gap-stack"
        >
          <FormField label="Full name" required>
            <Input
              required
              autoFocus
              placeholder="e.g. Maria Santos"
              value={formData.student_name}
              onChange={(e) =>
                setFormData({ ...formData, student_name: e.target.value })
              }
            />
          </FormField>
          <FormField
            label="Student ID"
            hint="Papers are matched to students by the ID bubbled on the answer sheet."
          >
            <Input
              placeholder="e.g. 2024001"
              value={formData.student_id}
              onChange={(e) =>
                setFormData({ ...formData, student_id: e.target.value })
              }
            />
          </FormField>
        </form>
        <p className="type-caption text-stone-600">
          The form stays open so you can add several students in a row.
        </p>
      </Modal>

      <Panel
        flush
        title="Students"
        description={
          <span className="tabular-nums">
            {students.length} enrolled{" "}
            {students.length === 1 ? "student" : "students"}
          </span>
        }
        actions={
          <div className="grid w-full grid-cols-[1fr_1fr_auto] items-center gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <SecondaryButton
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              <Upload size={14} aria-hidden="true" />{" "}
              {isUploading ? "Uploading..." : "Upload CSV"}
            </SecondaryButton>
            <SecondaryButton
              onClick={handleExport}
              disabled={students.length === 0}
            >
              <Download size={14} aria-hidden="true" /> Export
            </SecondaryButton>
            <PrimaryButton
              className="max-sm:order-first max-sm:col-span-3"
              onClick={() => setShowAddModal(true)}
            >
              <UserPlus size={14} aria-hidden="true" /> Add student
            </PrimaryButton>
            <ActionMenu
              label="More roster actions"
              items={[
                {
                  label: "Clear roster…",
                  icon: Trash2,
                  variant: "danger",
                  disabled: students.length === 0,
                  onSelect: handleClearRoster,
                },
              ]}
            />
          </div>
        }
      >
        {students.length === 0 ? (
          <div className="p-4 md:p-5">
            <EmptyState
              title="No students yet"
              description="Upload a CSV with student IDs and names, or use Add student above."
              action={
                <PrimaryButton
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Upload size={14} aria-hidden="true" /> Upload CSV
                </PrimaryButton>
              }
            />
          </div>
        ) : (
          <>
            <PanelToolbar>
              <div className="relative flex-1">
                <Search
                  size={14}
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-600"
                />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-8"
                  placeholder="Search by name or student ID"
                  aria-label="Search students"
                />
              </div>
              <Select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full sm:w-48"
                aria-label="Sort students"
              >
                <option>Alphabetical (A–Z)</option>
                <option>Alphabetical (Z–A)</option>
              </Select>
            </PanelToolbar>

            {filteredAndSorted.length === 0 && (
              <div className="p-4 md:p-5">
                <EmptyState
                  title="No students match"
                  description="Try a different name or student ID."
                  action={
                    <SecondaryButton onClick={() => setQuery("")}>
                      Clear search
                    </SecondaryButton>
                  }
                />
              </div>
            )}

            {/* Below md: one card per student instead of the table. */}
            <ul className={cardListClass}>
              {filteredAndSorted.map((student) => (
                <li key={student.id} className={cardItemClass}>
                  {editingId === student.id ? (
                    <div className="space-y-2">
                      {editFields}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <SecondaryButton onClick={() => setEditingId(null)}>
                          Cancel
                        </SecondaryButton>
                        <PrimaryButton onClick={() => saveEdit(student.id)}>
                          Save
                        </PrimaryButton>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-900">
                          {student.name}
                        </p>
                        <p className="mt-0.5 type-num text-xs text-stone-600">
                          {student.student_id || "No student ID"}
                        </p>
                      </div>
                      <ActionMenu
                        className="-mr-2 shrink-0"
                        label={`Actions for ${student.name}`}
                        items={rowActions(student)}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {filteredAndSorted.length > 0 && (
              <div className="hidden overflow-x-auto md:block">
                <table className={tableClass}>
                  <colgroup>
                    <col className="w-44" />
                    <col />
                    <col className="w-16" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className={thClass}>Student ID</th>
                      <th className={thClass}>Name</th>
                      <th className={thClass}>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className={tbodyClass}>
                    {filteredAndSorted.map((student) =>
                      editingId === student.id ? (
                        <tr key={student.id} className="bg-stone-50">
                          <td className={tdClass}>
                            <Input
                              aria-label="Student ID"
                              className="type-num"
                              value={editForm.student_id}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  student_id: e.target.value,
                                })
                              }
                            />
                          </td>
                          <td className={tdClass} colSpan={2}>
                            <div className="flex items-center gap-2">
                              <Input
                                aria-label="Full name"
                                className="max-w-sm"
                                value={editForm.student_name}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    student_name: e.target.value,
                                  })
                                }
                              />
                              <PrimaryButton
                                onClick={() => saveEdit(student.id)}
                              >
                                Save
                              </PrimaryButton>
                              <Button
                                variant="ghost"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        <tr key={student.id} className={trClass}>
                          <td
                            className={`${tdClass} type-num text-[13px] text-stone-600`}
                          >
                            {student.student_id || "—"}
                          </td>
                          <td
                            className={`${tdClass} truncate font-medium text-stone-900`}
                          >
                            {student.name}
                          </td>
                          <td className={`${tdClass} text-right`}>
                            <ActionMenu
                              className="-mr-2"
                              label={`Actions for ${student.name}`}
                              items={rowActions(student)}
                            />
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
