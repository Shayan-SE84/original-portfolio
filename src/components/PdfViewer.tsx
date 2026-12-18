import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useEffect, useRef, useState } from 'react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

interface PdfViewerProps {
  url: string;
  title: string;
  heightClass?: string;
}

type PdfLoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; numPages: number };

function hasPdfSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  const limit = Math.min(16, bytes.length);
  let head = '';
  for (let i = 0; i < limit; i++) {
    head += String.fromCharCode(bytes[i]);
  }
  return head.includes('%PDF-');
}

export function PdfViewer({
  url,
  title,
  heightClass = 'h-[66vh] min-h-[380px]',
}: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const [loadState, setLoadState] = useState<PdfLoadState>({ status: 'loading' });
  const [rendering, setRendering] = useState(false);
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [retryCount, setRetryCount] = useState<number>(0);

  // Measure available width responsively for desktop, tablet, and mobile
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(240, el.clientWidth - 32);
      setContainerWidth((prev) => (Math.abs(prev - next) > 4 ? next : prev));
    };

    updateWidth();
    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load and validate PDF binary via fetch + PDF.js (no Blob URLs, no native iframe plugin)
  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();

    const destroyExistingDoc = async () => {
      if (pdfDocRef.current) {
        try {
          await pdfDocRef.current.cleanup();
        } catch {
          // ignore cleanup errors
        }
        pdfDocRef.current = null;
      }
      if (loadingTaskRef.current) {
        try {
          await loadingTaskRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        loadingTaskRef.current = null;
      }
    };

    const loadPdf = async () => {
      setLoadState({ status: 'loading' });
      await destroyExistingDoc();
      if (pagesHostRef.current) {
        pagesHostRef.current.innerHTML = '';
      }

      try {
        const res = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          signal: abortController.signal,
        });

        if (res.status === 404) {
          throw new Error('PDF file not found. This document is currently unavailable.');
        }

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok) {
          if (contentType.includes('application/json')) {
            const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
            if (errJson?.error) throw new Error(errJson.error);
          }
          throw new Error(`PDF failed to load (HTTP ${res.status}).`);
        }

        if (!contentType.includes('application/pdf')) {
          throw new Error('Invalid PDF format: server returned an unexpected content type.');
        }

        const buffer = await res.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        if (bytes.length === 0 || !hasPdfSignature(bytes)) {
          throw new Error('Invalid PDF format: file signature is missing or corrupted.');
        }

        if (cancelled) return;

        // Pass a cloned buffer to PDF.js worker
        const loadingTask = pdfjsLib.getDocument({
          data: bytes.slice(),
          useSystemFonts: true,
        });
        loadingTaskRef.current = loadingTask;
        const pdfDoc = await loadingTask.promise;

        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        pdfDocRef.current = pdfDoc;
        setLoadState({ status: 'ready', numPages: pdfDoc.numPages });
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        const message =
          err instanceof Error && err.message ? err.message : 'PDF failed to load.';
        setLoadState({ status: 'error', message });
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      abortController.abort();
      void destroyExistingDoc();
    };
  }, [url, retryCount]);

  // Render every PDF page onto crisp high-DPI canvases whenever doc, width, or zoom changes
  useEffect(() => {
    if (loadState.status !== 'ready') return;
    const pdfDoc = pdfDocRef.current;
    const host = pagesHostRef.current;
    if (!pdfDoc || !host || containerWidth <= 0) return;

    let cancelled = false;
    const activeRenderTasks: Array<{ cancel: () => void }> = [];

    const renderPages = async () => {
      setRendering(true);
      host.innerHTML = '';

      try {
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const targetDisplayWidth = Math.min(containerWidth, 900) * zoomMultiplier;

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = targetDisplayWidth / baseViewport.width;
          const cssViewport = page.getViewport({ scale: fitScale });
          const pixelViewport = page.getViewport({ scale: fitScale * dpr });

          const pageWrapper = document.createElement('div');
          pageWrapper.className =
            'mx-auto overflow-hidden rounded-md border border-outline bg-white shadow-xl';
          pageWrapper.style.width = `${Math.floor(cssViewport.width)}px`;

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(pixelViewport.width);
          canvas.height = Math.floor(pixelViewport.height);
          canvas.style.width = `${Math.floor(cssViewport.width)}px`;
          canvas.style.height = `${Math.floor(cssViewport.height)}px`;
          canvas.style.display = 'block';
          canvas.setAttribute('aria-label', `${title} — Page ${pageNum}`);

          pageWrapper.appendChild(canvas);
          host.appendChild(pageWrapper);

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('Unable to initialize canvas graphics context.');
          }

          const renderTask = page.render({
            canvas,
            canvasContext: ctx,
            viewport: pixelViewport,
          });
          activeRenderTasks.push(renderTask);
          await renderTask.promise;
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'PDF failed to render.';
          if (!msg.toLowerCase().includes('cancelled')) {
            setLoadState({ status: 'error', message: `PDF failed to load: ${msg}` });
          }
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    void renderPages();

    return () => {
      cancelled = true;
      for (const task of activeRenderTasks) {
        try {
          task.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [loadState, containerWidth, zoomMultiplier, title]);

  const zoomPercent = Math.round(zoomMultiplier * 100);

  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-outline bg-surface-secondary">
      {/* Viewer Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-subtle bg-surface-card px-3 py-2">
        <div className="flex items-center gap-2 font-mono text-label-sm text-text-secondary">
          <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
            picture_as_pdf
          </span>
          {loadState.status === 'ready' ? (
            <span>
              {loadState.numPages} {loadState.numPages === 1 ? 'Page' : 'Pages'}
              {rendering ? ' · Rendering...' : ''}
            </span>
          ) : loadState.status === 'loading' ? (
            <span>Loading PDF...</span>
          ) : (
            <span className="text-error">Preview Error</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom out PDF"
            disabled={loadState.status !== 'ready' || zoomMultiplier <= 0.6}
            onClick={() => setZoomMultiplier((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-outline bg-surface text-on-surface hover:border-primary hover:text-primary disabled:opacity-40 transition-colors"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              remove
            </span>
          </button>

          <button
            type="button"
            disabled={loadState.status !== 'ready'}
            onClick={() => setZoomMultiplier(1)}
            className="rounded border border-outline bg-surface px-2 py-1 font-mono text-label-sm text-text-secondary hover:border-primary hover:text-primary disabled:opacity-40 transition-colors"
          >
            {zoomPercent === 100 ? 'Fit Width' : `${zoomPercent}%`}
          </button>

          <button
            type="button"
            aria-label="Zoom in PDF"
            disabled={loadState.status !== 'ready' || zoomMultiplier >= 2.0}
            onClick={() => setZoomMultiplier((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-outline bg-surface text-on-surface hover:border-primary hover:text-primary disabled:opacity-40 transition-colors"
          >
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
              add
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable Canvas Viewport */}
      <div
        ref={containerRef}
        className={`relative overflow-auto bg-surface p-3 sm:p-4 ${heightClass}`}
      >
        {loadState.status === 'loading' && (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 text-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-outline border-t-primary" />
            <p className="font-body text-body-md text-text-secondary">
              Loading {title}...
            </p>
          </div>
        )}

        {loadState.status === 'error' && (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-error/40 bg-error/10 text-error">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                error_outline
              </span>
            </div>
            <h4 className="font-headline text-title-md text-on-surface">
              Unable to Render PDF
            </h4>
            <p className="max-w-md font-body text-body-sm text-text-secondary">
              {loadState.message}
            </p>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface-card px-4 py-2 font-body text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                refresh
              </span>
              <span>Retry</span>
            </button>
          </div>
        )}

        <div
          ref={pagesHostRef}
          className={loadState.status === 'ready' ? 'flex flex-col gap-4' : 'hidden'}
        />
      </div>
    </div>
  );
}
