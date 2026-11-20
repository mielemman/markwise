import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import Card from "../components/common/Card";
import Input from "../components/common/Input";
import PrimaryButton from "../components/common/PrimaryButton";
import useAuthStore from "../store/useAuthStore";
import { changePassword } from "../api/services/authApi";

export default function Settings() {
  const user = useAuthStore((s) => s.user);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast.error("Please complete all password fields.");
    }

    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match.");
    }

    try {
      await changePassword(currentPassword, newPassword);

      toast.success("Password updated successfully.");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Unable to update password.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-section px-page pb-12 pt-6 md:px-page-lg md:pt-8">
      <div>
        <h1 className="type-page-title text-stone-900">Workspace Settings</h1>
        <p className="mt-title type-body text-stone-500">
          Manage your account profile and application preferences.
        </p>
      </div>

      <Card className="p-4 sm:p-6">
        <h3 className="type-card-title mb-4 text-stone-900 border-b border-stone-100 pb-2">
          Profile Details
        </h3>

        <dl className="max-w-md divide-y divide-stone-100">
          <div className="grid grid-cols-[6rem_1fr] gap-3 py-2.5 sm:grid-cols-[8rem_1fr]">
            <dt className="type-label text-stone-500">Username</dt>
            <dd className="type-body font-medium text-stone-900 break-words">
              {user?.full_name || "—"}
            </dd>
          </div>
          <div className="grid grid-cols-[6rem_1fr] gap-3 py-2.5 sm:grid-cols-[8rem_1fr]">
            <dt className="type-label text-stone-500">Email</dt>
            <dd className="type-body font-medium text-stone-900 break-all">
              {user?.email || "—"}
            </dd>
          </div>
        </dl>
        <p className="mt-3 type-caption text-stone-500">
          Profile details can't be edited here.
        </p>
      </Card>
      <Card className="p-4 sm:p-6">
        <h3 className="type-card-title mb-4 border-b border-stone-100 pb-2 text-stone-900">
          Security
        </h3>

        <div className="max-w-md space-y-4">
          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              Current Password
            </span>

            <div className="relative">
              <Input
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pr-10"
              />

              <button
                type="button"
                aria-label={
                  showCurrentPassword ? "Hide password" : "Show password"
                }
                onClick={() => setShowCurrentPassword((v) => !v)}
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-stone-400 hover:text-stone-600 md:right-3 md:h-auto md:w-auto"
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              New Password
            </span>

            <div className="relative">
              <Input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-10"
              />

              <button
                type="button"
                aria-label={showNewPassword ? "Hide password" : "Show password"}
                onClick={() => setShowNewPassword((v) => !v)}
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-stone-400 hover:text-stone-600 md:right-3 md:h-auto md:w-auto"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              Confirm New Password
            </span>

            <div className="relative">
              <Input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pr-10"
              />

              <button
                type="button"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-stone-400 hover:text-stone-600 md:right-3 md:h-auto md:w-auto"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <PrimaryButton onClick={handleChangePassword}>
            Update Password
          </PrimaryButton>
        </div>
      </Card>
    </div>
  );
}
