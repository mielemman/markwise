import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Search,
  Plus,
  ChevronRight,
  Trash2,
  Users,
  ClipboardList,
} from "lucide-react";
import Input from "../components/common/Input";
import PrimaryButton from "../components/common/PrimaryButton";
import ActionMenu from "../components/common/ActionMenu";
import EmptyState from "../components/common/EmptyState";
import SecondaryButton from "../components/common/SecondaryButton";
import classColor, { classInitials } from "../utils/classColor";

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
    <div className="px-page pb-12 pt-6 md:px-page-lg md:pt-8">
    <div className="mx-auto max-w-6xl space-y-section">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="type-page-title text-stone-900">
            Classrooms
          </h1>
        </div>

        <PrimaryButton onClick={() => navigate("/classrooms/new")}>
          <Plus size={15} /> Add classroom
        </PrimaryButton>
      </div>

      <div className="flex">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-600"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by class name or subject"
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
              className="group relative flex min-h-44 flex-col overflow-hidden rounded-card border border-stone-200 bg-white transition-[border-color,transform] duration-120 focus-within:border-stone-400 hover:-translate-y-px hover:border-stone-400 motion-reduce:hover:translate-y-0"
            >
              {/* 40px class-color band; the color is decorative and the
                  code / initials repeat what the card already says. */}
              <div
                aria-hidden="true"
                className="flex h-10 shrink-0 items-center px-5 text-xs font-semibold tracking-[0.01em] text-white"
                style={{ backgroundColor: classColor(c) }}
              >
                {c.code || classInitials(c)}
              </div>

              <div className="flex items-start justify-between gap-3 px-5 pt-4">
                <div className="min-w-0">
                  <h2 className="type-section-title truncate text-stone-900">
                    <Link
                      to={`/classrooms/${c.id}`}
                      className="rounded-sm after:absolute after:inset-0 after:rounded-card after:content-[''] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary"
                    >
                      {c.name}
                    </Link>
                  </h2>
                  <p className="mt-1 truncate type-caption text-stone-600">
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

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-200 px-5 py-3">
                <div className="flex items-center gap-4 type-caption text-stone-600">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Users
                      size={14}
                      className="text-stone-500"
                      aria-hidden="true"
                    />
                    {students} {students === 1 ? "student" : "students"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <ClipboardList
                      size={14}
                      className="text-stone-500"
                      aria-hidden="true"
                    />
                    {assessments}{" "}
                    {assessments === 1 ? "assessment" : "assessments"}
                  </span>
                </div>
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className="text-stone-400 transition-colors duration-120 group-hover:text-primary"
                />
              </div>
            </article>
          );
        })}

        {activeClassrooms.length === 0 &&
          (search ? (
            <EmptyState
              className="col-span-full"
              title="No classrooms match your search"
              description={`Nothing matches "${search}".`}
              action={
                <SecondaryButton onClick={() => setSearch("")}>
                  Clear search
                </SecondaryButton>
              }
            />
          ) : (
            <EmptyState
              className="col-span-full"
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
    </div>
  );
}
