import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  KeyRound,
  ScanLine,
  Settings,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  RegisteredVoucher,
  UploadedDocument,
  VoucherDraft,
} from './types/voucher';
import {
  loadRegisteredVouchers,
  loadSettings,
  saveRegisteredVouchers,
  saveSettings,
} from './services/storageService';
import { buildDemoUploadedDocument, type DemoVoucherPreset } from './services/demoData';
import { extractVoucherFromDocument } from './services/geminiService';
import { extractVoucherWithTesseract } from './services/tesseractService';
import { getTodayIsoDate } from './utils/pricing';
import { UploadScreen } from './components/UploadScreen';
import { ReviewScreen } from './components/ReviewScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { SettingsModal } from './components/SettingsModal';

type AppView = 'upload' | 'review' | 'history';

export default function App() {
  const [view, setView] = useState<AppView>('upload');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [vouchers, setVouchers] = useState<RegisteredVoucher[]>(() => loadRegisteredVouchers());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [selectedDoc, setSelectedDoc] = useState<UploadedDocument | null>(null);
  const [draft, setDraft] = useState<VoucherDraft | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Revoke object URLs when replacing or unmounting uploaded documents
  const replaceSelectedDoc = (next: UploadedDocument | null) => {
    if (selectedDoc && !selectedDoc.isDemo && selectedDoc.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedDoc.previewUrl);
    }
    setScanError(null);
    setSelectedDoc(next);
  };

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    setToast('Configuración guardada correctamente.');
  };

  const handleScanDocument = async (doc: UploadedDocument) => {
    setIsScanning(true);
    setScanError(null);
    setScanProgress('Iniciando análisis del comprobante...');
    try {
      const extractedDraft = await extractVoucherFromDocument(doc, settings, (msg) =>
        setScanProgress(msg),
      );
      setDraft(extractedDraft);
      setView('review');
      if (extractedDraft.fallbackReason) {
        setToast(
          `${extractedDraft.fallbackReason}: se completó automáticamente con respaldo local (${
            extractedDraft.extractionEngine === 'pdf-text' ? 'PDF nativo' : 'Tesseract.js'
          }).`,
        );
      }
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Ocurrió un error al analizar el comprobante.',
      );
    } finally {
      setIsScanning(false);
      setScanProgress(null);
    }
  };

  const handleScanWithTesseract = async (doc: UploadedDocument) => {
    setIsScanning(true);
    setScanError(null);
    setScanProgress('Iniciando OCR local con Tesseract.js...');
    try {
      const extractedDraft = await extractVoucherWithTesseract(
        doc,
        settings.defaultMarginPercent,
        (msg) => setScanProgress(msg),
      );
      setDraft(extractedDraft);
      setView('review');
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'No se pudo completar el OCR local con Tesseract.js.',
      );
    } finally {
      setIsScanning(false);
      setScanProgress(null);
    }
  };

  const handleSelectDemo = async (preset: DemoVoucherPreset) => {
    const demoDoc = buildDemoUploadedDocument(preset);
    replaceSelectedDoc(demoDoc);
    await handleScanDocument(demoDoc);
  };

  const handleStartManual = (doc: UploadedDocument | null) => {
    const manualDraft: VoucherDraft = {
      tipoComprobante: 'FACTURA',
      numeroComprobante: '',
      fechaRegistro: getTodayIsoDate(),
      fechaEmision: '',
      proveedor: '',
      rucProveedor: '',
      moneda: 'PEN',
      preciosIncluyenIgv: true,
      items: [
        {
          id: `item_${Date.now()}`,
          nombre: '',
          cantidad: 1,
          unidad: 'UND',
          afectoIgv: true,
          precioUnitario: 0,
          margenPorcentaje: settings.defaultMarginPercent,
          valorVentaSugerido: 0,
          valorVentaManual: false,
        },
      ],
      notas: '',
      sourceFileName: doc?.fileName || 'Registro manual',
      sourceMimeType: doc?.mimeType || 'text/plain',
      isDemo: false,
      extractionEngine: 'manual',
    };
    setDraft(manualDraft);
    setView('review');
  };

  const handleRegisterVoucher = (finalDraft: VoucherDraft) => {
    const newRecord: RegisteredVoucher = {
      ...finalDraft,
      id: `vch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      registeredAtIso: new Date().toISOString(),
    };

    const nextVouchers = [newRecord, ...vouchers];
    setVouchers(nextVouchers);
    saveRegisteredVouchers(nextVouchers);

    replaceSelectedDoc(null);
    setDraft(null);
    setView('history');
    setToast(
      `Comprobante ${newRecord.numeroComprobante} registrado con ${newRecord.items.length} producto(s).`,
    );
  };

  const handleDeleteVoucher = (id: string) => {
    const next = vouchers.filter((v) => v.id !== id);
    setVouchers(next);
    saveRegisteredVouchers(next);
  };

  const handleClearAll = () => {
    setVouchers([]);
    saveRegisteredVouchers([]);
    setToast('Se limpió el historial local de registros.');
  };

  const hasApiKey = settings.geminiApiKey.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView(draft ? 'review' : 'upload')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sky-400 shadow-xs">
              <ScanLine className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <div className="text-sm font-bold tracking-tight text-slate-900 leading-tight">
                ComproScan Perú
              </div>
              <div className="text-[11px] text-slate-500 leading-tight">
                Escáner SUNAT · MVP
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setView(draft ? 'review' : 'upload')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'upload' || view === 'review'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ScanLine className="h-3.5 w-3.5" />
              {draft ? 'Revisión activa' : 'Escanear'}
            </button>
            <button
              type="button"
              onClick={() => setView('history')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'history'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Registros
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  view === 'history'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {vouchers.length}
              </span>
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              hasApiKey
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
            title="Configurar Gemini API Key y margen por defecto"
          >
            {hasApiKey ? (
              <KeyRound className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Settings className="h-3.5 w-3.5 text-amber-600" />
            )}
            <span className="hidden md:inline">
              {hasApiKey ? 'Gemini listo' : 'Configurar API Key'}
            </span>
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 sm:py-8">
        {view === 'upload' && (
          <UploadScreen
            hasApiKey={hasApiKey}
            selectedDoc={selectedDoc}
            isScanning={isScanning}
            scanProgress={scanProgress}
            scanError={scanError}
            onSelectDocument={replaceSelectedDoc}
            onScanDocument={handleScanDocument}
            onScanWithTesseract={handleScanWithTesseract}
            onSelectDemo={handleSelectDemo}
            onStartManual={handleStartManual}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {view === 'review' && draft && (
          <ReviewScreen
            draft={draft}
            uploadedDoc={selectedDoc}
            defaultMarginPercent={settings.defaultMarginPercent}
            onChangeDraft={setDraft}
            onBack={() => {
              setDraft(null);
              setView('upload');
            }}
            onRegister={handleRegisterVoucher}
          />
        )}

        {view === 'history' && (
          <HistoryScreen
            vouchers={vouchers}
            onDeleteVoucher={handleDeleteVoucher}
            onClearAll={handleClearAll}
            onStartNewScan={() => {
              setDraft(null);
              replaceSelectedDoc(null);
              setView('upload');
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        ComproScan Perú · MVP para GitHub Pages · Datos almacenados localmente en tu navegador
      </footer>

      <SettingsModal
        key={`${settingsOpen}-${settings.geminiApiKey}-${settings.geminiModel}-${settings.defaultMarginPercent}`}
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
