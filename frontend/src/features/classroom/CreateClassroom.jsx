import SecondaryButton from "../../components/common/SecondaryButton";
import PrimaryButton from "../../components/common/PrimaryButton";
import Input from "../../components/common/Input";

export default function CreateClassroom({
  newClassData,
  setNewClassData,
  handleCreateClass,
  onCancel,
}) {
  return (
    <div className="px-page pb-12 pt-6 md:px-page-lg md:pt-8">
      <div className="w-full max-w-md">
        <div className="mb-6 border-b border-stone-200 pb-4">
          <h2 className="type-page-title mb-title text-stone-900">
            Create New Classroom
          </h2>
          <p className="type-body text-stone-500">
            Set up a new space to manage your students and assessments.
          </p>
        </div>

          <form onSubmit={handleCreateClass} className="flex flex-col gap-stack">
            <label className="block">
              <span className="mb-field block type-label text-stone-700">
                Class Name <span className="text-danger">*</span>
              </span>
              <Input
                placeholder="e.g. Section A"
                value={newClassData.name}
                onChange={(e) =>
                  setNewClassData((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
                required
              />
            </label>

            <label className="block">
              <span className="mb-field block type-label text-stone-700">
                Subject <span className="text-danger">*</span>
              </span>
              <Input
                placeholder="e.g. Math 101"
                value={newClassData.subject_name}
                onChange={(e) =>
                  setNewClassData((prev) => ({
                    ...prev,
                    subject_name: e.target.value,
                  }))
                }
                required
              />
            </label>

            <label className="block">
              <span className="mb-field block type-label text-stone-700">
                Academic Term
              </span>
              <Input
                placeholder="e.g. AY 2026–2027"
                value={newClassData.academic_term}
                onChange={(e) =>
                  setNewClassData((prev) => ({
                    ...prev,
                    academic_term: e.target.value,
                  }))
                }
              />
            </label>

            <div className="flex gap-3 pt-2">
              <PrimaryButton type="submit">Create</PrimaryButton>
              <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
            </div>
          </form>
      </div>
    </div>
  );
}
