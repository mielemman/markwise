import html2canvas from "html2canvas-pro"; // supports Tailwind v4 oklch colors
import { jsPDF } from "jspdf";
import toast from "react-hot-toast";

export const generatePDF = async (canvasElementId, paperType = "A4") => {
  const element = document.getElementById(canvasElementId);
  if (!element) {
    toast.error("Unable to generate preview.");
    return;
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2, // High resolution
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    const imgData = canvas.toDataURL("image/jpeg", 1.0);

    let pdfFormat;
    switch (paperType) {
      case "LETTER":
        pdfFormat = "letter";
        break;
      case "LEGAL":
        pdfFormat = "legal";
        break;
      case "A4":
      default:
        pdfFormat = "a4";
        break;
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: pdfFormat,
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`exam_template_${Date.now()}.pdf`);
  } catch {
    toast.error("Failed to generate PDF.");
  }
};
