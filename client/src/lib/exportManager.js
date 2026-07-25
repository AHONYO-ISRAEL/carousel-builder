import JSZip from "jszip";
import { jsPDF } from "jspdf";

function dataUrlToBlob(dataUrl) {
  return fetch(dataUrl).then((r) => r.blob());
}

export async function exportAsZip(pngDataUrls, filenamePrefix = "slide") {
  const zip = new JSZip();
  for (let i = 0; i < pngDataUrls.length; i++) {
    const blob = await dataUrlToBlob(pngDataUrls[i]);
    zip.file(`${filenamePrefix}-${i + 1}.png`, blob);
  }
  const content = await zip.generateAsync({ type: "blob" });
  triggerDownload(content, `${filenamePrefix}.zip`);
}

export function exportAsPdf(pngDataUrls, canvasSize, filename = "carousel.pdf") {
  // orientation follows the canvas aspect ratio rather than assuming portrait
  const orientation = canvasSize.w > canvasSize.h ? "landscape" : "portrait";
  const pdf = new jsPDF({ orientation, unit: "px", format: [canvasSize.w, canvasSize.h] });

  pngDataUrls.forEach((dataUrl, i) => {
    if (i > 0) pdf.addPage([canvasSize.w, canvasSize.h], orientation);
    pdf.addImage(dataUrl, "PNG", 0, 0, canvasSize.w, canvasSize.h);
  });

  pdf.save(filename);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
