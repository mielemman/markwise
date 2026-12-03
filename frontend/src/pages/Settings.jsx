import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../components/common/Panel";
import Input from "../components/common/Input";
import PrimaryButton from "../components/common/PrimaryButton";
import Button from "../components/common/Button";
import { useConfirm } from "../components/common/confirmContext";
import useAuthStore from "../store/useAuthStore";
import useAppStore from "../store/useAppStore";
import { changePassword, deleteAccount } from "../api/services/authApi";

export default function Settings() {
  const user = useAuthStore((s) => s.user);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const logout = useAuthStore((s) => s.logout);
  const confirm = useConfirm();
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast.error("Fill in all three password fields.");
    }

    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match.");
    }

    try {
      const result = await changePassword(currentPassword, newPassword);
      // Other sessions are signed out; this one continues with new tokens.
      if (result?.access_token) setAccessToken(result.access_token);

      toast.success("Password updated. Other devices were signed out.");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      // Error toast handled globally by the Axios interceptor.
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      return toast.error("Enter your password to delete your account.");
    }
    const confirmed = await confirm({
      title: "Delete your account?",
      message:
        "Your classes, student lists, grades and paper images are deleted permanently. This can't be undone.",
      confirmLabel: "Delete account",
      variant: "danger",
    });
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await deleteAccount(deletePassword);
      useAppStore.setState({ classrooms: [], hasFetchedClassrooms: false });
      logout();
      toast.success("Your account was deleted.");
    } catch {
      // Error toast handled globally by the Axios interceptor.
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-section px-page pb-12 pt-6 md:px-page-lg md:pt-8">
      <div>
        <h1 className="type-page-title text-stone-900">Settings</h1>
        <p className="mt-title type-body text-stone-600">
          Your account, password and data.
        </p>
      </div>

      <Panel
        title="Profile"
        description="Profile details can't be edited here."
      >
        <dl className="-my-2.5 max-w-md divide-y divide-stone-200">
          <div className="grid grid-cols-[6rem_1fr] gap-3 py-2.5 sm:grid-cols-[8rem_1fr]">
            <dt className="type-label text-stone-600">Username</dt>
            <dd className="type-body font-medium text-stone-900 break-words">
              {user?.full_name || "—"}
            </dd>
          </div>
          <div className="grid grid-cols-[6rem_1fr] gap-3 py-2.5 sm:grid-cols-[8rem_1fr]">
            <dt className="type-label text-stone-600">Email</dt>
            <dd className="type-body font-medium text-stone-900 break-all">
              {user?.email || "—"}
            </dd>
          </div>
        </dl>
      </Panel>
      <Panel
        title="Password"
        description="Change the password you sign in with."
      >
        <div className="max-w-md space-y-4">
          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              Current password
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
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-stone-600 hover:text-stone-800 md:right-3 md:h-auto md:w-auto"
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              New password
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
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-stone-600 hover:text-stone-800 md:right-3 md:h-auto md:w-auto"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              Confirm new password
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
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-stone-600 hover:text-stone-800 md:right-3 md:h-auto md:w-auto"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <PrimaryButton onClick={handleChangePassword}>
            Update password
          </PrimaryButton>
        </div>
      </Panel>

      <Panel
        title="Delete account"
        description="Permanently delete your account and everything in it."
      >
        <div className="max-w-md space-y-4">
          <p className="type-body text-stone-600">
            This deletes your classes, student lists, assessments, grades and
            every stored paper image. Export any gradebooks you need first.
          </p>
          <label className="block">
            <span className="mb-field block type-label text-stone-700">
              Password
            </span>
            <Input
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
            />
          </label>
          <Button
            variant="danger"
            loading={isDeleting}
            onClick={handleDeleteAccount}
          >
            Delete account
          </Button>
        </div>
      </Panel>
    </div>
  );
}
