import StatCard, { StatStrip } from "../../components/common/StatCard";
import StatusDot from "../../components/common/StatusDot";
import EmptyState from "../../components/common/EmptyState";
import PrimaryButton from "../../components/common/PrimaryButton";
import Section from "../../components/common/Section";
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
    <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1.55fr)_320px]">
      <div className="space-y-8">
        <StatStrip className="lg:grid-cols-4">
          <StatCard
            title="Students"
            value={classroom.total_students}
            subtitle={`${classroom.total_students} enrolled`}
          />
          <StatCard
            title="Assessments"
            value={classroom.total_exams}
            subtitle="Created"
          />
          <StatCard
            title="Need Review"
            value={classroom.dashboard_stats.total_review_papers}
            subtitle="Papers pending review"
          />
          <StatCard
            title="Grade Completion"
            value={`${classroom.dashboard_stats.completion_percentage}%`}
            subtitle={`${classroom.dashboard_stats.completed_assessments} of ${classroom.total_exams} assessments`}
          />
        </StatStrip>

        <Section
          title="Assessment overview"
          description="Recent assessment activity"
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
            <EmptyState
              title="No assessments yet"
              description="Create an assessment to print answer sheets and start grading."
              action={
                <PrimaryButton
                  onClick={() =>
                    navigate(`/classrooms/${classroom.id}/templates`)
                  }
                >
                  Go to Assessments
                </PrimaryButton>
              }
            />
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
                    className="group flex w-full items-center justify-between gap-3 py-3 text-left"
                  >
                    <div>
                      <p className="text-sm font-medium text-stone-900 group-hover:text-primary">
                        {assessment.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {assessment.total_students} students ·{" "}
                        <span className="type-num">
                          {assessment.graded}/{assessment.total_students}
                        </span>{" "}
                        graded
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {assessment.review > 0 && (
                        <StatusDot tone="warning">
                          {assessment.review} need review
                        </StatusDot>
                      )}
                      <ChevronRight
                        size={15}
                        aria-hidden="true"
                        className="text-stone-400 group-hover:text-primary"
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <aside>
        <Section
          title="Needs attention"
          description="Assessments requiring manual review"
          as="h2"
        >
          {reviewAssessments.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="No papers need manual review."
            />
          ) : (
            <ul className="divide-y divide-stone-200">
              {reviewAssessments.map((assessment) => (
                <li key={assessment.id} className="py-3">
                  <p className="text-sm font-medium text-stone-900">
                    {assessment.review} paper(s) need review
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    {assessment.name}
                  </p>
                  <button
                    onClick={() =>
                      navigate(
                        `/classrooms/${classroom.id}/templates/${assessment.id}/gradebook`,
                      )
                    }
                    className="-ml-2 inline-flex min-h-10 items-center gap-1 rounded-control px-2 text-xs font-semibold text-primary hover:underline md:ml-0 md:min-h-0 md:px-0"
                  >
                    Review papers
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </aside>
    </div>
  );
}
