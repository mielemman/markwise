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
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h3 className="type-card-title text-stone-900">Upload answer sheets</h3>
          <p className="mt-0.5 text-xs text-stone-500">
            Upload photos of completed answer sheets.
          </p>
        </div>
        <Camera size={18} className="text-primary" />
      </div>

      {/* NEW: Quota Exceeded Warning Banner */}
      {quotaExceeded && (
        <div className="mb-3 flex items-center gap-2 rounded-control border border-danger-line bg-danger-subtle p-3 text-xs text-danger-emphasis">
          <AlertTriangle size={16} className="text-danger shrink-0" />
          <span>
            <strong>Storage Limit Reached:</strong> You have hit your maximum
            scan quota. Please bulk delete old images or records to continue
            scanning.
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
        className={`flex min-h-[14rem] w-full flex-col items-center justify-center rounded-control border border-dashed px-5 text-center transition ${
          quotaExceeded
            ? "border-danger-line bg-danger-subtle/20 cursor-not-allowed opacity-75"
            : dragActive
              ? "border-primary/60 bg-primary-subtle/50"
              : "border-stone-300 bg-stone-50"
        } ${
          !quotaExceeded && selectedTemplateId
            ? !previewUrl
              ? "cursor-pointer hover:border-primary/40 hover:bg-primary-subtle/30"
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
              Scanning disabled due to quota limits
            </p>
            <p className="mt-1 text-xs text-danger">
              Head over to the Gradebook tab to free up storage space.
            </p>
          </>
        ) : !previewUrl ? (
          <>
            <Upload size={20} className="mb-2 text-primary" />
            <p className="text-sm font-medium text-stone-800">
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
              <p className="mt-1 text-xs text-stone-500">
                Image files (JPG, PNG) · select several to grade a batch
              </p>
            )}
          </>
        ) : (
          <div className="w-full" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="type-label font-semibold text-stone-700">Preview</h4>
              <button
                type="button"
                className="-mr-2 inline-flex h-10 items-center rounded-control px-2 text-xs text-stone-500 hover:text-stone-700 hover:underline md:mr-0 md:h-auto md:px-0 md:text-stone-400"
                onClick={() => fileInputRef.current?.click()}
              >
                Change file
              </button>
            </div>

            <img
              src={previewUrl}
              alt="Exam Preview"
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
              {status.loading ? "Processing..." : "Grade Test"}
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
