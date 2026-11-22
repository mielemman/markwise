import StatCard, { StatStrip } from "../../components/common/StatCard";
import StatusDot from "../../components/common/StatusDot";
import EmptyState from "../../components/common/EmptyState";
import PrimaryButton from "../../components/common/PrimaryButton";
import Panel from "../../components/common/Panel";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const linkButton =
  "-mr-2 inline-flex min-h-10 shrink-0 items-center gap-1 rounded-control px-2 text-xs font-semibold text-primary hover:underline md:mr-0 md:min-h-0 md:px-0";

export default function ClassroomOverview({ classroom }) {
  const navigate = useNavigate();
  const reviewAssessments = classroom.recent_assessments.filter(
    (assessment) => assessment.review > 0,
  );

  return (
    // Desktop: main column plus a narrower "Papers to review" panel.
    // Below lg the panels stack.
    <div className="grid items-start gap-section lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-section">
        <StatStrip className="lg:grid-cols-4">
          <StatCard
            title="Students"
            value={classroom.total_students}
            subtitle="On the roster"
          />
          <StatCard
            title="Assessments"
            value={classroom.total_exams}
            subtitle="In this class"
          />
          <StatCard
            title="Needs review"
            value={classroom.dashboard_stats.total_review_papers}
            subtitle="Papers to check"
          />
          <StatCard
            title="Fully graded"
            value={`${classroom.dashboard_stats.completion_percentage}%`}
            subtitle={`${classroom.dashboard_stats.completed_assessments} of ${classroom.total_exams} assessments`}
          />
        </StatStrip>

        <Panel
          flush
          title="Assessments"
          actions={
            <button
              onClick={() => navigate(`/classrooms/${classroom.id}/templates`)}
              className={linkButton}
            >
              View all <ChevronRight size={14} aria-hidden="true" />
            </button>
          }
        >
          {classroom.recent_assessments.length === 0 ? (
            <div className="p-4 md:p-5">
              <EmptyState
                title="No assessments yet"
                description="Create an assessment to print answer sheets and start grading."
                action={
                  <PrimaryButton
                    onClick={() =>
                      navigate(`/classrooms/${classroom.id}/templates`)
                    }
                  >
                    Open assessments
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-stone-200">
              {classroom.recent_assessments.map((assessment) => (
                <li key={assessment.id}>
                  <button
                    onClick={() =>
                      navigate(
                        `/classrooms/${classroom.id}/templates/${assessment.id}`,
                      )
                    }
                    className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-120 hover:bg-stone-50 md:px-5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900 group-hover:text-primary">
                        {assessment.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-600">
                        {assessment.total_students} students ·{" "}
                        <span className="tabular-nums">
                          {assessment.graded}/{assessment.total_students}
                        </span>{" "}
                        graded
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {assessment.review > 0 && (
                        <StatusDot tone="warning">
                          {assessment.review} need review
                        </StatusDot>
                      )}
                      <ChevronRight
                        size={15}
                        aria-hidden="true"
                        className="text-stone-500 group-hover:text-primary"
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel as="aside" flush title="Papers to review">
        {reviewAssessments.length === 0 ? (
          <div className="p-4 md:p-5">
            <EmptyState
              title="Nothing to review"
              description="No papers are waiting for a check."
            />
          </div>
        ) : (
          <ul className="divide-y divide-stone-200">
            {reviewAssessments.map((assessment) => (
              <li key={assessment.id} className="px-4 py-3 md:px-5">
                <p className="text-sm font-medium text-stone-900">
                  <span className="tabular-nums">{assessment.review}</span>{" "}
                  paper(s) need review
                </p>
                <p className="mt-0.5 text-xs text-stone-600">
                  {assessment.name}
                </p>
                <button
                  onClick={() =>
                    navigate(
                      `/classrooms/${classroom.id}/templates/${assessment.id}/gradebook`,
                    )
                  }
                  className="-ml-2 mt-1 inline-flex min-h-10 items-center gap-1 rounded-control px-2 text-[13px] font-semibold text-primary hover:underline md:ml-0 md:min-h-0 md:px-0"
                >
                  Review papers
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
