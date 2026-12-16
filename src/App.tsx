import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Moon,
  ScanLine,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  RegisteredVoucher,
  ThemeMode,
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
import { extractVoucherWithTesseract } from './services/tesseractService';
import { getTodayIsoDate } from './utils/pricing';
import { UploadScreen } from './components/UploadScreen';
import { ReviewScreen } from './components/ReviewScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { SettingsModal } from './components/SettingsModal';

type AppView = 'upload' | 'review' | 'history';

function resolveIsDark(theme: ThemeMode): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export default function App() {
  const [view, setView] = useState<AppView>('upload');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(loadSettings().theme));
  const [vouchers, setVouchers] = useState<RegisteredVoucher[]>(() => loadRegisteredVouchers());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [selectedDoc, setSelectedDoc] = useState<UploadedDocument | null>(null);
  const [draft, setDraft] = useState<VoucherDraft | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const darkActive = resolveIsDark(settings.theme);
      setIsDark(darkActive);
      document.documentElement.classList.toggle('dark', darkActive);
    };

    applyTheme();

    const handleSystemChange = () => {
      if (settings.theme === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [settings.theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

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

  const handleQuickToggleTheme = () => {
    const nextTheme: ThemeMode = isDark ? 'light' : 'dark';
    const nextSettings: AppSettings = { ...settings, theme: nextTheme };
    setSettings(nextSettings);
    saveSettings(nextSettings);
  };

  const handleScanDocument = async (doc: UploadedDocument) => {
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
        err instanceof Error ? err.message : 'No se pudo completar el escaneo con Tesseract.js.',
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-900/95 backdrop-blur-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView(draft ? 'review' : 'upload')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 dark:bg-sky-500/20 dark:border dark:border-sky-400/30 text-sky-400 shadow-xs">
              <ScanLine className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                ComproScan Perú
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                OCR Local · Tesseract.js
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setView(draft ? 'review' : 'upload')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'upload' || view === 'review'
                  ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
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
                  ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Registros
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  view === 'history'
                    ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {vouchers.length}
              </span>
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickToggleTheme}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 transition"
              title={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
              title="Configurar tema y margen de ganancia"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span className="hidden md:inline">Margen +{settings.defaultMarginPercent}%</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800/70 dark:bg-emerald-950/60 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200 shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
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
            selectedDoc={selectedDoc}
            isScanning={isScanning}
            scanProgress={scanProgress}
            scanError={scanError}
            onSelectDocument={replaceSelectedDoc}
            onScanDocument={handleScanDocument}
            onSelectDemo={handleSelectDemo}
            onStartManual={handleStartManual}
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
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
        ComproScan Perú · OCR Local con Tesseract.js y PDF.js · Datos almacenados localmente en tu navegador
      </footer>

      <SettingsModal
        key={`${settingsOpen}-${settings.defaultMarginPercent}-${settings.theme}`}
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
