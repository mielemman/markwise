import { Routes, Route, Navigate } from "react-router-dom";
import ScannerView from "../scanner/ScannerView";
import Gradebook from "../gradebook/Gradebook";
import ItemAnalysis from "./ItemAnalysis";
import Overview from "./Overview";

// The assessment title, type badge and tabs live in the page Header;
// the breadcrumb there links back to the classroom.
export default function AssessmentWorkspace({
  classroom,
  template,
  onQuotaChange,
}) {
  return (
    <div className="space-y-section">
      <div>
        <Routes>
          <Route path="/" element={<Overview templateId={template.id} />} />

          <Route
            path="scanner"
            element={
              <ScannerView
                templates={[template]}
                onQuotaChange={onQuotaChange}
              />
            }
          />

          <Route
            path="gradebook"
            element={
              <Gradebook
                classroomId={classroom.id}
                templateId={template.id}
                onQuotaChange={onQuotaChange}
              />
            }
          />

          <Route
            path="item-analysis"
            element={<ItemAnalysis templateId={template.id} />}
          />

          {/* Fallback to overview if URL is weird */}
          <Route path="*" element={<Navigate to="" replace />} />
        </Routes>
      </div>
    </div>
  );
}
