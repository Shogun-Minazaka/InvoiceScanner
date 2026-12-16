import { useState } from 'react';
import { Cpu, Percent, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import type { AppSettings } from '../types/voucher';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
}

const MARGIN_PRESETS = [20, 25, 30, 40, 50];

export function SettingsModal({ isOpen, settings, onClose, onSave }: SettingsModalProps) {
  const [margin, setMargin] = useState(String(settings.defaultMarginPercent));

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMargin = Math.max(0, Number(margin) || 0);
    onSave({
      defaultMarginPercent: parsedMargin,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Configuración</h2>
              <p className="text-xs text-slate-500">Margen sugerido y motor OCR local</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="default-margin" className="block text-sm font-medium text-slate-800 mb-1.5">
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
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 pr-8 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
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
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    +{preset}%
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Se usa para calcular automáticamente el <strong>Valor de venta sugerido</strong> al escanear productos (editable globalmente o por fila).
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 p-3.5 text-xs text-emerald-900 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-emerald-800">
              <Cpu className="h-4 w-4 text-emerald-600" />
              Motor activo: Tesseract.js + PDF.js (100% local)
            </div>
            <div className="flex items-start gap-2 text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>
                Tus comprobantes y registros se procesan directamente en tu navegador, sin API Keys y sin enviar archivos a servidores externos.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 shadow-xs"
            >
              Guardar configuración
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
