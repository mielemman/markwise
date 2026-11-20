import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import toast from "react-hot-toast";
import { refresh, me } from "./api/services/authApi";
import useAuthStore from "./store/useAuthStore";
import useAppStore from "./store/useAppStore";
import { classroomApi } from "./api/services/classroomApi";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useConfirm } from "./components/common/confirmContext";
import useMediaQuery, { MD_UP } from "./lib/useMediaQuery";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import Workspace from "./components/layout/Workspace";
import CreateClassroom from "./features/classroom/CreateClassroom";
import Settings from "./pages/Settings";
import Help from "./pages/Help";

function AuthenticatedApp() {
  const logout = useAuthStore((s) => s.logout);

  const {
    classrooms,
    fetchClassrooms,
    addClassroom,
    removeClassroom,
    updateClassroomInStore,
  } = useAppStore();

  const navigate = useNavigate();
  const location = useLocation();
  const confirm = useConfirm();

  const [quotaRefreshTrigger, setQuotaRefreshTrigger] = useState(0);
  const triggerQuotaRefresh = () => setQuotaRefreshTrigger((prev) => prev + 1);
  // Desktop: sidebar expanded vs. collapsed. Mobile (< md): off-canvas
  // drawer, closed by default and after every navigation.
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isDesktop = useMediaQuery(MD_UP);
  const drawerOpen = !isDesktop && mobileNavOpen;

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const toggleNav = () => {
    if (isDesktop) setSidebarOpen((open) => !open);
    else setMobileNavOpen((open) => !open);
  };

  const pathParts = location.pathname.split("/");
  const activeClassroomId =
    pathParts[1] === "classrooms" && pathParts[2] !== "new"
      ? parseInt(pathParts[2])
      : null;
  const activeClassroom =
    classrooms.find((c) => c.id === activeClassroomId) || null;

  const [newClassData, setNewClassData] = useState({
    name: "",
    subject_name: "",
    academic_term: "",
  });

  useEffect(() => {
    fetchClassrooms();
  }, [fetchClassrooms]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    try {
      const data = await classroomApi.create(newClassData);
      addClassroom(data);
      setNewClassData({ name: "", subject_name: "", academic_term: "" });
      toast.success("Classroom created successfully!");
      navigate(`/classrooms/${data.id}`);
    } catch {
      // Error toast handled globally by Axios interceptor.
    }
  };

  const handleDeleteClassroom = async (classroomId) => {
    const confirmed = await confirm({
      title: "Delete this classroom?",
      message:
        "This will permanently delete all assessments, scans, and students.",
      confirmLabel: "Delete classroom",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await classroomApi.remove(classroomId);
      removeClassroom(classroomId);
      toast.success("Classroom deleted.");
      if (activeClassroomId === classroomId) {
        navigate("/");
      }
    } catch (err) {}
  };

  const refreshClassroom = async (id = activeClassroomId) => {
    if (!id) return;
    try {
      const data = await classroomApi.getById(id);
      updateClassroomInStore(data);
    } catch {
      // Error toast handled globally by Axios interceptor.
    }
  };

  return (
    <div className="flex min-h-dvh w-full bg-stone-50 text-stone-900 md:h-screen md:overflow-hidden">
      {drawerOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <Sidebar
        sidebarOpen={sidebarOpen}
        isDesktop={isDesktop}
        mobileOpen={drawerOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        activeClassroomId={activeClassroomId}
        classrooms={classrooms}
        handleDeleteClassroom={handleDeleteClassroom}
        refreshTrigger={quotaRefreshTrigger}
      />
      <div className="flex min-w-0 flex-1 flex-col md:overflow-hidden">
        <Header
          navExpanded={isDesktop ? sidebarOpen : drawerOpen}
          onToggleNav={toggleNav}
          classroom={activeClassroom}
          onLogout={logout}
        />
        <main className="flex-1 bg-stone-50 md:overflow-y-auto">
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  classrooms={classrooms}
                  handleDeleteClassroom={handleDeleteClassroom}
                />
              }
            />
            <Route
              path="/classrooms/new"
              element={
                <CreateClassroom
                  newClassData={newClassData}
                  setNewClassData={setNewClassData}
                  handleCreateClass={handleCreateClass}
                  onCancel={() => navigate("/")}
                />
              }
            />
            <Route
              path="/classrooms/:classroomId/*"
              element={
                <Workspace
                  activeClassroom={activeClassroom}
                  refreshClassroom={refreshClassroom}
                  onQuotaChange={triggerQuotaRefresh}
                />
              }
            />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-stone-50"
    >
      <div className="flex items-center gap-2.5">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-white">
          <CheckCircle2 size={18} />
        </div>
        <span className="text-lg font-semibold text-stone-900">Markwise</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-stone-500">
        <Loader2 size={14} className="animate-spin" />
        Loading your workspace…
      </div>
    </div>
  );
}

export default function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = await refresh();
        setAccessToken(token.access_token);
        const user = await me();
        setUser(user);
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, [logout, setAccessToken, setUser]);

  if (loading) return <AppLoading />;

  return isAuthenticated ? <AuthenticatedApp /> : <Login />;
}
