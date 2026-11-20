import { Link, useLocation, useNavigate, matchPath } from "react-router-dom";
import { CheckCircle2, ChevronRight, Menu } from "lucide-react";
import Tabs from "../common/Tabs";
import UserMenu from "../common/UserMenu";

export default function Header({ navExpanded, onToggleNav, classroom }) {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  const isCreatingClass = path === "/classrooms/new";
  const isArchive = path.startsWith("/archive");
  const isSettings = path.startsWith("/settings");

  const classroomMatch = matchPath("/classrooms/:id/*", path);
  const isClassroomView = !!classroomMatch && !isCreatingClass;

  const assessmentMatch = matchPath(
    "/classrooms/:id/templates/:templateId/*",
    path,
  );
  const isBuilderView = path.includes("/builder");
  const isAssessmentView = !!assessmentMatch && !isBuilderView;

  let assessment = null;
  if (isAssessmentView && classroom?.exams) {
    const templateId = assessmentMatch.params.templateId;
    assessment = classroom.exams.find((e) => e.id === parseInt(templateId));
  }

  let activeTab = "overview";
  if (isAssessmentView) {
    if (path.includes("/scanner")) activeTab = "scanner";
    else if (path.includes("/gradebook")) activeTab = "gradebook";
    else if (path.includes("/item-analysis")) activeTab = "item-analysis";
  } else if (isClassroomView) {
    if (path.includes("/templates")) activeTab = "templates";
    else if (path.includes("/roster")) activeTab = "roster";
    else if (path.includes("/gradebook")) activeTab = "semester-gradebook";
  }

  const handleTabChange = (tabId) => {
    if (isAssessmentView) {
      const base = `/classrooms/${classroom.id}/templates/${assessment.id}`;
      if (tabId === "overview") navigate(base);
      else navigate(`${base}/${tabId}`);
    } else if (isClassroomView) {
      const base = `/classrooms/${classroom.id}`;
      if (tabId === "overview") navigate(base);
      else if (tabId === "semester-gradebook") navigate(`${base}/gradebook`);
      else navigate(`${base}/${tabId}`);
    }
  };

  const classroomTabs = [
    { id: "overview", label: "Overview" },
    { id: "templates", label: "Assessments" },
    { id: "roster", label: "Roster" },
    { id: "semester-gradebook", label: "Semester Gradebook" },
  ];

  const assessmentTabs = [
    { id: "overview", label: "Overview" },
    { id: "scanner", label: "Grade Papers" },
    { id: "gradebook", label: "Gradebook" },
    { id: "item-analysis", label: "Item Analysis" },
  ];

  const showClassroomHeader = isClassroomView && classroom && !isBuilderView;

  // Two blocks so only the top bar sticks on mobile, where the document
  // scrolls; the title + tabs scroll away to save vertical space.
  return (
    <>
      <header
        className={`sticky top-0 z-30 shrink-0 border-b bg-white md:static ${
          showClassroomHeader
            ? "border-stone-100 md:border-b-0"
            : "border-stone-200"
        }`}
      >
        <div className="flex h-14 items-center gap-2 px-3 md:gap-3 md:px-5">
          <button
            type="button"
            onClick={onToggleNav}
            aria-label="Toggle navigation"
            aria-controls="app-sidebar"
            aria-expanded={!!navExpanded}
            className="grid h-10 w-10 place-items-center rounded-control text-stone-500 hover:bg-stone-100 hover:text-stone-700 md:h-auto md:w-auto md:p-1.5 md:text-stone-400"
          >
            <Menu
              size={18}
              className="md:h-[17px] md:w-[17px]"
              aria-hidden="true"
            />
          </button>

          <Link
            to="/"
            aria-label="Markwise home"
            className="flex h-10 items-center gap-2 md:hidden"
          >
            <span className="grid h-7 w-7 place-items-center rounded-control bg-primary text-white">
              <CheckCircle2 size={15} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-[-0.02em] text-stone-900 sm:hidden">
              Markwise
            </span>
          </Link>

          <div className="hidden items-center gap-1.5 text-xs text-black-400 sm:flex">
            <Link to="/" className="hover:text-stone-700">
              Dashboard
            </Link>

            {isClassroomView && classroom && (
              <>
                <ChevronRight size={12} />
                <Link
                  to={`/classrooms/${classroom.id}`}
                  className="font-medium text-stone-700 hover:text-stone-900"
                >
                  {classroom.code || classroom.name}
                </Link>

                {isAssessmentView && assessment && (
                  <>
                    <ChevronRight size={12} />
                    <span className="max-w-48 truncate font-medium text-primary">
                      {assessment.name}
                    </span>
                  </>
                )}

                {isBuilderView && (
                  <>
                    <ChevronRight size={12} />
                    <span className="max-w-48 truncate font-medium text-primary">
                      Template Builder
                    </span>
                  </>
                )}
              </>
            )}

            {isArchive && (
              <>
                <ChevronRight size={12} />
                <span className="font-medium text-stone-700">Archive</span>
              </>
            )}

            {isSettings && (
              <>
                <ChevronRight size={12} />
                <span className="font-medium text-stone-700">Settings</span>
              </>
            )}
          </div>

          {/* RIGHT SIDE MENU */}
          <div className="ml-auto flex items-center gap-2">
            <UserMenu />
          </div>
        </div>
      </header>

      {showClassroomHeader && (
        <div className="shrink-0 border-b border-stone-200 bg-white px-4 md:px-7">
          {isAssessmentView && assessment ? (
            <div className="mb-3 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="type-section-title text-stone-900">
                  {assessment.name}
                </h1>
                {assessment.exam_type && (
                  <span className="text-xs text-stone-500">
                    {assessment.exam_type}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-stone-500">
                <Link
                  to={`/classrooms/${classroom.id}`}
                  className="font-medium text-stone-600 hover:text-primary hover:underline max-md:-my-3 max-md:inline-block max-md:py-3"
                >
                  {classroom.name}
                </Link>
                {classroom.subject_name && ` · ${classroom.subject_name}`}
              </p>
            </div>
          ) : (
            <div className="mb-3 pt-4">
              <h1 className="type-section-title text-stone-900">
                {classroom.name}
              </h1>
              <p className="mt-0.5 text-xs text-stone-500">
                {[classroom.subject_name, classroom.academic_term]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          )}
          <Tabs
            items={isAssessmentView ? assessmentTabs : classroomTabs}
            value={activeTab}
            onChange={handleTabChange}
          />
        </div>
      )}
    </>
  );
}
