export type VoucherType = 'FACTURA' | 'BOLETA' | 'GUIA_REMISION' | 'OTRO';

export type CurrencyCode = 'PEN' | 'USD';

export interface ProductItem {
  id: string;
  nombre: string;
  cantidad: number;
  unidad: string;
  afectoIgv: boolean;
  precioUnitario: number;
  margenPorcentaje: number;
  valorVentaSugerido: number;
  valorVentaManual: boolean;
}

export type ExtractionEngine = 'tesseract' | 'pdf-text' | 'demo' | 'manual';

export interface VoucherDraft {
  tipoComprobante: VoucherType;
  numeroComprobante: string;
  fechaRegistro: string; // YYYY-MM-DD
  fechaEmision: string; // YYYY-MM-DD or ''
  proveedor: string;
  rucProveedor: string;
  moneda: CurrencyCode;
  preciosIncluyenIgv: boolean;
  items: ProductItem[];
  notas: string;
  sourceFileName: string;
  sourceMimeType: string;
  isDemo?: boolean;
  extractionEngine?: ExtractionEngine;
  rawOcrText?: string;
}

export interface RegisteredVoucher extends VoucherDraft {
  id: string;
  registeredAtIso: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  defaultMarginPercent: number;
  theme: ThemeMode;
}

export interface UploadedDocument {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  previewUrl: string;
  isPdf: boolean;
  isDemo?: boolean;
  demoId?: string;
}

export interface ExtractionResult {
  tipo_comprobante: VoucherType;
  numero_comprobante: string;
  fecha_emision?: string;
  proveedor?: string;
  ruc_proveedor?: string;
  moneda: CurrencyCode;
  precios_incluyen_igv: boolean;
  notas?: string;
  items: Array<{
    nombre: string;
    cantidad: number;
    unidad?: string;
    afecto_igv: boolean;
    precio_unitario: number;
  }>;
}
