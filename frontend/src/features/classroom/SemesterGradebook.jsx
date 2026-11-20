import { useEffect, useState } from "react";
import { gradebookApi } from "../../api/services/gradebookApi";
import { downloadCSV } from "../../utils/csvExport";

import Card from "../../components/common/Card";
import EmptyState from "../../components/common/EmptyState";
import SecondaryButton from "../../components/common/SecondaryButton";
import { ClipboardList, Download, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PrimaryButton from "../../components/common/PrimaryButton";
import LoadingState from "../../components/common/LoadingState";

export default function SemesterGradebook({ classroomId }) {
  const [gradebook, setGradebook] = useState(null);
  const navigate = useNavigate();

  async function fetchGradebook() {
    try {
      const data = await gradebookApi.getSemester(classroomId);
      setGradebook(data);
    } catch (err) {}
  }

  useEffect(() => {
    if (!classroomId) return;
    fetchGradebook();
  }, [classroomId]);

  const handleExport = () => {
    if (!gradebook) return;

    const headers = [
      "Student ID",
      "Student Name",
      ...gradebook.assessments.map((a) => a.name),
    ];

    const rows = gradebook.records.map((student) => {
      const row = [student.student_id || "N/A", student.student_name];

      gradebook.assessments.forEach((a) => {
        const assessmentRecord = student.assessments[a.id];
        if (assessmentRecord) {
          row.push(assessmentRecord.score); // <--- Just the raw number
        } else {
          row.push("—");
        }
      });
      return row;
    });

    downloadCSV("semester_gradebook", headers, rows);
  };

  if (!classroomId) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No classroom selected"
        description="Open a classroom to see its semester gradebook."
      />
    );
  }

  if (!gradebook) {
    return <LoadingState label="Loading semester gradebook..." />;
  }

  const isEmpty =
    gradebook.records.length === 0 || gradebook.assessments.length === 0;

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="mt-1 text-xs text-stone-500">
            Raw scores of all created assessments by class.
          </p>
        </div>
        <SecondaryButton onClick={handleExport} disabled={isEmpty}>
          <Download size={14} aria-hidden="true" /> Export results
        </SecondaryButton>
      </div>

      {isEmpty ? (
        <EmptyState
          icon={gradebook.records.length === 0 ? Users : ClipboardList}
          tone="primary"
          title={
            gradebook.records.length === 0
              ? "No students yet"
              : "No assessments yet"
          }
          description={
            gradebook.records.length === 0
              ? "Add students to the roster to build the semester gradebook."
              : "Scores appear here once you create assessments and grade papers."
          }
          action={
            <PrimaryButton
              onClick={() =>
                navigate(
                  `/classrooms/${classroomId}/${
                    gradebook.records.length === 0 ? "roster" : "templates"
                  }`,
                )
              }
            >
              {gradebook.records.length === 0
                ? "Go to roster"
                : "Go to Assessments"}
            </PrimaryButton>
          }
        />
      ) : (
        <Card padding="none">
          {/* Scrolls sideways on small screens; the student column sticks. */}
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-max text-left md:min-w-[900px]">
              <thead className="border-b border-stone-100 bg-stone-50/60">
                <tr>
                  <th className="sticky left-0 z-10 bg-[color-mix(in_oklab,var(--color-stone-50)_60%,var(--color-white))] px-3 py-3 md:px-5 text-[11px] font-semibold uppercase tracking-wide text-stone-500 shadow-[1px_0_0_0_var(--border-light)]">
                    Student
                  </th>
                  {gradebook.assessments.map((assessment) => (
                    <th
                      key={assessment.id}
                      className="max-w-40 px-3 py-3 md:max-w-none md:px-5 text-[11px] font-semibold uppercase tracking-wide text-stone-500"
                    >
                      {assessment.name}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-stone-100">
                {gradebook.records.map((student) => (
                  <tr key={student.student_id} className="hover:bg-stone-50">
                    <td className="sticky left-0 z-10 max-w-36 bg-white px-3 py-3 shadow-[1px_0_0_0_var(--border-light)] md:max-w-none md:px-5">
                      <p className="text-sm font-medium text-stone-900">
                        {student.student_name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {student.student_id}
                      </p>
                    </td>

                    {gradebook.assessments.map((assessment) => (
                      <td
                        key={assessment.id}
                        className="whitespace-nowrap px-3 py-3 md:px-5"
                      >
                        {student.assessments[assessment.id] ? (
                          <p className="text-sm font-semibold text-stone-900">
                            {student.assessments[assessment.id].score} /{" "}
                            {student.assessments[assessment.id].total_items}
                          </p>
                        ) : (
                          <>
                            <p className="text-sm font-medium text-stone-400">
                              Pending
                            </p>
                            <p className="mt-0.5 text-[11px] text-stone-400">
                              —
                            </p>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
