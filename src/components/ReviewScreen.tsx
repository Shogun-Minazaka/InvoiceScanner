import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Eye,
  EyeOff,
  Percent,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  CurrencyCode,
  ProductItem,
  UploadedDocument,
  VoucherDraft,
  VoucherType,
} from '../types/voucher';
import {
  calculateMarginFromSalePrice,
  calculateSuggestedSalePrice,
  calculateVoucherTotals,
  formatCurrency,
  getEffectiveUnitCost,
  round2,
} from '../utils/pricing';
import { DocumentPreview } from './DocumentPreview';

interface ReviewScreenProps {
  draft: VoucherDraft;
  uploadedDoc: UploadedDocument | null;
  defaultMarginPercent: number;
  onChangeDraft: (next: VoucherDraft) => void;
  onBack: () => void;
  onRegister: (finalDraft: VoucherDraft) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20';

export function ReviewScreen({
  draft,
  uploadedDoc,
  defaultMarginPercent,
  onChangeDraft,
  onBack,
  onRegister,
}: ReviewScreenProps) {
  const [showPreview, setShowPreview] = useState(Boolean(uploadedDoc));
  const [showRawOcr, setShowRawOcr] = useState(false);
  const [globalMargin, setGlobalMargin] = useState(String(defaultMarginPercent));
  const [validationError, setValidationError] = useState<string | null>(null);

  const totals = useMemo(
    () => calculateVoucherTotals(draft.items, draft.preciosIncluyenIgv),
    [draft.items, draft.preciosIncluyenIgv],
  );

  const itemsMissingPrice = useMemo(
    () => draft.items.filter((i) => i.precioUnitario <= 0).length,
    [draft.items],
  );

  const updateHeader = <K extends keyof VoucherDraft>(key: K, value: VoucherDraft[K]) => {
    setValidationError(null);

    if (key === 'preciosIncluyenIgv') {
      const nextIncludesIgv = Boolean(value);
      const recalculatedItems = draft.items.map((item) => {
        if (item.valorVentaManual) {
          return {
            ...item,
            margenPorcentaje: calculateMarginFromSalePrice(
              item.precioUnitario,
              item.afectoIgv,
              nextIncludesIgv,
              item.valorVentaSugerido,
            ),
          };
        }
        return {
          ...item,
          valorVentaSugerido: calculateSuggestedSalePrice(
            item.precioUnitario,
            item.afectoIgv,
            nextIncludesIgv,
            item.margenPorcentaje,
          ),
        };
      });
      onChangeDraft({
        ...draft,
        preciosIncluyenIgv: nextIncludesIgv,
        items: recalculatedItems,
      });
      return;
    }

    onChangeDraft({ ...draft, [key]: value });
  };

  const updateItem = (id: string, patch: Partial<ProductItem>) => {
    setValidationError(null);
    const nextItems = draft.items.map((item) => {
      if (item.id !== id) return item;
      const merged: ProductItem = { ...item, ...patch };

      if ('valorVentaSugerido' in patch && patch.valorVentaSugerido !== undefined) {
        merged.valorVentaManual = true;
        merged.margenPorcentaje = calculateMarginFromSalePrice(
          merged.precioUnitario,
          merged.afectoIgv,
          draft.preciosIncluyenIgv,
          merged.valorVentaSugerido,
        );
      } else if (
        'precioUnitario' in patch ||
        'afectoIgv' in patch ||
        'margenPorcentaje' in patch
      ) {
        if ('margenPorcentaje' in patch) {
          merged.valorVentaManual = false;
        }
        if (!merged.valorVentaManual) {
          merged.valorVentaSugerido = calculateSuggestedSalePrice(
            merged.precioUnitario,
            merged.afectoIgv,
            draft.preciosIncluyenIgv,
            merged.margenPorcentaje,
          );
        } else {
          merged.margenPorcentaje = calculateMarginFromSalePrice(
            merged.precioUnitario,
            merged.afectoIgv,
            draft.preciosIncluyenIgv,
            merged.valorVentaSugerido,
          );
        }
      }

      return merged;
    });

    onChangeDraft({ ...draft, items: nextItems });
  };

  const addNewItem = () => {
    const marginVal = Math.max(0, Number(globalMargin) || defaultMarginPercent);
    const newItem: ProductItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      nombre: '',
      cantidad: 1,
      unidad: 'UND',
      afectoIgv: true,
      precioUnitario: 0,
      margenPorcentaje: marginVal,
      valorVentaSugerido: 0,
      valorVentaManual: false,
    };
    onChangeDraft({ ...draft, items: [...draft.items, newItem] });
  };

