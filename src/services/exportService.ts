import * as XLSX from 'xlsx';
import type { RegisteredVoucher } from '../types/voucher';
import {
  calculateVoucherTotals,
  getEffectiveUnitCost,
  getVoucherTypeLabel,
  round2,
} from '../utils/pricing';

interface ExportProductRow {
  'Fecha Registro': string;
  'Tipo Comprobante': string;
  'N° Comprobante': string;
  'Fecha Emisión': string;
  Proveedor: string;
  RUC: string;
  Moneda: string;
  Producto: string;
  Cantidad: number;
  Unidad: string;
  'Afecto IGV (18%)': string;
  'Precio Unitario': number;
  'Precios Incluyen IGV': string;
  'Costo Unit. Efectivo': number;
  'Margen (%)': number;
  'Valor Venta Sugerido': number;
  'Total Compra Línea': number;
  'Total Venta Sugerida Línea': number;
}

function flattenVouchersToRows(vouchers: RegisteredVoucher[]): ExportProductRow[] {
  const rows: ExportProductRow[] = [];

  for (const v of vouchers) {
    for (const item of v.items) {
      const unitCost = getEffectiveUnitCost(item.precioUnitario, item.afectoIgv, v.preciosIncluyenIgv);
      rows.push({
        'Fecha Registro': v.fechaRegistro,
        'Tipo Comprobante': getVoucherTypeLabel(v.tipoComprobante),
        'N° Comprobante': v.numeroComprobante || 'S/N',
        'Fecha Emisión': v.fechaEmision || '',
        Proveedor: v.proveedor || '',
        RUC: v.rucProveedor || '',
        Moneda: v.moneda,
        Producto: item.nombre,
        Cantidad: item.cantidad,
        Unidad: item.unidad || 'UND',
        'Afecto IGV (18%)': item.afectoIgv ? 'Sí' : 'No',
        'Precio Unitario': round2(item.precioUnitario),
        'Precios Incluyen IGV': v.preciosIncluyenIgv ? 'Sí' : 'No',
        'Costo Unit. Efectivo': unitCost,
        'Margen (%)': round2(item.margenPorcentaje),
        'Valor Venta Sugerido': round2(item.valorVentaSugerido),
        'Total Compra Línea': round2(item.cantidad * unitCost),
        'Total Venta Sugerida Línea': round2(item.cantidad * item.valorVentaSugerido),
      });
    }
  }

  return rows;
}

export function exportVouchersToExcel(
  vouchers: RegisteredVoucher[],
  fileNamePrefix = 'comprobantes_peru',
): void {
  const productRows = flattenVouchersToRows(vouchers);
  const summaryRows = vouchers.map((v) => {
    const totals = calculateVoucherTotals(v.items, v.preciosIncluyenIgv);
    return {
      'Fecha Registro': v.fechaRegistro,
      'Tipo Comprobante': getVoucherTypeLabel(v.tipoComprobante),
      'N° Comprobante': v.numeroComprobante || 'S/N',
      'Fecha Emisión': v.fechaEmision || '',
      Proveedor: v.proveedor || '',
      RUC: v.rucProveedor || '',
      Moneda: v.moneda,
      'Cant. Productos': totals.totalItems,
      'Op. Gravada': totals.opGravada,
      'Op. Exonerada/Inafecta': totals.opExonerada,
      'IGV (18%)': totals.totalIgv,
      'Total Compra': totals.totalCompra,
      'Total Venta Sugerida': totals.totalVentaSugerida,
      'Ganancia Estimada': totals.gananciaEstimada,
    };
  });

  const workbook = XLSX.utils.book_new();
  const wsProducts = XLSX.utils.json_to_sheet(productRows);
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);

  wsProducts['!cols'] = [
    { wch: 14 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 28 },
    { wch: 14 },
    { wch: 8 },
    { wch: 36 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 15 },
    { wch: 18 },
    { wch: 18 },
    { wch: 12 },
    { wch: 20 },
    { wch: 18 },
    { wch: 24 },
  ];

  wsSummary['!cols'] = [
    { wch: 14 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 28 },
    { wch: 14 },
    { wch: 8 },
    { wch: 15 },
    { wch: 14 },
    { wch: 20 },
    { wch: 12 },
    { wch: 14 },
    { wch: 20 },
    { wch: 18 },
  ];

  XLSX.utils.book_append_sheet(workbook, wsProducts, 'Productos');
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Comprobantes');

  const dateStamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${fileNamePrefix}_${dateStamp}.xlsx`);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportVouchersToCsv(
  vouchers: RegisteredVoucher[],
  fileNamePrefix = 'comprobantes_peru',
): void {
  const rows = flattenVouchersToRows(vouchers);
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]) as Array<keyof ExportProductRow>;
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];

  // UTF-8 BOM ensures Microsoft Excel renders Spanish accents properly
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${fileNamePrefix}_${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
