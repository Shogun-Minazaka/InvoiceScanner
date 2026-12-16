import { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Cpu,
  FileImage,
  FileText,
  KeyRound,
  Loader2,
  PenLine,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { UploadedDocument } from '../types/voucher';
import { DEMO_VOUCHERS, type DemoVoucherPreset } from '../services/demoData';
import { prepareUploadedDocument } from '../utils/fileHelper';
import { DocumentPreview } from './DocumentPreview';

interface UploadScreenProps {
  hasApiKey: boolean;
  selectedDoc: UploadedDocument | null;
  isScanning: boolean;
  scanProgress: string | null;
  scanError: string | null;
  onSelectDocument: (doc: UploadedDocument | null) => void;
  onScanDocument: (doc: UploadedDocument) => void;
  onScanWithTesseract: (doc: UploadedDocument) => void;
  onSelectDemo: (preset: DemoVoucherPreset) => void;
  onStartManual: (doc: UploadedDocument | null) => void;
  onOpenSettings: () => void;
}

export function UploadScreen({
  hasApiKey,
  selectedDoc,
  isScanning,
  scanProgress,
  scanError,
  onSelectDocument,
  onScanDocument,
  onScanWithTesseract,
  onSelectDemo,
  onStartManual,
  onOpenSettings,
}: UploadScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    try {
      const prepared = await prepareUploadedDocument(file);
      onSelectDocument(prepared);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'No se pudo cargar el archivo.');
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    await handleFile(file);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-8">
      {/* Intro & Stepper */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 p-6 sm:p-8 text-white shadow-sm">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-sky-200 mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Facturas · Boletas · Guías de Remisión (SUNAT Perú)
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Escanea tus comprobantes y registra productos en segundos
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300">
            Sube una foto o PDF del comprobante. Detectamos automáticamente el número, productos, cantidades, IGV (18%) y sugerimos el valor de venta para que los revises antes de registrar.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-400 text-slate-950 font-bold">
              1
            </span>
            <div>
              <div className="font-semibold text-white">Sube imagen o PDF</div>
              <div className="text-slate-300">Factura, boleta o guía</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white font-bold">
              2
            </span>
            <div>
              <div className="font-semibold text-white">Edita a tu criterio</div>
              <div className="text-slate-300">IGV, precios y margen</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white font-bold">
              3
            </span>
            <div>
              <div className="font-semibold text-white">Registra y exporta</div>
              <div className="text-slate-300">Historial, Excel y CSV</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Upload Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Subir comprobante (Imagen o PDF)
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Formatos admitidos: JPG, PNG, WebP y PDF (hasta 18 MB).
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            {!selectedDoc ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                  isDragging
                    ? 'border-sky-500 bg-sky-50/70'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xs border border-slate-200 text-sky-600 mb-4">
                  <Upload className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  Arrastra y suelta tu factura, boleta o guía aquí
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  o elige un archivo desde tu dispositivo
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 shadow-xs transition"
                  >
                    <FileImage className="h-4 w-4" />
                    Elegir Imagen o PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Camera className="h-4 w-4" />
                    Tomar foto
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                      {selectedDoc.isPdf ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <FileImage className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {selectedDoc.fileName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {selectedDoc.isPdf ? 'Documento PDF' : 'Imagen'} ·{' '}
                        {formatFileSize(selectedDoc.sizeBytes)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDocument(null)}
                    disabled={isScanning}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 disabled:opacity-40"
                  >
                    Cambiar archivo
                  </button>
                </div>

                <DocumentPreview document={selectedDoc} compact />

                {!hasApiKey && !selectedDoc.isDemo && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                    <div className="flex items-start gap-2.5">
                      <KeyRound className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                      <div className="space-y-2">
                        <p className="font-semibold">
                          Falta configurar tu Gemini API Key (gratuita)
                        </p>
                        <p className="text-amber-800">
                          Para que la IA extraiga automáticamente los productos de este comprobante, agrega tu clave gratuita de Google AI Studio. También puedes continuar con carga manual usando esta vista previa.
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={onOpenSettings}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Configurar API Key
                          </button>
                          <button
                            type="button"
                            onClick={() => onScanWithTesseract(selectedDoc)}
                            disabled={isScanning}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                          >
                            <Cpu className="h-3.5 w-3.5" />
                            Escanear con OCR local (Tesseract.js)
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartManual(selectedDoc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                          >
                            <PenLine className="h-3.5 w-3.5" />
                            Llenar manualmente
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onScanDocument(selectedDoc)}
                    disabled={isScanning}
                    className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 shadow-xs transition"
                  >
                    {isScanning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                        <span className="truncate">
                          {scanProgress || 'Analizando comprobante...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 shrink-0" />
                        Escanear con Gemini (respaldo Tesseract)
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onScanWithTesseract(selectedDoc)}
                    disabled={isScanning}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50 transition"
                    title="Ejecutar OCR directamente en el navegador con Tesseract.js"
                  >
                    <Cpu className="h-4 w-4" />
                    Tesseract.js
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartManual(selectedDoc)}
                    disabled={isScanning}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <PenLine className="h-4 w-4" />
                    Manual
                  </button>
                </div>
              </div>
            )}

            {(fileError || scanError) && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-semibold">No se pudo completar el escaneo</p>
                  <p className="mt-0.5">{fileError || scanError}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Demo Mode Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-base font-semibold text-slate-900">
                Modo Demo (Sin API Key)
              </h2>
              <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                3 ejemplos Perú
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Prueba el flujo completo al instante con comprobantes peruanos simulados.
            </p>

            <div className="space-y-3">
              {DEMO_VOUCHERS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isScanning}
                  onClick={() => onSelectDemo(preset)}
                  className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-sky-400 hover:bg-sky-50/40 transition group disabled:opacity-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-sky-700">
                      {preset.label}
                    </span>
                    <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{preset.description}</p>
                  <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-600">
                    Probar escaneo →
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                ¿Prefieres ingresar los datos sin archivo?
              </span>
              <button
                type="button"
                onClick={() => onStartManual(null)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <PenLine className="h-3.5 w-3.5" />
                Registro manual
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