  const removeItem = (id: string) => {
    onChangeDraft({
      ...draft,
      items: draft.items.filter((item) => item.id !== id),
    });
  };

  const applyGlobalMarginToAll = () => {
    const marginVal = Math.max(0, Number(globalMargin) || 0);
    const nextItems = draft.items.map((item) => ({
      ...item,
      margenPorcentaje: marginVal,
      valorVentaManual: false,
      valorVentaSugerido: calculateSuggestedSalePrice(
        item.precioUnitario,
        item.afectoIgv,
        draft.preciosIncluyenIgv,
        marginVal,
      ),
    }));
    onChangeDraft({ ...draft, items: nextItems });
  };

  const handleConfirmRegister = () => {
    if (!draft.numeroComprobante.trim()) {
      setValidationError('Ingresa el número de comprobante (por ejemplo: F001-00012345).');
      return;
    }
    if (!draft.fechaRegistro) {
      setValidationError('Selecciona la fecha de registro.');
      return;
    }
    if (draft.items.length === 0) {
      setValidationError('Agrega al menos un producto antes de registrar.');
      return;
    }
    const emptyNameIndex = draft.items.findIndex((i) => !i.nombre.trim());
    if (emptyNameIndex >= 0) {
      setValidationError(`El producto en la fila #${emptyNameIndex + 1} no tiene nombre.`);
      return;
    }
    const badQtyIndex = draft.items.findIndex((i) => !Number.isFinite(i.cantidad) || i.cantidad <= 0);
    if (badQtyIndex >= 0) {
      setValidationError(`La cantidad de la fila #${badQtyIndex + 1} debe ser mayor a 0.`);
      return;
    }

    onRegister({
      ...draft,
      numeroComprobante: draft.numeroComprobante.trim(),
      proveedor: draft.proveedor.trim(),
      rucProveedor: draft.rucProveedor.trim(),
      items: draft.items.map((item) => ({
        ...item,
        nombre: item.nombre.trim(),
        unidad: (item.unidad || 'UND').trim().toUpperCase(),
        cantidad: round2(item.cantidad),
        precioUnitario: round2(Math.max(0, item.precioUnitario)),
        valorVentaSugerido: round2(Math.max(0, item.valorVentaSugerido)),
      })),
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a subir
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Revisar y editar productos detectados
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verifica el número de comprobante, IGV (18%), precios unitarios y valor de venta sugerido.
            </p>
          </div>
        </div>

        {uploadedDoc && (
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showPreview ? 'Ocultar comprobante' : 'Ver comprobante'}
          </button>
        )}
      </div>

      {/* Local OCR Info Banner */}
      {(draft.extractionEngine === 'tesseract' || draft.extractionEngine === 'pdf-text') && (
        <div className="rounded-2xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/90 dark:bg-sky-950/40 px-4 py-3.5 text-xs text-sky-900 dark:text-sky-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Cpu className="h-4 w-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
              <div>
                <p className="font-semibold">
                  Extraído localmente con{' '}
                  {draft.extractionEngine === 'pdf-text' ? 'PDF.js (texto nativo)' : 'Tesseract.js (OCR)'}
                </p>
                <p className="text-sky-800 dark:text-sky-300/90 mt-0.5">
                  Revisa y edita el número de comprobante, cantidades, precios unitarios e IGV antes de registrar.
                </p>
              </div>
            </div>

            {draft.rawOcrText && (
              <button
                type="button"
                onClick={() => setShowRawOcr((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-slate-800"
              >
                {showRawOcr ? (
                  <>
                    Ocultar texto OCR
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Ver texto OCR leído
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          {showRawOcr && draft.rawOcrText && (
            <pre className="max-h-48 overflow-auto rounded-xl border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {draft.rawOcrText}
            </pre>
          )}
        </div>
      )}

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {uploadedDoc && showPreview && (
          <div className="lg:col-span-4 lg:sticky lg:top-20">
            <DocumentPreview document={uploadedDoc} />
          </div>
        )}

        <div className={uploadedDoc && showPreview ? 'lg:col-span-8 space-y-5' : 'lg:col-span-12 space-y-5'}>
          {/* Voucher Header Metadata */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Datos del comprobante</h2>
              {draft.isDemo && (
                <span className="rounded-full bg-sky-50 dark:bg-sky-950 border border-sky-200 dark:border-sky-800 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  Comprobante Demo
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Tipo de comprobante
                </label>
                <select
                  value={draft.tipoComprobante}
                  onChange={(e) => updateHeader('tipoComprobante', e.target.value as VoucherType)}
                  className={INPUT_CLASS}
                >
                  <option value="FACTURA">Factura Electrónica</option>
                  <option value="BOLETA">Boleta de Venta</option>
                  <option value="GUIA_REMISION">Guía de Remisión</option>
                  <option value="OTRO">Otro Comprobante</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  N° de comprobante <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={draft.numeroComprobante}
                  onChange={(e) => updateHeader('numeroComprobante', e.target.value)}
                  placeholder="Ej. F001-00012345"
                  className={`${INPUT_CLASS} font-mono font-medium`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Fecha de registro <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={draft.fechaRegistro}
                  onChange={(e) => updateHeader('fechaRegistro', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Moneda
                </label>
                <select
                  value={draft.moneda}
                  onChange={(e) => updateHeader('moneda', e.target.value as CurrencyCode)}
                  className={INPUT_CLASS}
                >
                  <option value="PEN">Soles (S/ PEN)</option>
                  <option value="USD">Dólares ($ USD)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Proveedor / Emisor (opcional)
                </label>
                <input
                  type="text"
                  value={draft.proveedor}
                  onChange={(e) => updateHeader('proveedor', e.target.value)}
                  placeholder="Razón social o tienda"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  RUC proveedor (opcional)
                </label>
                <input
                  type="text"
                  maxLength={11}
                  value={draft.rucProveedor}
                  onChange={(e) => updateHeader('rucProveedor', e.target.value)}
                  placeholder="20XXXXXXXXX"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Fecha emisión (doc.)
                </label>
                <input
                  type="date"
                  value={draft.fechaEmision}
                  onChange={(e) => updateHeader('fechaEmision', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* IGV Price Basis Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Base de precios unitarios del comprobante
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  En boletas suelen venir con IGV incluido; en facturas SUNAT suelen venir como Valor Unitario sin IGV.
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-900 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => updateHeader('preciosIncluyenIgv', true)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    draft.preciosIncluyenIgv
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Precios con IGV
                </button>
                <button
                  type="button"
                  onClick={() => updateHeader('preciosIncluyenIgv', false)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    !draft.preciosIncluyenIgv
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Valores sin IGV
                </button>
              </div>
            </div>
          </section>

          {/* Editable Products Table */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Detalle de productos ({draft.items.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Edita cualquier campo directamente antes de guardar en el sistema.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5">
                  <span className="text-xs text-slate-600 dark:text-slate-300">Margen global:</span>
                  <div className="relative w-16">
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={globalMargin}
                      onChange={(e) => setGlobalMargin(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-0.5 pr-5 text-xs font-semibold text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
                    />
                    <Percent className="h-3 w-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <button
                    type="button"
                    onClick={applyGlobalMarginToAll}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-sky-400"
                    title="Recalcular el valor de venta sugerido de todos los productos con este margen"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Aplicar a todos
                  </button>
                </div>

                <button
                  type="button"
                  onClick={addNewItem}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  Agregar producto
                </button>
              </div>
            </div>

            {itemsMissingPrice > 0 && (
              <div className="flex items-center gap-2.5 border-b border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Hay <strong>{itemsMissingPrice}</strong> producto(s) con precio unitario en 0.00 (común en Guías de Remisión). Puedes completarlos ahora o registrarlos así.
                </span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    <th className="py-3 pl-5 pr-2">Producto</th>
                    <th className="py-3 px-2 w-24">Cant.</th>
                    <th className="py-3 px-2 w-20">Und.</th>
                    <th className="py-3 px-2 w-28 text-center">IGV (18%)</th>
                    <th className="py-3 px-2 w-32">
                      {draft.preciosIncluyenIgv ? 'P. Unit. (c/IGV)' : 'V. Unit. (s/IGV)'}
                    </th>
                    <th className="py-3 px-2 w-22">Margen %</th>
                    <th className="py-3 px-2 w-34">Valor Venta Sug.</th>
                    <th className="py-3 pl-2 pr-4 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {draft.items.map((item) => {
                    const effectiveCost = getEffectiveUnitCost(
                      item.precioUnitario,
                      item.afectoIgv,
                      draft.preciosIncluyenIgv,
                    );
                    const showCostHint = !draft.preciosIncluyenIgv && item.afectoIgv && item.precioUnitario > 0;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 align-top">
                        <td className="py-2.5 pl-5 pr-2">
                          <input
                            type="text"
                            value={item.nombre}
                            onChange={(e) => updateItem(item.id, { nombre: e.target.value })}
                            placeholder="Nombre del producto"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                          />
                        </td>

                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0.01}
                            step="any"
                            value={item.cantidad}
                            onChange={(e) =>
                              updateItem(item.id, {
                                cantidad: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                          />
                        </td>

                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={item.unidad}
                            onChange={(e) => updateItem(item.id, { unidad: e.target.value })}
                            placeholder="UND"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs uppercase font-medium text-slate-700 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
                          />
                        </td>

                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, { afectoIgv: !item.afectoIgv })}
                            className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-semibold transition w-full ${
                              item.afectoIgv
                                ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60'
                                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                            }`}
                            title="Haz clic para alternar entre Afecto a IGV (18%) y Exonerado/Inafecto"
                          >
                            {item.afectoIgv ? 'Sí · IGV' : 'No · Exon.'}
                          </button>
                        </td>

                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={item.precioUnitario}
                            onChange={(e) =>
                              updateItem(item.id, {
                                precioUnitario: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className={`w-full rounded-lg border px-2.5 py-1.5 text-sm tabular-nums font-medium focus:border-sky-500 focus:outline-none ${
                              item.precioUnitario <= 0
                                ? 'border-amber-400 dark:border-amber-600 bg-amber-50/70 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                            }`}
                          />
                          {showCostHint && (
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                              c/IGV: {formatCurrency(effectiveCost, draft.moneda)}
                            </p>
                          )}
                        </td>

                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            step="0.5"
                            value={item.margenPorcentaje}
                            onChange={(e) =>
                              updateItem(item.id, {
                                margenPorcentaje: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm tabular-nums text-slate-700 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
                          />
                        </td>

                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={item.valorVentaSugerido}
                            onChange={(e) =>
                              updateItem(item.id, {
                                valorVentaSugerido: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/50 px-2.5 py-1.5 text-sm tabular-nums font-semibold text-emerald-900 dark:text-emerald-200 focus:border-emerald-500 focus:outline-none"
                          />
                          {item.valorVentaManual && (
                            <p className="mt-0.5 text-[10px] text-emerald-700 dark:text-emerald-400">
                              Editado manual
                            </p>
                          )}
                        </td>

                        <td className="py-2.5 pl-2 pr-4">
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 transition"
                            title="Eliminar producto"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals Summary Strip */}
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-5 py-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Op. Gravada</span>
                  <span className="mt-0.5 block text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(totals.opGravada, draft.moneda)}
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Op. Exonerada</span>
                  <span className="mt-0.5 block text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(totals.opExonerada, draft.moneda)}
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">IGV (18%)</span>
                  <span className="mt-0.5 block text-sm font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                    {formatCurrency(totals.totalIgv, draft.moneda)}
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
                  <span className="text-slate-500 dark:text-slate-400 block">Total Compra</span>
                  <span className="mt-0.5 block text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(totals.totalCompra, draft.moneda)}
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 p-3">
                  <span className="text-emerald-700 dark:text-emerald-300 block">Venta Sugerida</span>
                  <span className="mt-0.5 block text-sm font-bold tabular-nums text-emerald-900 dark:text-emerald-200">
                    {formatCurrency(totals.totalVentaSugerida, draft.moneda)}
                  </span>
                </div>
                <div className="rounded-xl bg-emerald-600 p-3 text-white">
                  <span className="text-emerald-100 block">Ganancia Est.</span>
                  <span className="mt-0.5 block text-sm font-bold tabular-nums">
                    {formatCurrency(totals.gananciaEstimada, draft.moneda)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {validationError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-xs font-medium text-rose-800 dark:text-rose-200">
              {validationError}
            </div>
          )}

          {/* Confirm CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 shadow-xs">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Se registrarán <strong className="text-slate-900 dark:text-white">{draft.items.length}</strong> producto(s) ({totals.totalUnits} unid.) bajo el comprobante{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {draft.numeroComprobante || 'S/N'}
              </span>
              .
            </div>
            <button
              type="button"
              onClick={handleConfirmRegister}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Registrar en el sistema
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
