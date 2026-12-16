import type { CurrencyCode, ProductItem, VoucherType } from '../types/voucher';

export const PERU_IGV_RATE = 0.18;

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'PEN'): string {
  const symbol = currency === 'USD' ? '$' : 'S/';
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol} ${safe.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getVoucherTypeLabel(type: VoucherType): string {
  switch (type) {
    case 'FACTURA':
      return 'Factura Electrónica';
    case 'BOLETA':
      return 'Boleta de Venta';
    case 'GUIA_REMISION':
      return 'Guía de Remisión';
    default:
      return 'Otro Comprobante';
  }
}

/**
 * Costo unitario efectivo con IGV incluido (lo que realmente cuesta adquirir cada unidad).
 */
export function getEffectiveUnitCost(
  precioUnitario: number,
  afectoIgv: boolean,
  preciosIncluyenIgv: boolean,
): number {
  const safePrice = Math.max(0, Number.isFinite(precioUnitario) ? precioUnitario : 0);
  if (!afectoIgv) return round2(safePrice);
  return preciosIncluyenIgv ? round2(safePrice) : round2(safePrice * (1 + PERU_IGV_RATE));
}

/**
 * Valor unitario sin IGV (base imponible).
 */
export function getUnitBaseWithoutIgv(
  precioUnitario: number,
  afectoIgv: boolean,
  preciosIncluyenIgv: boolean,
): number {
  const safePrice = Math.max(0, Number.isFinite(precioUnitario) ? precioUnitario : 0);
  if (!afectoIgv) return round2(safePrice);
  return preciosIncluyenIgv ? round2(safePrice / (1 + PERU_IGV_RATE)) : round2(safePrice);
}

/**
 * Calcula el valor de venta sugerido a partir del costo unitario efectivo y el margen %.
 */
export function calculateSuggestedSalePrice(
  precioUnitario: number,
  afectoIgv: boolean,
  preciosIncluyenIgv: boolean,
  margenPorcentaje: number,
): number {
  const unitCost = getEffectiveUnitCost(precioUnitario, afectoIgv, preciosIncluyenIgv);
  if (unitCost <= 0) return 0;
  const safeMargin = Number.isFinite(margenPorcentaje) ? margenPorcentaje : 0;
  return round2(unitCost * (1 + safeMargin / 100));
}

/**
 * Calcula el margen % real cuando el usuario edita manualmente el valor de venta sugerido.
 */
export function calculateMarginFromSalePrice(
  precioUnitario: number,
  afectoIgv: boolean,
  preciosIncluyenIgv: boolean,
  valorVentaSugerido: number,
): number {
  const unitCost = getEffectiveUnitCost(precioUnitario, afectoIgv, preciosIncluyenIgv);
  if (unitCost <= 0) return 0;
  return round2(((valorVentaSugerido - unitCost) / unitCost) * 100);
}

export interface VoucherTotals {
  totalItems: number;
  totalUnits: number;
  opGravada: number;
  opExonerada: number;
  totalIgv: number;
  totalCompra: number;
  totalVentaSugerida: number;
  gananciaEstimada: number;
}

export function calculateVoucherTotals(
  items: ProductItem[],
  preciosIncluyenIgv: boolean,
): VoucherTotals {
  let totalUnits = 0;
  let gravadoRaw = 0;
  let opExonerada = 0;
  let totalVentaSugerida = 0;

  for (const item of items) {
    const qty = Math.max(0, Number.isFinite(item.cantidad) ? item.cantidad : 0);
    const price = Math.max(0, Number.isFinite(item.precioUnitario) ? item.precioUnitario : 0);
    totalUnits += qty;

    const lineAmount = qty * price;
    if (item.afectoIgv) {
      gravadoRaw += lineAmount;
    } else {
      opExonerada += lineAmount;
    }

    const lineSale =
      qty * Math.max(0, Number.isFinite(item.valorVentaSugerido) ? item.valorVentaSugerido : 0);
    totalVentaSugerida += lineSale;
  }

  opExonerada = round2(opExonerada);
  let opGravada: number;
  let totalIgv: number;
  let totalCompra: number;

  if (preciosIncluyenIgv) {
    const totalGravadoConIgv = round2(gravadoRaw);
    opGravada = round2(totalGravadoConIgv / (1 + PERU_IGV_RATE));
    totalIgv = round2(totalGravadoConIgv - opGravada);
    totalCompra = round2(totalGravadoConIgv + opExonerada);
  } else {
    opGravada = round2(gravadoRaw);
    totalIgv = round2(opGravada * PERU_IGV_RATE);
    totalCompra = round2(opGravada + totalIgv + opExonerada);
  }

  totalVentaSugerida = round2(totalVentaSugerida);
  const gananciaEstimada = round2(totalVentaSugerida - totalCompra);

  return {
    totalItems: items.length,
    totalUnits: round2(totalUnits),
    opGravada,
    opExonerada,
    totalIgv,
    totalCompra,
    totalVentaSugerida,
    gananciaEstimada,
  };
}
