import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import PrimaryButton from "../../components/common/PrimaryButton";
import Card from "../../components/common/Card";

export default function AnswerKeyGrid({
  template,
  refreshClassroom,
  onComplete,
  onBack,
}) {
  const [answers, setAnswers] = useState([]);
  const [status, setStatus] = useState({
    loading: false,
    message: "",
    error: false,
  });

  const choiceLabels = ["A", "B", "C", "D", "E", "F"];

  useEffect(() => {
    if (!template) return;
    const initialAnswers = template.answer_key?.length
      ? template.answer_key
      : Array(template.num_items).fill("");
    setAnswers(initialAnswers);
    setStatus({ loading: false, message: "", error: false });
  }, [template]);

  const handleBubbleClick = (itemIndex, choice) => {
    setAnswers((prev) => {
      const updated = [...prev];
      updated[itemIndex] = choice;
      return updated;
    });
  };

  const handleSave = async () => {
    const missingItems = answers
      .map((answer, index) => (answer === "" ? index + 1 : null))
      .filter(Boolean);

    if (missingItems.length > 0) {
      toast.error(
        `Please answer the following item(s):\n\n${missingItems.join(", ")}`,
      );
      return;
    }

    setStatus({ loading: true, message: "Saving answer key...", error: false });

    try {
      const { data: response } = await api.put(
        `/templates/${template.id}/answer_key`,
        { answer_key: answers },
      );

      if (response.requires_confirmation) {
        const shouldRegrade = window.confirm(
          `${response.scan_count} graded papers already exist.\n\n` +
            `Press OK to Save & Regrade.\n` +
            `Press Cancel to Save Only.`,
        );

        await api.put(`/templates/${template.id}/answer_key`, {
          answer_key: answers,
          confirmed: true,
          regrade: shouldRegrade,
        });
      }

      await refreshClassroom();
      setStatus({
        loading: false,
        message: "Answer Key saved successfully!",
        error: false,
      });

      if (onComplete) {
        setTimeout(() => {
          onComplete();
        }, 1000);
      }
    } catch (error) {
      setStatus({
        loading: false,
        message: error.response?.data?.detail ?? error.message,
        error: true,
      });
    }
  };

  if (!template) return null;

  const numColumns = 4;
  const numRows = Math.ceil(template.num_items / numColumns);

  return (
    <Card className="mt-5 p-4 md:p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          {/* 2. Add the Back Button here */}
          {onBack && (
            <button
              onClick={onBack}
              className="-ml-1 mb-1 flex h-10 items-center gap-1 px-1 text-xs font-medium text-stone-500 transition-colors hover:text-stone-800 md:mb-2 md:ml-0 md:h-auto md:px-0"
            >
              ← Back to Layout Editor
            </button>
          )}
          <h3 className="type-card-title text-stone-900">
            Answer Key Manager
          </h3>
          <p className="mt-0.5 text-xs text-stone-500">
            {template.num_items} items · {template.name}
          </p>
        </div>

        <PrimaryButton onClick={handleSave} disabled={status.loading}>
          {status.loading
            ? "Saving..."
            : onComplete
              ? "Finish & Save"
              : "Save key"}
        </PrimaryButton>
      </div>

      {status.message && (
        <div
          className={`mb-4 rounded-control px-3 py-2 text-xs font-medium ${
            status.error
              ? "bg-danger-subtle text-danger border border-danger-line"
              : "bg-success-subtle text-success-emphasis border border-success-line"
          }`}
        >
          {status.message}
        </div>
      )}

      <div
        // Below md: one item per row, full height (the inline grid rows and
        // 400px cap only apply from md up).
        className="grid auto-cols-max auto-flow-col gap-x-8 gap-y-3 overflow-x-auto rounded-control border border-stone-200 bg-stone-50 p-4 max-md:flex max-md:max-h-none! max-md:flex-col max-md:gap-2 max-md:p-3"
        style={{
          gridTemplateRows: `repeat(${numRows}, auto)`,
          maxHeight: "400px",
        }}
      >
        {answers.map((answer, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="w-5 text-right type-num text-xs font-semibold text-stone-600 max-md:w-7 max-md:text-sm">
              {index + 1}.
            </span>

            <div className="flex gap-1.5 max-md:gap-2">
              {choiceLabels.slice(0, template.num_choices).map((choice) => {
                const isSelected = answer === choice;
                return (
                  <div
                    key={choice}
                    onClick={() => handleBubbleClick(index, choice)}
                    className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-control border text-[10px] font-semibold transition-colors max-md:h-10 max-md:w-10 max-md:text-sm ${
                      isSelected
                        ? "border-primary bg-primary-subtle text-primary"
                        : "border-stone-200 bg-white text-stone-500 hover:border-primary/40 hover:bg-stone-50"
                    }`}
                  >
                    {choice}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
