import { useEffect, useState } from "react";
import { gradebookApi } from "../../api/services/gradebookApi";
import { downloadCSV } from "../../utils/csvExport";

import EmptyState from "../../components/common/EmptyState";
import SecondaryButton from "../../components/common/SecondaryButton";
import { Download } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PrimaryButton from "../../components/common/PrimaryButton";
import LoadingState from "../../components/common/LoadingState";
import Panel from "../../components/common/Panel";
import {
  tableClass,
  tbodyClass,
  tdClass,
  thClass,
  trClass,
} from "../../components/common/table";

export default function SemesterGradebook({ classroomId }) {
  const [gradebook, setGradebook] = useState(null);
  const navigate = useNavigate();

  async function fetchGradebook() {
    try {
      const data = await gradebookApi.getSemester(classroomId);
      setGradebook(data);
    } catch {
      // Error toast handled globally by the Axios interceptor.
    }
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
        title="No classroom selected"
        description="Open a classroom to see its semester gradebook."
      />
    );
  }

  if (!gradebook) {
    return <LoadingState label="Loading semester gradebook…" />;
  }

  const isEmpty =
    gradebook.records.length === 0 || gradebook.assessments.length === 0;

  return (
    <Panel
      flush
      title="Scores by assessment"
      description="Raw scores for every assessment in this class."
      actions={
        <SecondaryButton onClick={handleExport} disabled={isEmpty}>
          <Download size={14} aria-hidden="true" /> Export results
        </SecondaryButton>
      }
    >
      {isEmpty ? (
        <div className="p-4 md:p-5">
          <EmptyState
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
                  ? "Open roster"
                  : "Open assessments"}
              </PrimaryButton>
            }
          />
        </div>
      ) : (
        // Scrolls sideways when there are many assessments; the student
        // column sticks. Fixed column widths plus a filler column keep a
        // few assessments from stretching across the page.
        <div className="overflow-x-auto overscroll-x-contain">
          <table className={tableClass}>
            <colgroup>
              <col className="w-52 md:w-64" />
              {gradebook.assessments.map((assessment) => (
                <col key={assessment.id} className="w-44" />
              ))}
              <col />
            </colgroup>
            <thead>
              <tr>
                <th
                  className={`${thClass} sticky left-0 z-10 shadow-[1px_0_0_0_var(--border-medium)]`}
                >
                  Student
                </th>
                {gradebook.assessments.map((assessment) => (
                  <th
                    key={assessment.id}
                    title={assessment.name}
                    className={`${thClass} truncate text-right`}
                  >
                    {assessment.name}
                  </th>
                ))}
                <th aria-hidden="true" className={thClass} />
              </tr>
            </thead>

            <tbody className={tbodyClass}>
              {gradebook.records.map((student) => (
                <tr key={student.student_id} className={`group ${trClass}`}>
                  <td
                    className={`${tdClass} sticky left-0 z-10 bg-white shadow-[1px_0_0_0_var(--border-medium)] transition-colors duration-120 group-hover:bg-stone-50`}
                  >
                    <p className="truncate font-medium text-stone-900">
                      {student.student_name}
                    </p>
                    <p className="mt-0.5 type-num text-xs text-stone-600">
                      {student.student_id}
                    </p>
                  </td>

                  {gradebook.assessments.map((assessment) => {
                    const record = student.assessments[assessment.id];
                    return (
                      <td
                        key={assessment.id}
                        className={`${tdClass} whitespace-nowrap text-right`}
                      >
                        {record ? (
                          <span className="font-semibold tabular-nums text-stone-900">
                            {record.score}
                            <span className="font-normal text-stone-600">
                              {" "}
                              / {record.total_items}
                            </span>
                          </span>
                        ) : (
                          <span className="text-stone-600">Pending</span>
                        )}
                      </td>
                    );
                  })}
                  <td aria-hidden="true" className={tdClass} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
