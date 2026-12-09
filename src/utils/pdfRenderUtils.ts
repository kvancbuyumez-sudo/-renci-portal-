import * as pdfjsLib from 'pdfjs-dist';

// Set worker source for Vite / browser environment
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '4.10.38'}/pdf.worker.min.mjs`;
}

/**
 * Converts a base64 Data URL to Uint8Array safely.
 */
function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64Index = dataUrl.indexOf(';base64,');
  const base64 = base64Index >= 0 ? dataUrl.substring(base64Index + 8) : dataUrl;
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export interface RenderPdfResult {
  dataUrl: string;
  width: number;
  height: number;
  pageCount: number;
}

/**
 * Renders the specified page of a PDF data URL to a canvas and returns the image data URL and dimensions.
 */
export async function renderPdfPageToDataUrl(
  pdfDataUrl: string,
  pageNumber: number = 1,
  targetWidth: number = 1000
): Promise<RenderPdfResult | null> {
  try {
    const data = dataUrlToUint8Array(pdfDataUrl);
    const loadingTask = pdfjsLib.getDocument({
      data,
      cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '4.10.38'}/cmaps/`,
      cMapPacked: true
    });

    const pdfDoc = await loadingTask.promise;
    const pageCount = pdfDoc.numPages;
    const safePageNum = Math.min(Math.max(1, pageNumber), pageCount);
    const page = await pdfDoc.getPage(safePageNum);

    const unscaledViewport = page.getViewport({ scale: 1 });
    const scale = targetWidth / unscaledViewport.width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Fill white background before rendering
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const renderContext = {
      canvasContext: ctx,
      viewport: viewport,
      canvas: canvas
    };

    await page.render(renderContext).promise;

    return {
      dataUrl: canvas.toDataURL('image/png', 0.92),
      width: canvas.width,
      height: canvas.height,
      pageCount
    };
  } catch (err) {
    console.warn('PDF render error:', err);
    return null;
  }
}
