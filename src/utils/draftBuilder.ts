import type {
  ExtractionResult,
  ProductItem,
  UploadedDocument,
  VoucherDraft,
  VoucherType,
} from '../types/voucher';
import { calculateSuggestedSalePrice, getTodayIsoDate, round2 } from './pricing';

function createItemId(): string {
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeVoucherType(raw?: string): VoucherType {
  const upper = (raw || '').toUpperCase();
  if (upper === 'FACTURA') return 'FACTURA';
  if (upper === 'BOLETA') return 'BOLETA';
  if (upper === 'GUIA_REMISION') return 'GUIA_REMISION';
  return 'OTRO';
}

export function buildDraftFromExtraction(
  extracted: ExtractionResult,
  doc: UploadedDocument,
  defaultMarginPercent: number,
): VoucherDraft {
  const preciosIncluyenIgv = Boolean(extracted.precios_incluyen_igv);
  const safeMargin = Number.isFinite(defaultMarginPercent) ? defaultMarginPercent : 30;

  const items: ProductItem[] = (extracted.items || []).map((rawItem) => {
    const precioUnitario = round2(Math.max(0, Number(rawItem.precio_unitario) || 0));
    const cantidad = round2(Math.max(0.01, Number(rawItem.cantidad) || 1));
    const afectoIgv = typeof rawItem.afecto_igv === 'boolean' ? rawItem.afecto_igv : true;

    return {
      id: createItemId(),
      nombre: (rawItem.nombre || 'Producto sin nombre').trim(),
      cantidad,
      unidad: (rawItem.unidad || 'UND').trim().toUpperCase(),
      afectoIgv,
      precioUnitario,
      margenPorcentaje: safeMargin,
      valorVentaSugerido: calculateSuggestedSalePrice(
        precioUnitario,
        afectoIgv,
        preciosIncluyenIgv,
        safeMargin,
      ),
      valorVentaManual: false,
    };
  });

  return {
    tipoComprobante: normalizeVoucherType(extracted.tipo_comprobante),
    numeroComprobante: (extracted.numero_comprobante || '').trim(),
    fechaRegistro: getTodayIsoDate(),
    fechaEmision: (extracted.fecha_emision || '').trim(),
    proveedor: (extracted.proveedor || '').trim(),
    rucProveedor: (extracted.ruc_proveedor || '').trim(),
    moneda: extracted.moneda === 'USD' ? 'USD' : 'PEN',
    preciosIncluyenIgv,
    items:
      items.length > 0
        ? items
        : [
            {
              id: createItemId(),
              nombre: '',
              cantidad: 1,
              unidad: 'UND',
              afectoIgv: true,
              precioUnitario: 0,
              margenPorcentaje: safeMargin,
              valorVentaSugerido: 0,
              valorVentaManual: false,
            },
          ],
    notas: (extracted.notas || '').trim(),
    sourceFileName: doc.fileName,
    sourceMimeType: doc.mimeType,
    isDemo: doc.isDemo,
  };
}
