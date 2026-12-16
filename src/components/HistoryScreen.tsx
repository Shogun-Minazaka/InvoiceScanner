import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { RegisteredVoucher, VoucherType } from '../types/voucher';
import {
  calculateVoucherTotals,
  formatCurrency,
  getEffectiveUnitCost,
  getVoucherTypeLabel,
} from '../utils/pricing';
import { exportVouchersToCsv, exportVouchersToExcel } from '../services/exportService';

interface HistoryScreenProps {
  vouchers: RegisteredVoucher[];
  onDeleteVoucher: (id: string) => void;
  onClearAll: () => void;
  onStartNewScan: () => void;
}

export function HistoryScreen({
  vouchers,
  onDeleteVoucher,
  onClearAll,
  onStartNewScan,
}: HistoryScreenProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | VoucherType>('ALL');
  const [viewMode, setViewMode] = useState<'vouchers' | 'products'>('vouchers');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (typeFilter !== 'ALL' && v.tipoComprobante !== typeFilter) return false;
      if (!q) return true;
      const headerMatch =
        v.numeroComprobante.toLowerCase().includes(q) ||
        v.proveedor.toLowerCase().includes(q) ||
        v.rucProveedor.toLowerCase().includes(q) ||
        v.fechaRegistro.includes(q);
      const itemMatch = v.items.some((item) => item.nombre.toLowerCase().includes(q));
      return headerMatch || itemMatch;
    });
  }, [vouchers, search, typeFilter]);

  const flatProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: Array<{
      voucher: RegisteredVoucher;
      item: RegisteredVoucher['items'][number];
    }> = [];

    for (const v of filteredVouchers) {
      for (const item of v.items) {
        if (
          !q ||
          item.nombre.toLowerCase().includes(q) ||
          v.numeroComprobante.toLowerCase().includes(q) ||
          v.proveedor.toLowerCase().includes(q)
        ) {
          list.push({ voucher: v, item });
        }
      }
    }
    return list;
  }, [filteredVouchers, search]);

  const stats = useMemo(() => {
    let totalProducts = 0;
    let totalPenCompra = 0;
    let totalPenVenta = 0;
    let totalIgvItems = 0;

    for (const v of filteredVouchers) {
      totalProducts += v.items.length;
      totalIgvItems += v.items.filter((i) => i.afectoIgv).length;
      if (v.moneda === 'PEN') {
        const t = calculateVoucherTotals(v.items, v.preciosIncluyenIgv);
        totalPenCompra += t.totalCompra;
        totalPenVenta += t.totalVentaSugerida;
      }
    }

    return { totalProducts, totalPenCompra, totalPenVenta, totalIgvItems };
  }, [filteredVouchers]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (vouchers.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 mb-4">
          <FileText className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Aún no hay comprobantes registrados</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Escanea una factura, boleta o guía de remisión (o prueba con el Modo Demo) para empezar a registrar tus productos en el sistema.
        </p>
        <button
          type="button"
          onClick={onStartNewScan}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          Escanear primer comprobante
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Registros en el sistema</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Guardados localmente en tu navegador. Exporta cuando quieras a Excel (.xlsx) o CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filteredVouchers.length === 0}
            onClick={() => exportVouchersToExcel(filteredVouchers)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 shadow-xs"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar Excel (.xlsx)
          </button>
          <button
            type="button"
            disabled={filteredVouchers.length === 0}
            onClick={() => exportVouchersToCsv(filteredVouchers)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onStartNewScan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-sky-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" />
            Nuevo escaneo
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-slate-400">Comprobantes</span>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {filteredVouchers.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-slate-400">Productos registrados</span>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.totalProducts}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {stats.totalIgvItems} afectos a IGV · {stats.totalProducts - stats.totalIgvItems} exon.
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-slate-400">Compra acumulada (PEN)</span>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(stats.totalPenCompra, 'PEN')}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/50 p-4 shadow-xs">
          <span className="text-xs text-emerald-800 dark:text-emerald-300">Venta sugerida (PEN)</span>
          <p className="mt-1 text-xl font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
            {formatCurrency(stats.totalPenVenta, 'PEN')}
          </p>
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto, N° comprobante o proveedor..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | VoucherType)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="ALL">Todos los tipos</option>
            <option value="FACTURA">Facturas</option>
            <option value="BOLETA">Boletas</option>
            <option value="GUIA_REMISION">Guías de Remisión</option>
            <option value="OTRO">Otros</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('vouchers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                viewMode === 'vouchers'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Por comprobante
            </button>
            <button
              type="button"
              onClick={() => setViewMode('products')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                viewMode === 'products'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Todos los productos
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredVouchers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No hay resultados que coincidan con tu búsqueda.
        </div>
      ) : viewMode === 'vouchers' ? (
        <div className="space-y-3">
          {filteredVouchers.map((voucher) => {
            const isExpanded = expandedIds[voucher.id] ?? true;
            const totals = calculateVoucherTotals(voucher.items, voucher.preciosIncluyenIgv);

            return (
              <div
                key={voucher.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-slate-50/70 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleExpand(voucher.id)}
                      className="rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {voucher.numeroComprobante}
                        </span>
                        <span className="rounded-md bg-slate-200/80 dark:bg-slate-700 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          {getVoucherTypeLabel(voucher.tipoComprobante)}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Reg: {voucher.fechaRegistro}
                        </span>
                      </div>
                      {(voucher.proveedor || voucher.rucProveedor) && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                          {voucher.proveedor}
                          {voucher.rucProveedor ? ` · RUC ${voucher.rucProveedor}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs">
                      <div className="font-semibold text-slate-900 dark:text-white tabular-nums">
                        Compra: {formatCurrency(totals.totalCompra, voucher.moneda)}
                      </div>
                      <div className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                        Venta sug.: {formatCurrency(totals.totalVentaSugerida, voucher.moneda)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        exportVouchersToExcel(
                          [voucher],
                          `comprobante_${voucher.numeroComprobante.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
                        )
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700"
                      title="Exportar este comprobante a Excel"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteVoucher(voucher.id)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800"
                      title="Eliminar registro"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                          <th className="py-2.5 pl-5 pr-2">Producto</th>
                          <th className="py-2.5 px-2 text-right">Cant.</th>
                          <th className="py-2.5 px-2 text-center">Afecto IGV</th>
                          <th className="py-2.5 px-2 text-right">P. Unitario</th>
                          <th className="py-2.5 px-2 text-right">Costo Efectivo</th>
                          <th className="py-2.5 px-2 text-right">Margen</th>
                          <th className="py-2.5 pl-2 pr-5 text-right">Valor Venta Sug.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {voucher.items.map((item) => {
                          const effectiveCost = getEffectiveUnitCost(
                            item.precioUnitario,
                            item.afectoIgv,
                            voucher.preciosIncluyenIgv,
                          );
                          return (
                            <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-2.5 pl-5 pr-2 font-medium text-slate-800 dark:text-slate-200">
                                {item.nombre}
                              </td>
                              <td className="py-2.5 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                {item.cantidad} {item.unidad}
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <span
                                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    item.afectoIgv
                                      ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  }`}
                                >
                                  {item.afectoIgv ? 'Sí (18%)' : 'No (Exon.)'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                {formatCurrency(item.precioUnitario, voucher.moneda)}
                              </td>
                              <td className="py-2.5 px-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                {formatCurrency(effectiveCost, voucher.moneda)}
                              </td>
                              <td className="py-2.5 px-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                {item.margenPorcentaje}%
                              </td>
                              <td className="py-2.5 pl-2 pr-5 text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                                {formatCurrency(item.valorVentaSugerido, voucher.moneda)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                  <th className="py-3 pl-5 pr-2">Fecha Reg.</th>
                  <th className="py-3 px-2">N° Comprobante</th>
                  <th className="py-3 px-2">Producto</th>
                  <th className="py-3 px-2 text-right">Cant.</th>
                  <th className="py-3 px-2 text-center">IGV</th>
                  <th className="py-3 px-2 text-right">Precio Unit.</th>
                  <th className="py-3 pl-2 pr-5 text-right">Valor Venta Sug.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {flatProducts.map(({ voucher, item }) => (
                  <tr key={`${voucher.id}_${item.id}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pl-5 pr-2 tabular-nums text-slate-600 dark:text-slate-400">
                      {voucher.fechaRegistro}
                    </td>
                    <td className="py-2.5 px-2 font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {voucher.numeroComprobante}
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-900 dark:text-white">{item.nombre}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {item.cantidad} {item.unidad}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.afectoIgv
                            ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {item.afectoIgv ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(item.precioUnitario, voucher.moneda)}
                    </td>
                    <td className="py-2.5 pl-2 pr-5 text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(item.valorVentaSugerido, voucher.moneda)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clear All Danger Zone */}
      <div className="flex items-center justify-end pt-2">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="text-xs font-medium text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
          >
            Limpiar todo el historial local
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2 text-xs text-rose-800 dark:text-rose-200">
            <span>¿Eliminar los {vouchers.length} registros guardados?</span>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
            >
              Sí, eliminar
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 px-2.5 py-1 font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
