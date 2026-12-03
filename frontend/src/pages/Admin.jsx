import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import Panel from "../components/common/Panel";
import Button from "../components/common/Button";
import StatCard, { StatStrip } from "../components/common/StatCard";
import StatusDot from "../components/common/StatusDot";
import LoadingState from "../components/common/LoadingState";
import { useConfirm } from "../components/common/confirmContext";
import {
  tableClass,
  thClass,
  tbodyClass,
  trClass,
  tdClass,
  numClass,
  cardListClass,
  cardItemClass,
} from "../components/common/table";
import useAuthStore from "../store/useAuthStore";
import { adminApi } from "../api/services/adminApi";

function formatDate(value) {
  if (!value) return "Never";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function UserActions({ user, busy, onToggleActive, onToggleRole, isSelf }) {
  if (isSelf) {
    return <span className="text-xs text-stone-500">You</span>;
  }
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => onToggleRole(user)}
      >
        {user.role === "admin" ? "Remove admin" : "Make admin"}
      </Button>
      <Button
        size="sm"
        variant={user.is_active ? "danger" : "secondary"}
        disabled={busy}
        onClick={() => onToggleActive(user)}
      >
        {user.is_active ? "Deactivate" : "Activate"}
      </Button>
    </div>
  );
}

export default function Admin() {
  const currentUser = useAuthStore((s) => s.user);
  const confirm = useConfirm();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([adminApi.getStats(), adminApi.getUsers()])
      .then(([statsData, usersData]) => {
        if (cancelled) return;
        setStats(statsData);
        setUsers(usersData);
      })
      .catch(() => {
        // Error toast handled globally by the Axios interceptor.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applyUpdate = async (user, changes, successMessage) => {
    setBusyId(user.id);
    try {
      const updated = await adminApi.updateUser(user.id, changes);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      const statsData = await adminApi.getStats();
      setStats(statsData);
      toast.success(successMessage);
    } catch {
      // Error toast handled globally by the Axios interceptor.
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (user) => {
    if (user.is_active) {
      const confirmed = await confirm({
        title: "Deactivate this account?",
        message: `${user.full_name} is signed out everywhere and can't sign in until the account is activated again. Their data is kept.`,
        confirmLabel: "Deactivate",
        variant: "danger",
      });
      if (!confirmed) return;
    }
    applyUpdate(
      user,
      { is_active: !user.is_active },
      user.is_active ? "Account deactivated." : "Account activated.",
    );
  };

  const handleToggleRole = async (user) => {
    const makeAdmin = user.role !== "admin";
    const confirmed = await confirm({
      title: makeAdmin ? "Make this user an admin?" : "Remove admin access?",
      message: makeAdmin
        ? `${user.full_name} will be able to manage every account.`
        : `${user.full_name} goes back to a regular professor account.`,
      confirmLabel: makeAdmin ? "Make admin" : "Remove admin",
    });
    if (!confirmed) return;
    applyUpdate(
      user,
      { role: makeAdmin ? "admin" : "professor" },
      makeAdmin ? "Admin access granted." : "Admin access removed.",
    );
  };

  if (loading) return <LoadingState label="Loading accounts…" />;

  return (
    <div className="mx-auto max-w-6xl space-y-section px-page pb-12 pt-6 md:px-page-lg md:pt-8">
      <div>
        <h1 className="type-page-title text-stone-900">Administration</h1>
        <p className="mt-title type-body text-stone-600">
          Manage accounts. Admins see account details and usage counts, never
          other users&apos; classes, students or grades.
        </p>
      </div>

      {stats && (
        <StatStrip className="lg:grid-cols-5">
          <StatCard
            title="Accounts"
            value={stats.users}
            subtitle={`${stats.active_users} active`}
          />
          <StatCard title="Admins" value={stats.admins} />
          <StatCard title="Classes" value={stats.classrooms} />
          <StatCard title="Graded papers" value={stats.scans} />
          <StatCard title="Paper images" value={stats.images} />
        </StatStrip>
      )}

      <Panel
        flush
        title="Accounts"
        description={`${users.length} registered`}
      >
        <table className={`${tableClass} hidden md:table`}>
          <thead>
            <tr>
              <th className={`${thClass} w-[30%]`}>Name</th>
              <th className={`${thClass} w-[11%]`}>Role</th>
              <th className={`${thClass} w-[11%]`}>Status</th>
              <th className={`${thClass} w-[8%] ${numClass}`}>Classes</th>
              <th className={`${thClass} w-[8%] ${numClass}`}>Papers</th>
              <th className={`${thClass} w-[12%]`}>Last sign-in</th>
              <th className={`${thClass} w-[20%] text-right`}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={tbodyClass}>
            {users.map((user) => (
              <tr key={user.id} className={trClass}>
                <td className={tdClass}>
                  <div className="truncate font-medium text-stone-900">
                    {user.full_name}
                  </div>
                  <div className="truncate text-xs text-stone-600">
                    {user.email}
                  </div>
                </td>
                <td className={tdClass}>
                  {user.role === "admin" ? "Admin" : "Professor"}
                </td>
                <td className={tdClass}>
                  <StatusDot tone={user.is_active ? "success" : "neutral"}>
                    {user.is_active ? "Active" : "Deactivated"}
                  </StatusDot>
                </td>
                <td className={`${tdClass} ${numClass}`}>
                  {user.classroom_count}
                </td>
                <td className={`${tdClass} ${numClass}`}>{user.scan_count}</td>
                <td className={`${tdClass} text-stone-600`}>
                  {formatDate(user.last_login_at)}
                </td>
                <td className={tdClass}>
                  <UserActions
                    user={user}
                    isSelf={user.id === currentUser?.id}
                    busy={busyId === user.id}
                    onToggleActive={handleToggleActive}
                    onToggleRole={handleToggleRole}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className={cardListClass}>
          {users.map((user) => (
            <li key={user.id} className={cardItemClass}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-medium text-stone-900">
                    {user.full_name}
                  </div>
                  <div className="truncate text-xs text-stone-600">
                    {user.email}
                  </div>
                </div>
                <StatusDot tone={user.is_active ? "success" : "neutral"}>
                  {user.is_active ? "Active" : "Deactivated"}
                </StatusDot>
              </div>
              <p className="mt-1 text-xs text-stone-600">
                {user.role === "admin" ? "Admin" : "Professor"} ·{" "}
                {user.classroom_count} classes · {user.scan_count} papers ·
                Last sign-in {formatDate(user.last_login_at)}
              </p>
              <div className="mt-2">
                <UserActions
                  user={user}
                  isSelf={user.id === currentUser?.id}
                  busy={busyId === user.id}
                  onToggleActive={handleToggleActive}
                  onToggleRole={handleToggleRole}
                />
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
