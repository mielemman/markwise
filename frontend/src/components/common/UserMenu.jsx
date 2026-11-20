import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Settings, LogOut } from "lucide-react";
import { logout as logoutApi } from "../../api/services/authApi";
import useAuthStore from "../../store/useAuthStore";

export default function UserMenu() {
  const [open, setOpen] = useState(false);
  const logoutStore = useAuthStore((state) => state.logout);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutApi();
    } finally {
      logoutStore();
    }
  };

  return (
    <div ref={ref} className="relative">
      {/* 40px hit area around the 28px avatar. */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        className="-m-1.5 grid h-10 w-10 place-items-center rounded-full"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-white">
          <GraduationCap size={14} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-40 w-44 overflow-hidden rounded-control border border-stone-200 bg-white py-1 shadow-lg">
          <button className="flex w-full items-center gap-2 px-3 py-3 text-left text-xs text-stone-700 hover:bg-stone-50 md:py-2">
            <GraduationCap size={14} /> Profile
          </button>

          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-3 py-3 text-left text-xs text-stone-700 hover:bg-stone-50 md:py-2"
          >
            <Settings size={14} /> Settings
          </Link>

          <div className="my-1 border-t border-stone-100" />

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 px-3 py-3 text-left text-xs text-stone-700 hover:bg-stone-50 md:py-2"
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
