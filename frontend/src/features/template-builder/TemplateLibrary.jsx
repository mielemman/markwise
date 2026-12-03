import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAppStore from "../../store/useAppStore";
import { generatePDF } from "../../utils/pdfGenerator";
import { templateApi } from "../../api/services/templateApi";
import PrimaryButton from "../../components/common/PrimaryButton";
import StatusDot from "../../components/common/StatusDot";
import ActionMenu from "../../components/common/ActionMenu";
import EmptyState from "../../components/common/EmptyState";
import HiddenCanvas from "./components/HiddenCanvas";
import { useConfirm } from "../../components/common/confirmContext";
import {
  ChevronRight,
  ListChecks,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";

export default function TemplateLibrary({
  templates,
  refreshClassroom,
  onStartCreate,
  onEdit,
}) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const selectedTemplateId = useAppStore((state) => state.selectedTemplateId);
  const setSelectedTemplateId = useAppStore(
    (state) => state.setSelectedTemplateId,
  );
  const [isDeleting, setIsDeleting] = useState(null);
  const [printingTemplate, setPrintingTemplate] = useState(null);
  const HIDDEN_CANVAS_ID = "library-hidden-print-canvas";

  useEffect(() => {
    let timeoutId;
    if (printingTemplate) {
      const checkAndPrint = () => {
        const canvasEl = document.getElementById(HIDDEN_CANVAS_ID);
        if (canvasEl) {
          timeoutId = setTimeout(async () => {
            try {
              await generatePDF(
                HIDDEN_CANVAS_ID,
                printingTemplate.layout?.type || "A4",
              );
            } catch {
              // Error toast handled globally by the Axios interceptor.
            } finally {
              setPrintingTemplate(null);
            }
          }, 300);
        } else {
          timeoutId = setTimeout(checkAndPrint, 50);
        }
      };
      checkAndPrint();
    }
    return () => clearTimeout(timeoutId);
  }, [printingTemplate]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    const confirmed = await confirm({
      title: "Delete this assessment?",
      message:
        "Its answer key and scan results are deleted too. This can't be undone.",
      confirmLabel: "Delete assessment",
      variant: "danger",
    });

    if (!confirmed) return;

    setIsDeleting(id);
    try {
      await templateApi.remove(id);
      if (selectedTemplateId === id) {
        setSelectedTemplateId(null);
      }
      await refreshClassroom();
    } catch {
      // Error toast handled globally by the Axios interceptor.
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <div className="relative space-y-5">
      {printingTemplate && (
        <HiddenCanvas template={printingTemplate} canvasId={HIDDEN_CANVAS_ID} />
      )}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="mt-1 text-xs text-stone-600">
            Each assessment has its own answer sheet and key.
          </p>
        </div>
        <PrimaryButton onClick={onStartCreate}>
          <Plus size={15} aria-hidden="true" /> New assessment
        </PrimaryButton>
      </div>

      {!templates || templates.length === 0 ? (
        <EmptyState
          title="No assessments yet"
          description="Design an answer sheet and set its key to start grading papers."
          action={
            <PrimaryButton onClick={onStartCreate}>
              <Plus size={15} aria-hidden="true" /> New assessment
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <div
              key={template.id}
              className={`flex min-h-44 cursor-pointer flex-col rounded-card border bg-white p-5 transition ${
                selectedTemplateId === template.id
                  ? "border-primary"
                  : "border-stone-200 hover:border-stone-400"
              }`}
              onClick={() => setSelectedTemplateId(template.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="type-caption text-stone-600">
                    {template.exam_type}
                  </p>
                  <h3 className="type-section-title mt-1 text-stone-900">
                    {template.name}
                  </h3>
                </div>
                <ActionMenu
                  className="-mr-2 -mt-1"
                  label={`Actions for ${template.name}`}
                  items={[
                    {
                      label: "Edit layout",
                      icon: Pencil,
                      onSelect: () => onEdit(template),
                    },
                    {
                      label:
                        printingTemplate?.id === template.id
                          ? "Printing..."
                          : "Print sheets",
                      icon: Printer,
                      disabled: printingTemplate?.id === template.id,
                      onSelect: () => setPrintingTemplate(template),
                    },
                    {
                      label:
                        isDeleting === template.id
                          ? "Deleting..."
                          : "Delete assessment",
                      icon: Trash2,
                      variant: "danger",
                      disabled: isDeleting === template.id,
                      onSelect: (e) => handleDelete(e, template.id),
                    },
                  ]}
                />
              </div>

              <div className="mt-3 flex items-center gap-1.5 type-caption text-stone-600">
                {template.answer_key?.length > 0 ? (
                  <>
                    <ListChecks
                      size={14}
                      className="text-stone-600"
                      aria-hidden="true"
                    />
                    {template.answer_key.length}{" "}
                    {template.answer_key.length === 1 ? "question" : "questions"}
                  </>
                ) : (
                  <StatusDot tone="warning">No answer key</StatusDot>
                )}
              </div>

              <div className="mt-auto flex items-center justify-end pt-5">
                <PrimaryButton
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(template.id.toString());
                  }}
                >
                  Open <ChevronRight size={14} aria-hidden="true" />
                </PrimaryButton>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
