import { GoogleGenAI } from '@google/genai';
import type {
  AppSettings,
  ExtractionResult,
  ProductItem,
  UploadedDocument,
  VoucherDraft,
  VoucherType,
} from '../types/voucher';
import { calculateSuggestedSalePrice, getTodayIsoDate, round2 } from '../utils/pricing';
import { DEMO_VOUCHERS } from './demoData';
import {
  extractVoucherWithTesseract,
  type ScanProgressCallback,
} from './tesseractService';

const PERU_EXTRACTION_PROMPT = `Eres un experto contable en comprobantes de pago de Perú (SUNAT: Facturas Electrónicas, Boletas de Venta, Guías de Remisión, Recibos y Notas).
Analiza cuidadosamente el documento adjunto (imagen o PDF) y extrae TODOS los datos del comprobante y cada línea de producto o bien del detalle.

Reglas estrictas para Perú:
1. tipo_comprobante: clasifica como "FACTURA", "BOLETA", "GUIA_REMISION" u "OTRO".
2. numero_comprobante: extrae la serie y correlativo exactos (ej. "F001-00012345", "B001-0000456", "E001-123", "T001-000089"). Si no es visible, deja "".
3. fecha_emision: formato YYYY-MM-DD si aparece en el documento; si no, "".
4. moneda: "PEN" para Soles (S/, PEN, SOLES) o "USD" para Dólares ($, USD, US$). Por defecto "PEN".
5. precios_incluyen_igv:
   - true si la columna de precio unitario en el detalle YA incluye el IGV (muy común en Boletas y tickets).
   - false si la columna muestra "Valor Unitario" sin IGV y el IGV (18%) se suma al final sobre la Op. Gravada (muy común en Facturas SUNAT).
6. Para cada producto en "items":
   - nombre: descripción limpia y completa del producto/servicio.
   - cantidad: número positivo (por defecto 1 si no se indica).
   - unidad: unidad de medida corta ("UND", "KG", "CAJA", "PACK", "SACO", "LT", etc.; por defecto "UND").
   - afecto_igv: true si el ítem está gravado con IGV (18%), false si figura como EXONERADO, INAFECTO, o si el total del comprobante solo tiene Op. Exonerada/Inafecta con IGV = 0.
   - precio_unitario: precio o valor unitario numérico del producto. Si es una Guía de Remisión sin precios, coloca 0. Si solo aparece el importe total de la línea y la cantidad > 0, divide importe / cantidad.
7. No inventes productos que no existan en el documento. Devuelve únicamente JSON válido según el esquema.`;

const EXTRACTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    tipo_comprobante: {
      type: 'string',
      enum: ['FACTURA', 'BOLETA', 'GUIA_REMISION', 'OTRO'],
      description: 'Tipo de comprobante SUNAT de Perú.',
    },
    numero_comprobante: {
      type: 'string',
      description: 'Serie y número del comprobante (ej. F001-00012345).',
    },
    fecha_emision: {
      type: 'string',
      description: 'Fecha de emisión en formato YYYY-MM-DD o vacío.',
    },
    proveedor: {
      type: 'string',
      description: 'Razón social o nombre comercial del emisor/proveedor.',
    },
    ruc_proveedor: {
      type: 'string',
      description: 'Número de RUC de 11 dígitos del proveedor si aparece.',
    },
    moneda: {
      type: 'string',
      enum: ['PEN', 'USD'],
      description: 'Moneda del comprobante (PEN o USD).',
    },
    precios_incluyen_igv: {
      type: 'boolean',
      description: 'true si los precios unitarios del detalle ya incluyen IGV (18%), false si son valores sin IGV.',
    },
    notas: {
      type: 'string',
      description: 'Observación breve si faltan precios o hay algún detalle relevante.',
    },
    items: {
      type: 'array',
      description: 'Lista de productos o bienes detectados en el detalle del comprobante.',
      items: {
        type: 'object',
        properties: {
          nombre: { type: 'string', description: 'Nombre o descripción del producto.' },
          cantidad: { type: 'number', description: 'Cantidad numérica del producto.' },
          unidad: { type: 'string', description: 'Unidad de medida (UND, KG, CAJA, etc.).' },
          afecto_igv: {
            type: 'boolean',
            description: 'true si está afecto al IGV 18% (gravado), false si es exonerado o inafecto.',
          },
          precio_unitario: {
            type: 'number',
            description: 'Precio o valor unitario numérico (0 si es guía sin precio).',
          },
        },
        required: ['nombre', 'cantidad', 'afecto_igv', 'precio_unitario'],
      },
    },
  },
  required: [
    'tipo_comprobante',
    'numero_comprobante',
    'moneda',
    'precios_incluyen_igv',
    'items',
  ],
};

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

