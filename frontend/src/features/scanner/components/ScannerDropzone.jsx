import { useRef } from "react";
import PrimaryButton from "../../../components/common/PrimaryButton";
import SecondaryButton from "../../../components/common/SecondaryButton";
import { Upload, Camera, AlertTriangle, ImagePlus } from "lucide-react";

export default function ScannerDropzone({
  selectedTemplateId,
  dragActive,
  previewUrl,
  status,
  fileInputRef,
  handleDrag,
  handleDrop,
  handleChange,
  handleGradeSubmission,
  quotaExceeded = false, // NEW: Quota check prop
}) {
  // Phones: a second picker that opens the rear camera directly. It feeds
  // the same handleChange as the regular picker (which still offers the
  // camera, gallery and multi-select through the OS chooser).
  const cameraInputRef = useRef(null);
  const canPick = !quotaExceeded && !!selectedTemplateId;

  return (
    <>
      {/* NEW: Quota Exceeded Warning Banner */}
      {quotaExceeded && (
        <div className="mb-3 flex items-center gap-2 rounded-control border border-danger-line bg-danger-subtle p-3 text-xs text-danger-emphasis">
          <AlertTriangle size={16} className="text-danger shrink-0" />
          <span>
            <strong>Storage limit reached.</strong> Delete old paper images or
            records in a gradebook to grade more papers.
          </span>
        </div>
      )}

      <div
        onDragEnter={!quotaExceeded ? handleDrag : undefined}
        onDragLeave={!quotaExceeded ? handleDrag : undefined}
        onDragOver={!quotaExceeded ? handleDrag : undefined}
        onDrop={!quotaExceeded ? handleDrop : undefined}
        onClick={() => {
          if (!quotaExceeded && selectedTemplateId && !previewUrl) {
            fileInputRef.current?.click();
          }
        }}
        // Solid light fill with a 1px border; dragging files over it turns
        // the border cobalt with a subtle cobalt fill.
        className={`flex min-h-[18rem] w-full flex-col items-center justify-center rounded-card border px-5 py-8 text-center transition-colors duration-120 ${
          quotaExceeded
            ? "border-danger-line bg-danger-subtle cursor-not-allowed opacity-75"
            : dragActive
              ? "border-primary bg-primary-subtle"
              : "border-stone-300 bg-stone-50"
        } ${
          !quotaExceeded && selectedTemplateId
            ? !previewUrl
              ? dragActive
                ? "cursor-copy"
                : "cursor-pointer hover:border-stone-400 hover:bg-stone-100"
              : ""
            : "pointer-events-none cursor-not-allowed opacity-50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleChange}
          disabled={quotaExceeded}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onClick={(e) => {
            // Allow re-taking after a reset.
            e.currentTarget.value = "";
          }}
          onChange={handleChange}
          disabled={quotaExceeded}
          className="hidden"
        />

        {quotaExceeded ? (
          <>
            <AlertTriangle size={24} className="mb-2 text-danger" />
            <p className="text-sm font-semibold text-danger-strong">
              Grading is off: storage limit reached
            </p>
            <p className="mt-1 text-xs text-danger">
              Delete paper images in a gradebook to free space.
            </p>
          </>
        ) : !previewUrl ? (
          <>
            <Upload size={24} aria-hidden="true" className="mb-3 text-primary" />
            <p className="text-sm font-semibold text-stone-900">
              {selectedTemplateId ? (
                <>
                  <span className="md:hidden">Tap to choose photos</span>
                  <span className="hidden md:inline">
                    Drop papers here or choose files
                  </span>
                </>
              ) : (
                "No assessment selected"
              )}
            </p>
            {selectedTemplateId && (
              <>
                <p className="mt-1 text-[13px] text-stone-600">
                  Image files (JPG, PNG) · select several to grade a batch
                </p>
                {/* Keyboard-reachable way to open the same file picker. */}
                <SecondaryButton
                  className="mt-4 max-md:hidden"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  <ImagePlus size={15} aria-hidden="true" /> Choose files
                </SecondaryButton>
              </>
            )}
          </>
        ) : (
          <div className="w-full" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="type-label font-semibold text-stone-700">Preview</h4>
              <button
                type="button"
                className="-mr-2 inline-flex h-10 items-center rounded-control px-2 text-xs text-stone-600 hover:text-stone-700 hover:underline md:mr-0 md:h-auto md:px-0 md:text-stone-600"
                onClick={() => fileInputRef.current?.click()}
              >
                Change file
              </button>
            </div>

            <img
              src={previewUrl}
              alt="Answer sheet preview"
              className="mb-4 max-h-[60dvh] w-full rounded-control border border-stone-200 bg-white object-contain md:max-h-[300px]"
            />

            <PrimaryButton
              fullWidth
              onClick={(e) => {
                e.stopPropagation();
                handleGradeSubmission();
              }}
              disabled={status.loading}
            >
              {status.loading ? "Grading…" : "Grade papers"}
            </PrimaryButton>
          </div>
        )}
      </div>

      {canPick && !previewUrl && (
        <div className="mt-3 grid grid-cols-2 gap-2 md:hidden">
          <PrimaryButton onClick={() => cameraInputRef.current?.click()}>
            <Camera size={15} aria-hidden="true" /> Take photo
          </PrimaryButton>
          <SecondaryButton onClick={() => fileInputRef.current?.click()}>
            <ImagePlus size={15} aria-hidden="true" /> Choose photos
          </SecondaryButton>
        </div>
      )}
    </>
  );
}
