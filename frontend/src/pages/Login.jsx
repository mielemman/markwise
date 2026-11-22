import { useState } from "react";
import Logo from "../components/common/Logo";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";

export default function Login() {
  const [mode, setMode] = useState("signin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 p-4 text-stone-900 sm:p-8">
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-slide { animation: fadeSlideIn 0.4s ease-out forwards; }
      `}</style>

      <div className="flex w-full max-w-[1080px] min-h-[640px] overflow-hidden rounded-card border border-stone-200 bg-white">
        {/* Brand panel: the sidebar navy with a faint answer-sheet bubble grid */}
        <div className="relative hidden w-[40%] shrink-0 flex-col bg-sidebar p-8 text-white md:flex lg:w-[45%] lg:p-12">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full stroke-sidebar-text opacity-[0.07]"
          >
            <defs>
              <pattern
                id="login-bubbles"
                width="28"
                height="26"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="14" cy="13" r="8" fill="none" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#login-bubbles)" />
          </svg>

          <div className="relative flex h-full flex-col justify-between">
            <Logo size={32} onDark />

            <p className="max-w-[340px] text-3xl font-semibold leading-tight tracking-[-0.02em] lg:text-4xl">
              Smarter Assessment, Simpler Grading.
            </p>

            <p className="text-xs text-white/70">© 2026 Markwise</p>
          </div>
        </div>

        {/* Right Panel - Form Container */}
        <div className="flex flex-1 flex-col items-center justify-center bg-white p-6 sm:p-12">
          <div className="w-full max-w-[380px] animate-fade-slide" key={mode}>
            <div className="mb-8 flex flex-col items-center gap-2 md:hidden">
              <Logo size={32} />
              <p className="type-caption text-stone-600">
                Smarter Assessment, Simpler Grading.
              </p>
            </div>

            <div className="mb-8 flex gap-6 border-b border-stone-200">
              <button
                onClick={() => setMode("signin")}
                className={`pb-3 text-sm font-semibold transition-all max-md:pt-2 ${
                  mode === "signin"
                    ? "border-b-2 border-primary text-stone-900"
                    : "text-stone-600 hover:text-stone-800"
                }`}
              >
                Sign in
              </button>
              <button
                onClick={() => setMode("register")}
                className={`pb-3 text-sm font-semibold transition-all max-md:pt-2 ${
                  mode === "register"
                    ? "border-b-2 border-primary text-stone-900"
                    : "text-stone-600 hover:text-stone-800"
                }`}
              >
                Create account
              </button>
            </div>

            <div className="animate-fade-slide" key={mode}>
              {mode === "signin" && <LoginForm />}
              {mode === "register" && <RegisterForm setMode={setMode} />}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
