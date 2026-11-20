import {
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle2,
  ChevronDown,
  LayoutTemplate,
  Users,
} from "lucide-react";

// Collapsible quick-start guide. Native <details> keeps it keyboard and
// screen-reader friendly without extra state. Copy reflects the current UI.
const SECTIONS = [
  {
    id: "setup",
    icon: Users,
    title: "Set up your classroom",
    summary: "Create a class and import your roster.",
    steps: [
      {
        title: "Create a classroom",
        body: (
          <>
            On the <strong>Dashboard</strong>, click{" "}
            <strong>Add classroom</strong>. Enter a class name and subject
            (the academic term is optional).
          </>
        ),
      },
      {
        title: "Import your roster",
        body: (
          <>
            Open the class and go to the <strong>Roster</strong> tab. Click{" "}
            <strong>Upload CSV</strong> with a header row containing a{" "}
            <code>Student ID</code> (or <code>ID</code>) column and a{" "}
            <code>Name</code> (or <code>Student Name</code>) column. To add
            people one at a time, use <strong>Add student</strong>.
          </>
        ),
        note: "Papers are matched to students by the ID they bubble on the sheet, so roster IDs must match exactly.",
      },
    ],
  },
  {
    id: "design",
    icon: LayoutTemplate,
    title: "Design the answer sheet",
    summary: "Build the layout, then set the answer key.",
    steps: [
      {
        title: "Start an assessment",
        body: (
          <>
            In the <strong>Assessments</strong> tab, click{" "}
            <strong>New assessment</strong>, name it, choose a type (Quiz,
            Exam, Midterm or Final) and click <strong>Open Builder</strong>.
          </>
        ),
      },
      {
        title: "Build the layout",
        body: (
          <>
            Add a <strong>Student ID Grid</strong> and one or more{" "}
            <strong>Question Blocks</strong>, and drag them into place. When
            you're done, click <strong>Next: Answer Key</strong>.
          </>
        ),
        warning: [
          "Keep every block inside the blue dashed Scanner Safe Zone.",
          "Don't let blocks overlap.",
          "Leave the red QR code zone clear.",
        ],
      },
      {
        title: "Set the answer key",
        body: (
          <>
            Click the correct bubble for each item, then{" "}
            <strong>Finish &amp; Save</strong>. The assessment now appears on
            the Assessments tab.
          </>
        ),
      },
    ],
  },
  {
    id: "grade",
    icon: Camera,
    title: "Print and grade papers",
    summary: "Print sheets, photograph them, upload.",
    steps: [
      {
        title: "Print the sheets",
        body: (
          <>
            On the assessment card, open the <strong>⋯</strong> menu and
            choose <strong>Print sheets</strong> to download a printable PDF.
          </>
        ),
      },
      {
        title: "Take good photos",
        tips: [
          {
            title: "Lighting & surface",
            body: "Use even light without harsh shadows, and lay the paper on a flat, light-coloured surface.",
          },
          {
            title: "Alignment & corners",
            body: "All four black corner squares must be fully visible. Hold the camera directly above the paper, not at an angle.",
          },
        ],
      },
      {
        title: "Upload and grade",
        body: (
          <>
            Open the assessment and go to <strong>Grade Papers</strong>. Drop
            in one photo or select several at once, then click{" "}
            <strong>Grade Test</strong>. Markwise matches each paper to a
            student and scores it.
          </>
        ),
      },
    ],
  },
  {
    id: "results",
    icon: BarChart3,
    title: "Review results",
    summary: "Gradebook, flagged papers, item analysis.",
    steps: [
      {
        title: "Check the gradebook",
        body: (
          <>
            The assessment's <strong>Gradebook</strong> tab lists every
            student. Filter by <em>Graded</em>, <em>Needs review</em> or{" "}
            <em>Missing</em>, and use <strong>Export results</strong> to
            download a CSV.
          </>
        ),
      },
      {
        title: "Resolve flagged papers",
        body: (
          <>
            Papers the scanner couldn't match are marked{" "}
            <em>Needs review</em>. Click <strong>Resolve</strong> to view the
            paper, pick the right student, or override the score.
          </>
        ),
      },
      {
        title: "See which questions were hard",
        body: (
          <>
            After at least one paper is graded, <strong>Item Analysis</strong>{" "}
            shows how often each question was answered correctly: Easy (90%+),
            Moderate, or Difficult (under 50%).
          </>
        ),
      },
      {
        title: "Free up scan storage",
        body: (
          <>
            In the Gradebook's <strong>⋯</strong> menu, choose{" "}
            <strong>Delete all paper images</strong>. Grades are kept. The
            classroom's <strong>Semester Gradebook</strong> tab combines
            every assessment for the term.
          </>
        ),
      },
    ],
  },
];

export default function Help() {
  return (
    <div className="mx-auto max-w-3xl space-y-section p-page pb-12 md:p-page-lg">
      <div>
        <h1 className="type-page-title text-stone-900">Help & quick start</h1>
        <p className="mt-title type-body text-stone-500">
          Everything you need to go from a new class to graded papers in
          Markwise. Open a section to see the steps.
        </p>
      </div>

      <div className="space-y-3">
        {SECTIONS.map((section, index) => (
          <details
            key={section.id}
            open={index === 0}
            className="group overflow-hidden rounded-card border border-stone-200 bg-white"
          >
            <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 transition-colors hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30 [&::-webkit-details-marker]:hidden">
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-subtle text-primary"
              >
                <section.icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block type-caption font-semibold uppercase tracking-wide text-stone-400">
                  Step {index + 1}
                </span>
                <span className="block type-section-title text-stone-900">
                  {section.title}
                </span>
                <span className="block type-caption text-stone-500">
                  {section.summary}
                </span>
              </span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className="shrink-0 text-stone-400 transition-transform group-open:rotate-180"
              />
            </summary>

            <ol className="space-y-5 border-t border-stone-100 px-5 py-5">
              {section.steps.map((step, i) => (
                <li key={step.title} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-stone-100 text-[11px] font-semibold text-stone-600"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="type-card-title text-stone-900">
                      {step.title}
                    </h3>
                    {step.body && (
                      <p className="type-body text-stone-600">{step.body}</p>
                    )}
                    {step.note && (
                      <p className="type-caption text-stone-500">{step.note}</p>
                    )}
                    {step.warning && (
                      <div className="flex items-start gap-2.5 rounded-control border border-warning-line bg-warning-subtle p-3 type-caption text-warning-strong">
                        <AlertTriangle
                          size={15}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-warning"
                        />
                        <ul className="list-disc space-y-0.5 pl-4">
                          {step.warning.map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {step.tips && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {step.tips.map((tip) => (
                          <div
                            key={tip.title}
                            className="rounded-control border border-stone-100 bg-stone-50 p-3"
                          >
                            <p className="flex items-center gap-1.5 type-label font-semibold text-stone-900">
                              <CheckCircle2
                                size={14}
                                aria-hidden="true"
                                className="text-success"
                              />
                              {tip.title}
                            </p>
                            <p className="mt-1 type-caption text-stone-600">
                              {tip.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </div>
  );
}
