import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  Routes,
  Route,
  useNavigate,
  Navigate,
  useParams,
} from "react-router-dom";
import AssessmentWorkspace from "../../features/assessment/AssessmentWorkspace";
import TemplateBuilder from "../../features/template-builder/TemplateBuilder";
import TemplateLibrary from "../../features/template-builder/TemplateLibrary";
import AnswerKeyGrid from "../../features/template-builder/AnswerKeyGrid";
import RosterManager from "../../features/template-builder/RosterManager";
import ClassroomOverview from "../../features/classroom/ClassroomOverview";
import SemesterGradebook from "../../features/classroom/SemesterGradebook";
import ScannerView from "../../features/scanner/ScannerView";
import useAppStore from "../../store/useAppStore";
import { templateApi } from "../../api/services/templateApi";
import { getStorageUsage } from "../../api/services/storageApi";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Monitor,
  XCircle,
} from "lucide-react";
import PrimaryButton from "../../components/common/PrimaryButton";
import SecondaryButton from "../../components/common/SecondaryButton";
import Modal from "../../components/common/Modal";
import FormField from "../../components/common/FormField";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import { useConfirm } from "../../components/common/confirmContext";
import LoadingState from "../../components/common/LoadingState";

export default function Workspace({
  activeClassroom,
  refreshClassroom,
  onQuotaChange,
}) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const selectedTemplateId = useAppStore((state) => state.selectedTemplateId);
  const draftTemplate = useAppStore((state) => state.draftTemplate);

  // WIZARD STATES
  const [isSaving, setIsSaving] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [newlySavedTemplate, setNewlySavedTemplate] = useState(null);

  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [examName, setExamName] = useState("");
  const [examType, setExamType] = useState("Quiz");

  const [storageUsage, setStorageUsage] = useState(null);
  // Below md the layout designer is hidden behind a notice until the user
  // chooses to continue; it stays mounted either way.
  const [showBuilderOnMobile, setShowBuilderOnMobile] = useState(false);

  const fetchUsage = async () => {
    try {
      const data = await getStorageUsage();
      setStorageUsage(data.scans);
    } catch {
      // Error toast handled globally by Axios interceptor.
    }
  };

  useEffect(() => {
    fetchUsage();
  }, []);

  const handleQuotaChange = () => {
    fetchUsage();
    if (onQuotaChange) onQuotaChange();
  };

  useEffect(() => {
    if (activeClassroom && activeClassroom.exams === undefined) {
      refreshClassroom(activeClassroom.id);
    }
  }, [activeClassroom?.id]);

  if (!activeClassroom || activeClassroom.exams === undefined) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-stone-50">
        <LoadingState label="Loading classroom..." />
      </div>
    );
  }

  const handleSaveBlueprint = async (blueprint) => {
    setIsSaving(true);
    try {
      let maxQuestions = 0;
      let maxChoices = 0;

      blueprint.elements.forEach((el) => {
        if (el.type === "question_block") {
          if (el.end_q > maxQuestions) maxQuestions = el.end_q;
          if (el.choices > maxChoices) maxChoices = el.choices;
        }
      });

      const payload = {
        name: draftTemplate?.name || "Untitled Assessment",
        examType: draftTemplate?.examType || "Quiz",
        numItems: maxQuestions,
        numChoices: maxChoices,
        layout_data: blueprint,
        classroom_id: activeClassroom.id,
      };

      let savedTemplate;

      if (selectedTemplateId) {
        savedTemplate = await templateApi.update(selectedTemplateId, payload);
      } else {
        savedTemplate = await templateApi.create(payload);
        useAppStore.getState().setSelectedTemplateId(savedTemplate.id);
      }

      useAppStore.getState().updateDraftTemplate({
        name: payload.name,
        examType: payload.examType,
        numItems: maxQuestions,
        numChoices: maxChoices,
        layout_data: blueprint,
      });

      await refreshClassroom();

      setNewlySavedTemplate(savedTemplate);
      setWizardStep(2);
    } catch (error) {
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenSettingsModal = () => {
    setExamName("");
    setExamType("Quiz");
    setShowSettingsModal(true);
  };

  const handleConfirmSettings = () => {
    useAppStore.getState().setSelectedTemplateId(null);
    useAppStore.getState().updateDraftTemplate({
      name: examName || "Untitled Assessment",
      examType: examType,
      layout_data: null,
    });
    setShowSettingsModal(false);
    setWizardStep(1);
    navigate(`/classrooms/${activeClassroom.id}/templates/builder`);
  };

  const handleWizardComplete = () => {
    setWizardStep(1);
    setNewlySavedTemplate(null);
    useAppStore.getState().setSelectedTemplateId(null);
    navigate(`/classrooms/${activeClassroom.id}/templates`);
  };

  const handleCancelWizard = async () => {
    if (wizardStep === 2) {
      // Dismissing (Escape/backdrop) resolves false = keep, matching the
      // old window.confirm Cancel.
      const confirmDelete = await confirm({
        title: "Delete unfinished template?",
        message:
          "Your layout is already saved. Delete this unfinished template permanently, or keep it in your library?",
        confirmLabel: "Delete template",
        cancelLabel: "Keep in library",
        variant: "danger",
      });

      if (!confirmDelete) {
        setWizardStep(1);
        setNewlySavedTemplate(null);
        useAppStore.getState().setSelectedTemplateId(null);
        navigate(`/classrooms/${activeClassroom.id}/templates`);
        return;
      }

      try {
        const targetId = newlySavedTemplate?.id || selectedTemplateId;
        await templateApi.remove(targetId);
        await refreshClassroom();
      } catch (error) {
        return;
      }
    }

    setWizardStep(1);
    setNewlySavedTemplate(null);
    useAppStore.getState().setSelectedTemplateId(null);
    navigate(`/classrooms/${activeClassroom.id}/templates`);
  };

  const AssessmentWrapper = () => {
    const { templateId } = useParams();
    const template = activeClassroom?.exams?.find(
      (t) => t.id === parseInt(templateId),
    );

    if (!template) return <Navigate to="../" replace />;

    return (
      <AssessmentWorkspace
        classroom={activeClassroom}
        template={template}
        onBack={() => navigate(`/classrooms/${activeClassroom.id}/templates`)}
        onQuotaChange={handleQuotaChange}
      />
    );
  };

  return (
    <main className="flex-1 overflow-y-auto bg-stone-50 p-page md:p-page-lg relative">
      {storageUsage && storageUsage.percent_used >= 90 && (
        <div
          className={`mb-section flex items-center gap-3 rounded-card border p-4 text-sm font-medium shadow-sm transition-all ${
            storageUsage.percent_used >= 100
              ? "border-danger-line bg-danger-subtle text-danger-strong"
              : "border-warning-line bg-warning-subtle text-warning-strong"
          }`}
        >
          <div className="shrink-0">
            {storageUsage.percent_used >= 100 ? (
              <XCircle size={20} className="text-danger" />
            ) : (
              <AlertTriangle size={20} className="text-warning" />
            )}
          </div>
          <div className="flex-1">
            {storageUsage.percent_used >= 100
              ? "Scan limit reached. You cannot process any more papers until you free up space."
              : `You are approaching your scan limit (${storageUsage.percent_used}% used). Please free up space soon.`}
          </div>
        </div>
      )}

      {/* EXAM SETTINGS POPUP MODAL */}
      <Modal
        open={showSettingsModal}
        title="Assessment Settings"
        onClose={() => setShowSettingsModal(false)}
        showClose={false}
        width="448px"
        footer={
          <>
            <SecondaryButton onClick={() => setShowSettingsModal(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton onClick={handleConfirmSettings}>
              Open Builder
            </PrimaryButton>
          </>
        }
      >
        <FormField label="Assessment Name">
          <Input
            placeholder="e.g. Midterm Exam"
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
          />
        </FormField>
        <FormField label="Exam Type">
          <Select
            value={examType}
            onChange={(e) => setExamType(e.target.value)}
          >
            <option value="Quiz">Quiz</option>
            <option value="Exam">Exam</option>
            <option value="Midterm">Midterm</option>
            <option value="Final">Final</option>
          </Select>
        </FormField>
      </Modal>

      <Routes>
        <Route
          path="/"
          element={<ClassroomOverview classroom={activeClassroom} />}
        />

        <Route
          path="roster"
          element={
            <div className="flex flex-col gap-5">
              <RosterManager
                classroomId={activeClassroom.id}
                onRosterChange={() => refreshClassroom(activeClassroom.id)}
              />
            </div>
          }
        />

        <Route
          path="gradebook"
          element={<SemesterGradebook classroomId={activeClassroom.id} />}
        />

        <Route
          path="scanner"
          element={
            <ScannerView
              templates={activeClassroom.exams || []}
              onQuotaChange={handleQuotaChange}
              quotaExceeded={storageUsage?.percent_used >= 100}
            />
          }
        />

        <Route
          path="templates"
          element={
            <TemplateLibrary
              templates={activeClassroom.exams || []}
              refreshClassroom={refreshClassroom}
              onStartCreate={handleOpenSettingsModal}
              onEdit={(template) => {
                useAppStore.getState().setSelectedTemplateId(template.id);
                useAppStore.getState().updateDraftTemplate({
                  name: template.name,
                  examType: template.exam_type,
                  numItems: template.num_items,
                  numChoices: template.num_choices,
                  layout_data: template.layout_data,
                });
                setWizardStep(1);
                navigate(`/classrooms/${activeClassroom.id}/templates/builder`);
              }}
            />
          }
        />

        <Route
          path="templates/builder"
          element={
            <div className="flex flex-col gap-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
                  <h2 className="type-section-title min-w-0 break-words text-stone-900">
                    {draftTemplate?.name || "Untitled Assessment"}
                  </h2>
                  <div className="flex items-center gap-2 text-sm">
                    <span
                      className={`flex items-center gap-1 whitespace-nowrap ${wizardStep >= 1 ? "text-primary font-semibold" : "text-stone-400"}`}
                    >
                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center text-xs text-white ${wizardStep >= 1 ? "bg-primary" : "bg-stone-300"}`}
                      >
                        1
                      </div>
                      Design Layout
                    </span>
                    <div className="h-px w-4 shrink-0 bg-stone-300 sm:w-8"></div>
                    <span
                      className={`flex items-center gap-1 whitespace-nowrap ${wizardStep >= 2 ? "text-primary font-semibold" : "text-stone-400"}`}
                    >
                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center text-xs text-white ${wizardStep >= 2 ? "bg-primary" : "bg-stone-300"}`}
                      >
                        2
                      </div>
                      Answer Key
                    </span>
                  </div>
                </div>

                <button
                  className="-mx-2 inline-flex h-10 items-center gap-1 rounded-control px-2 text-xs font-medium text-stone-500 transition-colors hover:text-danger md:mx-0 md:h-auto md:px-0"
                  onClick={handleCancelWizard}
                  disabled={isSaving}
                >
                  {wizardStep === 1 ? "Cancel & Exit" : "Cancel Setup"}
                </button>
              </div>

              {wizardStep === 1 && !showBuilderOnMobile && (
                <div className="rounded-card border border-stone-200 bg-white p-5 text-center shadow-sm md:hidden">
                  <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-primary-subtle text-primary">
                    <Monitor size={20} aria-hidden="true" />
                  </div>
                  <h3 className="type-card-title text-stone-900">
                    Template design works best on a larger screen
                  </h3>
                  <p className="mx-auto mt-1 max-w-sm type-caption text-stone-500">
                    Open Markwise on a laptop or a tablet in landscape to lay
                    out answer sheets. Printing, grading and results work fine
                    on your phone.
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <PrimaryButton onClick={handleCancelWizard}>
                      <ArrowLeft size={14} aria-hidden="true" /> Back to
                      assessments
                    </PrimaryButton>
                    <SecondaryButton onClick={() => setShowBuilderOnMobile(true)}>
                      Continue anyway
                    </SecondaryButton>
                  </div>
                </div>
              )}

              <div className={isSaving ? "opacity-50 pointer-events-none" : ""}>
                {wizardStep === 1 ? (
                  // Wrapper only: below md the builder keeps its desktop
                  // size and scrolls sideways instead of being squashed.
                  <div
                    className={
                      showBuilderOnMobile
                        ? "max-md:-mx-page max-md:overflow-x-auto max-md:px-page"
                        : // Collapsed, not display:none, so the builder's
                          // collision check still measures real positions.
                          "max-md:invisible max-md:h-0 max-md:overflow-hidden"
                    }
                  >
                    <div className="max-md:min-w-max">
                      <TemplateBuilder onSave={handleSaveBlueprint} />
                    </div>
                  </div>
                ) : (
                  <div className="max-w-3xl mx-auto mt-8">
                    <div className="mb-4 text-center">
                      <h3 className="type-page-title text-stone-900">
                        Set Your Answer Key
                      </h3>
                      <p className="text-sm text-stone-500">
                        Provide the correct answers so the scanner can grade
                        automatically.
                      </p>
                    </div>
                    <AnswerKeyGrid
                      template={newlySavedTemplate}
                      refreshClassroom={refreshClassroom}
                      onComplete={handleWizardComplete}
                      onBack={() => setWizardStep(1)}
                    />
                  </div>
                )}
              </div>
            </div>
          }
        />

        <Route path="templates/:templateId/*" element={<AssessmentWrapper />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  );
}
