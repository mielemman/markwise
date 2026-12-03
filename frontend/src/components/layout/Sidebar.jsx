import { useState, useEffect } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  Trash2,
  LayoutDashboard,
  HelpCircle,
  Settings,
  Database,
  ShieldCheck,
  X,
} from "lucide-react";
import { getStorageUsage } from "../../api/services/storageApi";
import { cn } from "../../lib/cn";
import Logo from "../common/Logo";
import classColor from "../../utils/classColor";
import useAuthStore from "../../store/useAuthStore";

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
  const isAdmin = useAuthStore((s) => s.user?.role === "admin");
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

  // Active: white text on a lighter row with a 2px indicator on the left.
  const activeRow =
    "bg-sidebar-active text-sidebar-text-active before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-sidebar-indicator";
  const idleRow =
    "text-sidebar-text hover:bg-white/5 hover:text-sidebar-text-active";

  const getNavStyle = ({ isActive }) =>
    `relative flex h-10 w-full items-center rounded-control text-[13px] font-medium transition-colors duration-120 ${
      isActive ? activeRow : idleRow
    } ${sidebarOpen ? "gap-3 px-3" : "justify-center"}`;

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
      data-surface="dark"
      className={cn(
        "flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-text [scrollbar-color:rgba(255,255,255,0.2)_transparent]",
        // Mobile: off-canvas drawer.
        "fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transition-transform duration-200",
        mobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full",
        // Desktop: in-flow, expanded or collapsed.
        "md:static md:z-auto md:max-w-none md:translate-x-0 md:shadow-none md:transition-[width]",
        desktopExpanded ? "md:w-56" : "md:w-16",
      )}
    >
      <div
        className={`flex h-14 shrink-0 items-center border-b border-sidebar-border ${
          sidebarOpen ? "px-4" : "justify-center"
        }`}
      >
        <Logo size={28} showWordmark={sidebarOpen} onDark />
        {!isDesktop && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="-mr-2 ml-auto grid h-10 w-10 place-items-center rounded-control text-sidebar-text transition-colors duration-120 hover:bg-white/10 hover:text-sidebar-text-active"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <nav className="space-y-1 px-3 py-4">
          <NavLink
            to="/"
            className={getNavStyle}
            end
            title={!sidebarOpen ? "Dashboard" : ""}
          >
            <LayoutDashboard size={18} className="shrink-0" aria-hidden="true" />{" "}
            {sidebarOpen && "Dashboard"}
          </NavLink>

          <NavLink
            to="/help"
            className={getNavStyle}
            title={!sidebarOpen ? "Help" : ""}
          >
            <HelpCircle size={18} className="shrink-0" aria-hidden="true" />{" "}
            {sidebarOpen && "Help"}
          </NavLink>

          <NavLink
            to="/settings"
            className={getNavStyle}
            title={!sidebarOpen ? "Settings" : ""}
          >
            <Settings size={18} className="shrink-0" aria-hidden="true" />{" "}
            {sidebarOpen && "Settings"}
          </NavLink>

          {isAdmin && (
            <NavLink
              to="/admin"
              className={getNavStyle}
              title={!sidebarOpen ? "Administration" : ""}
            >
              <ShieldCheck size={18} className="shrink-0" aria-hidden="true" />{" "}
              {sidebarOpen && "Administration"}
            </NavLink>
          )}
        </nav>

        {sidebarOpen && (
          <div className="mx-3 border-t border-sidebar-border pt-4">
            <p className="px-3 text-xs font-medium text-sidebar-text">
              Classes
            </p>
            <div className="mt-2 space-y-0.5">
              {activeClassrooms.map((cls) => {
                const isActiveClassroom = activeClassroomId === cls.id;

                return (
                  <div
                    key={cls.id}
                    className={`group relative flex w-full items-center justify-between rounded-control py-1 pl-3 pr-1.5 text-left transition-colors duration-120 md:py-2 ${
                      isActiveClassroom ? activeRow : idleRow
                    }`}
                  >
                    <Link
                      to={`/classrooms/${cls.id}`}
                      className="flex min-h-10 flex-1 cursor-pointer flex-col justify-center overflow-hidden md:block md:min-h-0"
                    >
                      <p className="flex items-center gap-2 text-[13px] font-medium">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/40"
                          style={{ backgroundColor: classColor(cls) }}
                        />
                        <span className="truncate">{cls.name}</span>
                      </p>
                      <p className="mt-0.5 truncate pl-4 text-[11px] text-sidebar-text/80">
                        {cls.subject_name}
                      </p>
                    </Link>

                    <button
                      // Touch screens have no hover: keep it visible below md.
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-control text-sidebar-text transition duration-120 hover:bg-white/10 hover:text-sidebar-text-active md:h-auto md:w-auto md:p-1.5 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                      onClick={(e) => {
                        e.preventDefault();
                        handleDeleteClassroom(cls.id);
                      }}
                      title="Delete classroom"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto border-t border-sidebar-border px-3 py-4">
        {sidebarOpen ? (
          <div className="space-y-3 cursor-help" title={storageTooltipMessage}>
            <p className="px-0.5 text-xs font-medium text-sidebar-text">
              Storage
            </p>
            <div className="space-y-2.5 px-0.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="whitespace-nowrap text-[11px] text-sidebar-text">
                    Paper images
                  </span>
                  <span className="whitespace-nowrap type-num text-[11px] font-medium text-sidebar-text-active">
                    {usage.scans.current}{" "}
                    <span className="font-normal text-sidebar-text">
                      / {formatLimit(usage.scans.limit)}
                    </span>
                  </span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-sidebar-indicator transition-all duration-500"
                    style={{ width: `${usage.scans.percent_used}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="whitespace-nowrap text-[11px] text-sidebar-text">
                    Grade records
                  </span>
                  <span className="whitespace-nowrap type-num text-[11px] font-medium text-sidebar-text-active">
                    {usage.records.current}{" "}
                    <span className="font-normal text-sidebar-text">
                      / {formatLimit(usage.records.limit)}
                    </span>
                  </span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-sidebar-indicator transition-all duration-500"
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
            <div className="grid h-8 w-8 place-items-center rounded-control bg-white/5 text-sidebar-text">
              <Database size={16} aria-hidden="true" />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
