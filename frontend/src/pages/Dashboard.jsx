import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Search,
  Plus,
  ChevronRight,
  Trash2,
  Users,
  ClipboardList,
  School,
} from "lucide-react";
import Input from "../components/common/Input";
import PrimaryButton from "../components/common/PrimaryButton";
import ActionMenu from "../components/common/ActionMenu";
import EmptyState from "../components/common/EmptyState";
import SecondaryButton from "../components/common/SecondaryButton";

export default function Dashboard({ classrooms, handleDeleteClassroom }) {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const activeClassrooms = classrooms.filter(
    (c) =>
      c.status !== "Archived" &&
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.subject_name?.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="mx-auto max-w-7xl space-y-section px-page pb-12 pt-6 md:px-page-lg md:pt-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Academic workspace
          </p>
          <h1 className="type-page-title mt-title text-stone-900">
            Your classrooms
          </h1>
          <p className="mt-title type-body text-stone-500">
            Choose a class to manage assessment activity and results.
          </p>
        </div>

        <PrimaryButton onClick={() => navigate("/classrooms/new")}>
          <Plus size={15} /> Add classroom
        </PrimaryButton>
      </div>

      <div className="flex rounded-card border border-stone-200 bg-white p-3">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search classrooms, codes, or subjects"
            className="pl-8"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {activeClassrooms.map((c) => {
          // The list endpoint sends student_count/assessment_count; after a
          // classroom is opened the store holds its detail payload, which
          // names the same numbers total_students/total_exams.
          const students = c.student_count ?? c.total_students ?? 0;
          const assessments = c.assessment_count ?? c.total_exams ?? 0;
          return (
            <article
              key={c.id}
              className="group relative flex min-h-44 flex-col rounded-card border border-stone-200 bg-white transition-all focus-within:border-stone-300 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3 px-5 pt-5">
                <div className="min-w-0">
                  {c.code && (
                    <p className="type-caption font-semibold uppercase tracking-[0.12em] text-primary">
                      {c.code}
                    </p>
                  )}
                  <h2 className="type-section-title mt-1 truncate text-stone-900">
                    <Link
                      to={`/classrooms/${c.id}`}
                      className="rounded-sm after:absolute after:inset-0 after:rounded-card after:content-[''] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary/30"
                    >
                      {c.name}
                    </Link>
                  </h2>
                  <p className="mt-1 truncate type-caption text-stone-500">
                    {[c.subject_name, c.academic_term]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <ActionMenu
                  className="relative z-10 -mr-2 -mt-1"
                  label={`Actions for ${c.name}`}
                  items={[
                    {
                      label: "Delete classroom",
                      icon: Trash2,
                      variant: "danger",
                      onSelect: () => handleDeleteClassroom(c.id),
                    },
                  ]}
                />
              </div>

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-100 px-5 py-3">
                <div className="flex items-center gap-4 type-caption text-stone-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Users
                      size={14}
                      className="text-stone-400"
                      aria-hidden="true"
                    />
                    {students} {students === 1 ? "student" : "students"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ClipboardList
                      size={14}
                      className="text-stone-400"
                      aria-hidden="true"
                    />
                    {assessments}{" "}
                    {assessments === 1 ? "assessment" : "assessments"}
                  </span>
                </div>
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className="text-stone-300 transition-colors group-hover:text-primary"
                />
              </div>
            </article>
          );
        })}

        {activeClassrooms.length === 0 &&
          (search ? (
            <EmptyState
              className="col-span-full"
              icon={Search}
              title="No classrooms match your search"
              description={`Nothing matches "${search}". Try a class name or subject.`}
              action={
                <SecondaryButton onClick={() => setSearch("")}>
                  Clear search
                </SecondaryButton>
              }
            />
          ) : (
            <EmptyState
              className="col-span-full"
              icon={School}
              tone="primary"
              title="No classrooms yet"
              description="Create a classroom to add students and start grading."
              action={
                <PrimaryButton onClick={() => navigate("/classrooms/new")}>
                  <Plus size={15} aria-hidden="true" /> Add classroom
                </PrimaryButton>
              }
            />
          ))}
      </div>
    </div>
  );
}
