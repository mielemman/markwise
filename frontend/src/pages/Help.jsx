import { AlertTriangle, ChevronDown } from "lucide-react";

// Collapsible quick-start guide. Native <details> keeps it keyboard and
// screen-reader friendly without extra state. Copy reflects the current UI.
const SECTIONS = [
  {
    id: "setup",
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
    title: "Design the answer sheet",
    summary: "Build the layout, then set the answer key.",
    steps: [
      {
        title: "Start an assessment",
        body: (
          <>
            In the <strong>Assessments</strong> tab, click{" "}
            <strong>New assessment</strong>, name it, choose a type (Quiz,
            Exam, Midterm or Final) and click <strong>Open builder</strong>.
          </>
        ),
      },
      {
        title: "Build the layout",
        body: (
          <>
            Add a <strong>Student ID grid</strong> and one or more{" "}
            <strong>Question blocks</strong>, and drag them into place. When
            you're done, click <strong>Next: answer key</strong>.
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
            <strong>Save and finish</strong>. The assessment now appears on
            the Assessments tab.
          </>
        ),
      },
    ],
  },
  {
    id: "grade",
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
            Open the assessment and go to <strong>Grade papers</strong>. Drop
            in one photo or select several at once, then click{" "}
            <strong>Grade papers</strong>. Markwise matches each paper to a
            student and scores it.
          </>
        ),
      },
    ],
  },
  {
    id: "results",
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
            After at least one paper is graded, <strong>Item analysis</strong>{" "}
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
            classroom's <strong>Semester gradebook</strong> tab combines
            every assessment for the term.
          </>
        ),
      },
    ],
  },
  {
    id: "account",
    title: "Your account and data",
    summary: "Password, signing out, deleting your data.",
    steps: [
      {
        title: "Change your password",
        body: (
          <>
            In <strong>Settings</strong>, enter your current and new
            password. You stay signed in here; every other device is signed
            out. Signing out also ends your sessions on every device.
          </>
        ),
      },
      {
        title: "Delete your account",
        body: (
          <>
            In <strong>Settings</strong>, <strong>Delete account</strong>{" "}
            permanently removes your classes, students, grades and every
            stored paper image. Export any gradebooks you need first.
          </>
        ),
      },
      {
        title: "Administrators",
        body: (
          <>
            Admins see an <strong>Administration</strong> page where they can
            deactivate or reactivate accounts and grant admin access. Admins
            never see other professors' classes, students or grades.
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
        <h1 className="type-page-title text-stone-900">Help</h1>
        <p className="mt-title type-body text-stone-600">
          How to go from a new class to graded papers.
        </p>
      </div>

      {/* Each step is a panel (same look as components/common/Panel);
          <details> needs <summary> as its direct child, so the panel
          classes sit on the element itself. */}
      <div className="space-y-3">
        {SECTIONS.map((section, index) => (
          <details
            key={section.id}
            open={index === 0}
            className="group overflow-hidden rounded-card border border-stone-200 bg-white"
          >
            <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-4 transition-colors duration-120 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary group-open:border-b group-open:border-stone-200 md:px-5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="block type-caption text-stone-600">
                  Step {index + 1}
                </span>
                <span className="block type-section-title text-stone-900">
                  {section.title}
                </span>
                <span className="block type-caption text-stone-600">
                  {section.summary}
                </span>
              </span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className="shrink-0 text-stone-600 transition-transform group-open:rotate-180"
              />
            </summary>

            <ol className="space-y-5 px-4 py-5 md:px-5">
              {section.steps.map((step, i) => (
                <li key={step.title} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="w-5 shrink-0 pt-px text-right type-num text-sm text-stone-600"
                  >
                    {i + 1}.
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="type-card-title text-stone-900">
                      {step.title}
                    </h3>
                    {step.body && (
                      <p className="type-body text-stone-600">{step.body}</p>
                    )}
                    {step.note && (
                      <p className="type-caption text-stone-600">{step.note}</p>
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
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {step.tips.map((tip) => (
                          <li key={tip.title}>
                            <p className="type-label font-semibold text-stone-900">
                              {tip.title}
                            </p>
                            <p className="mt-0.5 type-caption text-stone-600">
                              {tip.body}
                            </p>
                          </li>
                        ))}
                      </ul>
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
