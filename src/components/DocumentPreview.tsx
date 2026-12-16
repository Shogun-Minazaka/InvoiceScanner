import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, FileText, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import type { UploadedDocument } from '../types/voucher';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

interface DocumentPreviewProps {
  document: UploadedDocument;
  compact?: boolean;
}

export function DocumentPreview({ document: doc, compact = false }: DocumentPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    setPageNumber(1);
    setZoom(1);
    setPdfError(null);
  }, [doc.previewUrl]);

  useEffect(() => {
    if (!doc.isPdf) return;

    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    async function renderPdfPage() {
      setPdfLoading(true);
      setPdfError(null);
      try {
        loadingTask = pdfjsLib.getDocument({ url: doc.previewUrl });
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        setTotalPages(pdf.numPages);
        const clampedPage = Math.min(Math.max(1, pageNumber), pdf.numPages);
        const page = await pdf.getPage(clampedPage);
        if (cancelled) return;

        const baseScale = compact ? 1.15 : 1.45;
        const viewport = page.getViewport({ scale: baseScale * zoom });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
        }).promise;
      } catch (err) {
        if (!cancelled) {
          setPdfError(
            err instanceof Error ? err.message : 'No se pudo previsualizar el archivo PDF.',
          );
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    }

    renderPdfPage();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => undefined);
      }
    };
  }, [doc.isPdf, doc.previewUrl, pageNumber, zoom, compact]);

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <span className="truncate font-medium text-slate-800 dark:text-slate-100" title={doc.fileName}>
            {doc.fileName}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {doc.isPdf && totalPages > 1 && (
            <div className="flex items-center gap-1 mr-1 border-r border-slate-200 dark:border-slate-700 pr-2">
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber <= 1}
                className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                title="Página anterior"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-nums font-medium">
                {pageNumber}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                disabled={pageNumber >= totalPages}
                className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                title="Página siguiente"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.2) * 10) / 10))}
            className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-700"
            title="Alejar"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center tabular-nums font-medium">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Math.round((z + 0.2) * 10) / 10))}
            className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-700"
            title="Acercar"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        className={`relative overflow-auto bg-slate-100/80 dark:bg-slate-950/70 p-3 flex justify-center items-start ${
          compact ? 'max-h-[420px]' : 'max-h-[72vh]'
        }`}
      >
        {doc.isPdf ? (
          <div className="relative flex flex-col items-center">
            {pdfLoading && (
              <div className="flex items-center gap-2 rounded-lg bg-white/95 dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm mb-2">
                <Loader2 className="h-4 w-4 animate-spin text-sky-600 dark:text-sky-400" />
                Renderizando PDF...
              </div>
            )}
            {pdfError ? (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 p-4 text-xs text-amber-800 dark:text-amber-200 max-w-sm text-center">
                {pdfError}
                <p className="mt-1 text-amber-700 dark:text-amber-300">
                  Puedes intentar escanear el PDF o ingresar los datos manualmente.
                </p>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                className="rounded shadow-sm bg-white max-w-none"
              />
            )}
          </div>
        ) : (
          <img
            src={doc.previewUrl}
            alt={doc.fileName}
            style={{ width: `${Math.round(zoom * 100)}%` }}
            className="rounded shadow-sm bg-white object-contain max-w-none transition-all duration-150"
          />
        )}
      </div>
    </div>
  );
}
