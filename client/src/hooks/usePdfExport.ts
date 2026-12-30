import { useState } from "react";

/** The text of the page's own stylesheets */
async function getStyles(): Promise<string> {
  const links = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="stylesheet"]'
  );
  const texts = await Promise.all(
    Array.from(links, async ({ href }) => {
      const response = await fetch(href);
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${href}`);
      return response.text();
    })
  );
  return texts.join("\n");
}

export function usePdfExport() {
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  const exportToPdf = async (
    elementId: string,
    filename: string = "chess-analysis.pdf"
  ) => {
    setExporting(true);
    setProgress(0);

    try {
      const element = document.getElementById(elementId);
      if (!element) {
        throw new Error(`Element with id "${elementId}" not found`);
      }

      // Get all sections to export
      const sections = element.querySelectorAll("[data-pdf-section]");
      const totalSections = sections.length;

      if (totalSections === 0) {
        throw new Error("No sections marked for PDF export found");
      }

      // Loaded on demand: most visits do not export
      const [{ default: html2canvas }, { default: jsPDF }, styles] =
        await Promise.all([
          import("html2canvas-pro"),
          import("jspdf"),
          getStyles(),
        ]);

      // Create PDF
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;

      let isFirstPage = true;

      for (let i = 0; i < totalSections; i++) {
        const section = sections[i] as HTMLElement;

        // Update progress
        setProgress(((i + 1) / totalSections) * 100);

        // Capture section as canvas
        const canvas = await html2canvas(section, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: "#ffffff",
          // Show scrollable content in full, so the PDF is not cut off
          onclone: (clonedDocument, clonedSection) => {
            // The copy of the page cannot load its stylesheet without a connection
            const style = clonedDocument.createElement("style");
            style.textContent = styles;
            clonedDocument.head.append(style);
            clonedSection
              .querySelectorAll<HTMLElement>("[data-pdf-expand]")
              .forEach(el => {
                el.style.maxHeight = "none";
                el.style.overflow = "visible";
              });
          },
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.9);
        const imgWidth = pdfWidth - margin * 2;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        // Add new page if not first
        if (!isFirstPage) {
          pdf.addPage();
        }
        isFirstPage = false;

        // Add image to PDF
        let heightLeft = imgHeight;
        let position = margin;

        pdf.addImage(imgData, "JPEG", margin, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight - margin * 2;

        // Add additional pages if content is too tall
        while (heightLeft > 0) {
          position = heightLeft - imgHeight + margin;
          pdf.addPage();
          pdf.addImage(imgData, "JPEG", margin, position, imgWidth, imgHeight);
          heightLeft -= pdfHeight - margin * 2;
        }
      }

      // Save PDF
      pdf.save(filename);
      setProgress(100);
    } catch (error) {
      console.error("Error exporting to PDF:", error);
      throw error;
    } finally {
      setTimeout(() => {
        setExporting(false);
        setProgress(0);
      }, 1000);
    }
  };

  return {
    exportToPdf,
    exporting,
    progress,
  };
}