function shouldFallbackToTesseract(errorMessage: string): boolean {
  return /503|502|504|500|429|high demand|overloaded|unavailable|temporar|quota|rate.?limit|resource_exhausted|failed to fetch|network|timeout|timed out|abort/i.test(
    errorMessage,
  );
}

export async function extractVoucherFromDocument(
  doc: UploadedDocument,
  settings: AppSettings,
  onProgress?: ScanProgressCallback,
): Promise<VoucherDraft> {
  // Handle built-in demo presets without requiring an API key
  if (doc.isDemo && doc.demoId) {
    const preset = DEMO_VOUCHERS.find((p) => p.id === doc.demoId);
    if (!preset) {
      throw new Error('No se encontró el comprobante de demostración seleccionado.');
    }
    onProgress?.('Cargando comprobante de demostración...');
    await new Promise((resolve) => setTimeout(resolve, 650));
    const demoDraft = buildDraftFromExtraction(preset.extraction, doc, settings.defaultMarginPercent);
    return { ...demoDraft, extractionEngine: 'demo' };
  }

  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error(
      'Configura tu API Key gratuita de Gemini en "Configuración" para escanear con IA, o usa el botón "OCR Local (Tesseract)".',
    );
  }

  onProgress?.(`Consultando Gemini (${settings.geminiModel}) — 1 solo intento...`);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 15000,
      retryOptions: {
        attempts: 1,
        httpStatusCodes: [],
      },
    },
  });

  const mediaInput = doc.isPdf
    ? {
        type: 'document' as const,
        data: doc.base64Data,
        mime_type: 'application/pdf' as const,
      }
    : {
        type: 'image' as const,
        data: doc.base64Data,
        mime_type: (doc.mimeType || 'image/jpeg') as
          | 'image/jpeg'
          | 'image/png'
          | 'image/webp'
          | 'image/gif',
      };

  try {
    const interaction = await ai.interactions.create(
      {
        model: settings.geminiModel,
        store: false,
        input: [
          { type: 'text', text: PERU_EXTRACTION_PROMPT },
          mediaInput,
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: EXTRACTION_JSON_SCHEMA,
        },
      },
      {
        retries: { strategy: 'none' },
        retry_codes: [],
        timeout_ms: 15000,
      },
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new Error('503 Respuesta vacía de Gemini.');
    }

    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson) as ExtractionResult;
    const draft = buildDraftFromExtraction(parsed, doc, settings.defaultMarginPercent);
    return { ...draft, extractionEngine: 'gemini' };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    if (message.includes('API_KEY_INVALID') || message.includes('401') || message.includes('403')) {
      throw new Error(
        'La API Key de Gemini no es válida o no tiene permisos. Verifica tu clave en Google AI Studio o usa "OCR Local (Tesseract)".',
      );
    }

    // Automatic fallback to Tesseract.js on 503 / high demand / quota / transient failures
    if (shouldFallbackToTesseract(message)) {
      const shortReason = message.includes('503')
        ? 'Error 503 (alta demanda temporal en Gemini)'
        : message.includes('429') || message.toLowerCase().includes('quota')
          ? 'Límite temporal del Free Tier de Gemini (429)'
          : 'Gemini no disponible temporalmente';

      onProgress?.(`${shortReason}. Activando respaldo con Tesseract.js...`);
      return await extractVoucherWithTesseract(
        doc,
        settings.defaultMarginPercent,
        onProgress,
        shortReason,
      );
    }

    throw new Error(`Error al escanear el comprobante con Gemini: ${message}`);
  }
}
