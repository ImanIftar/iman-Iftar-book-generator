import { jsPDF } from "jspdf";

export function downloadBookPDF(book, outline, chapters) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });

  const pageWidth    = doc.internal.pageSize.getWidth();
  const pageHeight   = doc.internal.pageSize.getHeight();
  const margin       = 72; 
  const contentWidth = pageWidth - margin * 2;
  const lineHeight   = 16;

  doc.setFont("times", "bold");
  doc.setFontSize(30);
  const titleLines = doc.splitTextToSize(book.title, contentWidth);
  doc.text(titleLines, pageWidth / 2, pageHeight / 2 - (titleLines.length * 18), { align: "center" });

  doc.setFont("times", "normal");
  doc.setFontSize(12);
  doc.setTextColor(110, 110, 110);
  doc.text("Generated with AI", pageWidth / 2, pageHeight / 2 + 50, { align: "center" });
  doc.text(new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), pageWidth / 2, pageHeight / 2 + 68, { align: "center" });
  doc.setTextColor(0, 0, 0);

  doc.addPage();
  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.text("Table of Contents", margin, margin);

  let y = margin + 50;
  doc.setFont("times", "normal");
  doc.setFontSize(13);
  chapters.forEach(ch => {
    if (y > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
    const label = `Chapter ${ch.chapter_number}`;
    const title = ch.title || "";
    doc.text(label, margin, y);
    doc.text(title, margin + 90, y);
    y += 26;
  });

  chapters.forEach(ch => {
    doc.addPage();

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(140, 140, 140);
    doc.text(`CHAPTER ${ch.chapter_number}`, margin, margin);
    doc.setTextColor(0, 0, 0);

    doc.setFont("times", "bold");
    doc.setFontSize(22);
    const chTitleLines = doc.splitTextToSize(ch.title || "", contentWidth);
    doc.text(chTitleLines, margin, margin + 30);

    let cursorY = margin + 30 + chTitleLines.length * 26 + 20;

    doc.setFont("times", "normal");
    doc.setFontSize(12);

    const paragraphs = (ch.content || "").split("\n\n");
    paragraphs.forEach(p => {
      const text = p.trim();
      if (!text) return;

      const lines = doc.splitTextToSize(text, contentWidth);
      lines.forEach(line => {
        if (cursorY > pageHeight - margin) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(line, margin, cursorY);
        cursorY += lineHeight;
      });
      cursorY += lineHeight * 0.7;     });
  });

  const totalPages = doc.internal.getNumberOfPages();
  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.setTextColor(140, 140, 140);
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    doc.text(String(i - 1), pageWidth / 2, pageHeight - 40, { align: "center" });
  }

  doc.save(`${book.title.replace(/\s+/g, "_")}.pdf`);
}