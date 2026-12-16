import { useState } from 'react';
import {
  Cpu,
  Monitor,
  Moon,
  Percent,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type { AppSettings, ThemeMode } from '../types/voucher';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
}

const MARGIN_PRESETS = [20, 25, 30, 40, 50];

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Oscuro', icon: Moon },
  { id: 'system', label: 'Sistema', icon: Monitor },
];

export function SettingsModal({ isOpen, settings, onClose, onSave }: SettingsModalProps) {
  const [margin, setMargin] = useState(String(settings.defaultMarginPercent));
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMargin = Math.max(0, Number(margin) || 0);
    onSave({
      defaultMarginPercent: parsedMargin,
      theme,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Configuración</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Tema de apariencia y margen sugerido</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Theme Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
              Tema de la aplicación
            </label>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-slate-900 dark:bg-slate-700 dark:text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Margin */}
          <div>
            <label htmlFor="default-margin" className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Margen de ganancia sugerido por defecto (%)
            </label>
            <div className="flex items-center gap-3">
              <div className="relative w-32">
                <input
                  id="default-margin"
                  type="number"
                  min={0}
                  max={500}
                  step="1"
                  value={margin}
                  onChange={(e) => setMargin(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 pr-8 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <Percent className="h-4 w-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MARGIN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMargin(String(preset))}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      Number(margin) === preset
                        ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    +{preset}%
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Se usa para calcular automáticamente el <strong>Valor de venta sugerido</strong> al escanear productos (editable globalmente o por fila).
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
              <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Motor activo: Tesseract.js + PDF.js (100% local)
            </div>
            <div className="flex items-start gap-2 text-emerald-800 dark:text-emerald-200/90">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                Tus comprobantes y registros se procesan directamente en tu navegador, sin API Keys y sin enviar archivos a servidores externos.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 dark:bg-sky-500 px-5 py-2 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-sky-400 shadow-xs"
            >
              Guardar configuración
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
