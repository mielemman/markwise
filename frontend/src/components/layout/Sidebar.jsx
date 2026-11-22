import { useState, useEffect } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  Trash2,
  LayoutDashboard,
  HelpCircle,
  Settings,
  Database,
  X,
} from "lucide-react";
import { getStorageUsage } from "../../api/services/storageApi";
import { cn } from "../../lib/cn";
import Logo from "../common/Logo";

export default function Sidebar({
  sidebarOpen: desktopExpanded,
  isDesktop = true,
  mobileOpen = false,
  onCloseMobile,
  activeClassroomId,
  classrooms,
  handleDeleteClassroom,
  refreshTrigger,
}) {
  const location = useLocation();
  // The mobile drawer always shows labels; collapsing is desktop-only.
  const sidebarOpen = !isDesktop || desktopExpanded;
  const activeClassrooms = classrooms.filter((c) => c.status !== "Archived");

  const [usage, setUsage] = useState({
    scans: { current: 0, limit: 250, percent_used: 0 },
    records: { current: 0, limit: 1000, percent_used: 0 },
  });

  useEffect(() => {
    const fetchUsage = async () => {
      try {
        const data = await getStorageUsage();
        setUsage(data);
      } catch {
        // Error toast handled globally by Axios interceptor.
      }
    };
    fetchUsage();
  }, [refreshTrigger]);

  const formatLimit = (num) => (num >= 1000 ? `${num / 1000}k` : num);

  const getNavStyle = ({ isActive }) =>
    `relative flex h-10 w-full items-center md:h-9 rounded-control text-xs font-medium transition-colors ${
      isActive
        ? "bg-primary-subtle text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
        : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
    } ${sidebarOpen ? "gap-2.5 px-2.5" : "justify-center"}`;

  // Tooltip message for storage maintenance
  const storageTooltipMessage =
    "Paper images count toward your storage limit. Delete old ones from an assessment's gradebook; grades are kept.";

  return (
    <aside
      id="app-sidebar"
      aria-label="Main navigation"
      inert={!isDesktop && !mobileOpen}
      // Close the mobile drawer after any link inside it is followed.
      onClick={(e) => {
        if (!isDesktop && e.target.closest("a")) onCloseMobile?.();
      }}
      className={cn(
        "flex shrink-0 flex-col border-r border-stone-200 bg-white",
        // Mobile: off-canvas drawer.
        "fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transition-transform duration-200",
        mobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full",
        // Desktop: in-flow, expanded or collapsed.
        "md:static md:z-auto md:max-w-none md:translate-x-0 md:shadow-none md:transition-[width]",
        desktopExpanded ? "md:w-56" : "md:w-16",
      )}
    >
      <div
        className={`flex h-14 shrink-0 items-center border-b border-stone-100 ${
          sidebarOpen ? "px-4" : "justify-center"
        }`}
      >
        <Logo size={28} showWordmark={sidebarOpen} />
        {!isDesktop && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="-mr-2 ml-auto grid h-10 w-10 place-items-center rounded-control text-stone-600 hover:bg-stone-100 hover:text-stone-800"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <nav className="space-y-1 p-3">
          <NavLink
            to="/"
            className={getNavStyle}
            end
            title={!sidebarOpen ? "Dashboard" : ""}
          >
            <LayoutDashboard size={16} className="shrink-0" />{" "}
            {sidebarOpen && "Dashboard"}
          </NavLink>

          <NavLink
            to="/help"
            className={getNavStyle}
            title={!sidebarOpen ? "Help" : ""}
          >
            <HelpCircle size={16} className="shrink-0" />{" "}
            {sidebarOpen && "Help"}
          </NavLink>

          <NavLink
            to="/settings"
            className={getNavStyle}
            title={!sidebarOpen ? "Settings" : ""}
          >
            <Settings size={16} className="shrink-0" />{" "}
            {sidebarOpen && "Settings"}
          </NavLink>
        </nav>

        {sidebarOpen && (
          <div className="mx-3 mt-1 border-t border-stone-100 pt-4">
            <p className="px-2.5 text-xs text-stone-600">
              Classes
            </p>
            <div className="mt-2 space-y-0.5 px-1">
              {activeClassrooms.map((cls) => {
                const isActiveClassroom = activeClassroomId === cls.id;

                return (
                  <div
                    key={cls.id}
                    className={`group relative flex w-full items-center justify-between rounded-control px-2.5 py-1 text-left md:py-2 transition-colors ${
                      isActiveClassroom
                        ? "bg-primary-subtle before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
                        : "hover:bg-stone-50"
                    }`}
                  >
                    <Link
                      to={`/classrooms/${cls.id}`}
                      className="flex min-h-10 flex-1 cursor-pointer flex-col justify-center overflow-hidden md:block md:min-h-0"
                    >
                      <p
                        className={`truncate text-xs font-semibold ${
                          isActiveClassroom ? "text-primary" : "text-stone-700"
                        }`}
                      >
                        {cls.name}
                      </p>
                      <p
                        className={`mt-0.5 truncate text-[11px] ${
                          isActiveClassroom ? "text-stone-600" : "text-stone-600"
                        }`}
                      >
                        {cls.subject_name}
                      </p>
                    </Link>

                    <button
                      // Touch screens have no hover: keep it visible below md.
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-control text-stone-600 transition hover:bg-danger-subtle hover:text-danger md:h-auto md:w-auto md:p-1 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                      onClick={(e) => {
                        e.preventDefault();
                        handleDeleteClassroom(cls.id);
                      }}
                      title="Delete classroom"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto border-t border-stone-100 p-3">
        {sidebarOpen ? (
          <div className="space-y-3 cursor-help" title={storageTooltipMessage}>
            <p className="px-0.5 text-xs text-stone-600">
              Storage
            </p>
            <div className="space-y-2.5 px-0.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="whitespace-nowrap text-[11px] text-stone-600">
                    Paper images
                  </span>
                  <span className="whitespace-nowrap type-num text-[11px] font-medium text-stone-700">
                    {usage.scans.current}{" "}
                    <span className="font-normal text-stone-600">
                      / {formatLimit(usage.scans.limit)}
                    </span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${usage.scans.percent_used}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="whitespace-nowrap text-[11px] text-stone-600">
                    Grade records
                  </span>
                  <span className="whitespace-nowrap type-num text-[11px] font-medium text-stone-700">
                    {usage.records.current}{" "}
                    <span className="font-normal text-stone-600">
                      / {formatLimit(usage.records.limit)}
                    </span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${usage.records.percent_used}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="flex justify-center cursor-help"
            title={`Storage:\n${storageTooltipMessage}`}
          >
            <div className="grid h-7 w-7 place-items-center rounded-control bg-stone-50 text-stone-600">
              <Database size={14} />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
