export default function StatusBanner({ status }) {
  if (!status.message) {
    return null;
  }

  return (
    <div
      className={`mt-4 flex items-center justify-center rounded-control border px-3 py-2 text-xs font-medium ${
        status.error
          ? "border-danger-line bg-danger-subtle text-danger-emphasis"
          : "border-success-line bg-success-subtle text-success-emphasis"
      }`}
    >
      {status.message}
    </div>
  );
}
