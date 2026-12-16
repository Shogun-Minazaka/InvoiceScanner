import * as pdfjsLib from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';
import type {
  CurrencyCode,
  ExtractionEngine,
  ExtractionResult,
  UploadedDocument,
  VoucherDraft,
  VoucherType,
} from '../types/voucher';
import { round2 } from '../utils/pricing';
import { buildDraftFromExtraction } from '../utils/draftBuilder';
import { DEMO_VOUCHERS } from './demoData';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export type ScanProgressCallback = (message: string) => void;

const SKIP_LINE_PATTERNS = [
  /^(sub\s*total|subtotal|op\.?\s*grav|op\.?\s*exon|op\.?\s*inaf|i\.?g\.?v\.?|igv\b|icbper|importe\s*total|total\s*a\s*pagar|total\s*:|total\s+s\/|total\s+pen|total\s+usd|descuento|son\s*:|vuelto|efectivo|tarjeta|yape|plin|cambio)/i,
  /^(r\.?u\.?c\.?|fecha|hora|cliente|se[ñn]or|direcci[óo]n|moneda|cajero|vendedor|caja\b|local|sucursal|tel[ée]fono|correo|email|web|www\.|http|representaci[óo]n|autorizado|sunat|hash|resumen|gracias|vuelva|conserve|observaci[óo]n|forma\s+de\s+pago|condici[óo]n|gu[íi]a|orden\s+de|punto\s+de\s+partida|punto\s+de\s+llegada|destinatario|remitente|transportista|placa|chofer)/i,
  /^(cant\.?|cantidad|c[óo]digo|cod\.?|item|[íi]tem|descripci[óo]n|producto|detalle|und\.?|unidad|p\.?\s*unit|v\.?\s*unit|precio|importe|valor)\b.*\b(descripci[óo]n|producto|precio|importe|total|cantidad|unidad)/i,
];

const KNOWN_UNITS = new Set([
  'UND',
  'UNID',
  'UNIDAD',
  'UNIDADES',
  'UNI',
  'NIU',
  'U',
  'KG',
  'KGM',
  'GR',
  'G',
  'LT',
  'LTR',
  'L',
  'ML',
  'CAJA',
  'CJ',
  'BX',
  'PACK',
  'PK',
  'PAQ',
  'PQ',
  'SACO',
  'BOLSA',
  'BL',
  'DOC',
  'JGO',
  'KIT',
  'PAR',
  'MTR',
  'MT',
  'M',
  'GL',
  'GAL',
  'BOT',
  'LATA',
  'FCO',
  'PZA',
  'ROLLO',
  'TIRA',
  'ZZ',
]);

function parseLocalizedNumber(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return NaN;

  // Handle both 1,234.56 and 1.234,56 and 12,50
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  let normalized = cleaned;
  if (lastComma > lastDot) {
    // Comma is decimal separator
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    // Dot is decimal separator
    normalized = cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned;
  }

  const num = Number(normalized);
  return Number.isFinite(num) ? num : NaN;
}

function normalizeDateToIso(text: string): string {
  // Match YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // Match DD/MM/YYYY or DD-MM-YYYY (common in Peru)
  const peMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2})\b/);
  if (peMatch) {
    const day = peMatch[1].padStart(2, '0');
    const month = peMatch[2].padStart(2, '0');
    return `${peMatch[3]}-${month}-${day}`;
  }

  return '';
}

function detectVoucherType(upperText: string, numeroComprobante: string): VoucherType {
  if (/GU[ÍI]A\s+DE\s+REMISI[ÓO]N/i.test(upperText)) return 'GUIA_REMISION';
  if (/FACTURA\s+ELECTR[ÓO]NICA|\bFACTURA\b/i.test(upperText)) return 'FACTURA';
  if (/BOLETA\s+DE\s+VENTA|\bBOLETA\b/i.test(upperText)) return 'BOLETA';

  const prefix = numeroComprobante.toUpperCase();
  if (/^(T|EG|V)/.test(prefix)) return 'GUIA_REMISION';
  if (/^(F|E0)/.test(prefix)) return 'FACTURA';
  if (/^(B|EB)/.test(prefix)) return 'BOLETA';

  return 'OTRO';
}

function extractVoucherNumber(text: string): string {
  // Prefer SUNAT alphanumeric series: F001-00012345, B002-192844, T001-00003152, E001-45, EG01-12
  const sunatMatch = text.match(
    /\b([FBT][A-Z0-9]{3}|E[BG0-9][A-Z0-9]{2})\s*[-–—]\s*(\d{1,8})\b/i,
  );
  if (sunatMatch) {
    return `${sunatMatch[1].toUpperCase()}-${sunatMatch[2]}`;
  }

  // Classic printed series: 001-0004567
  const classicMatch = text.match(/\b(00\d{1,2})\s*[-–—]\s*(\d{4,8})\b/);
  if (classicMatch) {
    return `${classicMatch[1]}-${classicMatch[2]}`;
  }

  return '';
}

function extractRuc(text: string): string {
  const labeled = text.match(/R\.?\s*U\.?\s*C\.?\s*[:#N°º.\s-]*((?:10|20)\d{9})\b/i);
  if (labeled) return labeled[1];

  const standalone = text.match(/\b((?:10|20)\d{9})\b/);
  return standalone ? standalone[1] : '';
}

function extractProvider(lines: string[]): string {
  // Look first for Peruvian corporate suffixes
  for (const line of lines.slice(0, 12)) {
    const trimmed = line.trim();
    if (
      trimmed.length >= 4 &&
      trimmed.length <= 90 &&
      /\b(S\.?A\.?C\.?|E\.?I\.?R\.?L\.?|S\.?R\.?L\.?|S\.?A\.?A\.?|S\.?A\.?)\b/i.test(trimmed) &&
      !/cliente|se[ñn]or|destinatario/i.test(trimmed)
    ) {
      return trimmed.replace(/R\.?U\.?C\.?.*$/i, '').trim();
    }
  }

  // Fallback to first meaningful top line
  for (const line of lines.slice(0, 6)) {
    const trimmed = line.trim();
    if (
      trimmed.length >= 4 &&
      trimmed.length <= 70 &&
      /[A-Za-zÁÉÍÓÚÑ]{3,}/.test(trimmed) &&
      !/^(factura|boleta|gu[íi]a|r\.?u\.?c|fecha|sunat)/i.test(trimmed)
    ) {
      return trimmed;
    }
  }

  return '';
}

function detectCurrency(upperText: string): CurrencyCode {
  if (/\b(USD|US\$|D[ÓO]LARES|DOLARES)\b/.test(upperText)) {
    if (!/\b(PEN|SOLES|S\/)\b/.test(upperText)) return 'USD';
  }
  return 'PEN';
}

function detectPricesIncludeIgv(upperText: string, voucherType: VoucherType): boolean {
  if (/SIN\s+IGV|V\.?\s*UNIT|VALOR\s+UNIT/i.test(upperText)) return false;
  if (/INCLUYE\s+IGV|INCLUYEN\s+IGV|CON\s+IGV/i.test(upperText)) return true;
  return voucherType !== 'FACTURA';
}

function extractItemsFromLines(
  lines: string[],
  voucherType: VoucherType,
  docIsFullyExonerated: boolean,
  hasUnitPriceHeader: boolean,
): ExtractionResult['items'] {
  const items: ExtractionResult['items'] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (line.length < 4) continue;
    if (SKIP_LINE_PATTERNS.some((rx) => rx.test(line))) continue;
    if (/^[-=_.*#]+$/.test(line)) continue;

    const lineExonerated =
      docIsFullyExonerated || /\b(EXON|EXONERAD[OA]|INAFECT[OA]|EXO)\b/i.test(line);

    // Pattern A: Thermal receipt "2 x 9.50 Foco LED 12W 19.00" or "2x 9.50 Producto"
    const thermalX = line.match(
      /^(\d+(?:[.,]\d+)?)\s*[xX×]\s*(?:S\/\.?\s*)?(\d+(?:[.,]\d{1,4})?)\s+(.+?)(?:\s+(?:S\/\.?\s*)?(\d+(?:[.,]\d{2})))?$/,
    );
    if (thermalX) {
      const qty = parseLocalizedNumber(thermalX[1]);
      const unitPrice = parseLocalizedNumber(thermalX[2]);
      const name = thermalX[3].replace(/\b(GRAV|EXON|INAF)\b/gi, '').trim();
      if (qty > 0 && name.length >= 2 && /[A-Za-zÁÉÍÓÚÑ]/.test(name)) {
        items.push({
          nombre: name,
          cantidad: round2(qty),
          unidad: 'UND',
          afecto_igv: !lineExonerated,
          precio_unitario: Number.isFinite(unitPrice) ? round2(unitPrice) : 0,
        });
        continue;
      }
    }

    // Pattern B: SUNAT Portal Clave SOL style with single Valor Unitario column (2..10 decimals)
    // e.g. "1.00 UNIDAD TMS320F28335 CONTROLCARD 3 350.00 889.8305084745"
    const sunatLongDecimal = line.match(
      /^(\d+(?:[.,]\d+)?)\s+([A-Za-z.]{1,10})\s+(.+?)\s+(?:S\/\.?\s*)?(\d{1,7}[.,]\d{3,10})\s*$/,
    );
    if (sunatLongDecimal) {
      const qty = parseLocalizedNumber(sunatLongDecimal[1]);
      const candidateUnit = sunatLongDecimal[2].replace(/\./g, '').toUpperCase();
      const unit = KNOWN_UNITS.has(candidateUnit) ? candidateUnit : 'UND';
      const middle = KNOWN_UNITS.has(candidateUnit)
        ? sunatLongDecimal[3].trim()
        : `${sunatLongDecimal[2]} ${sunatLongDecimal[3]}`.trim();
      const unitPrice = parseLocalizedNumber(sunatLongDecimal[4]);
      const cleanName = middle.replace(/\b(GRAV|GRAVADO|EXON|EXONERADO|INAF|INAFECTO)\b/gi, '').trim();

      if (qty > 0 && cleanName.length >= 2 && /[A-Za-zÁÉÍÓÚÑ]{2,}/.test(cleanName) && Number.isFinite(unitPrice)) {
        items.push({
          nombre: cleanName,
          cantidad: round2(qty),
          unidad: unit,
          afecto_igv: !lineExonerated,
          precio_unitario: round2(Math.max(0, unitPrice)),
        });
        continue;
      }
    }

    // Pattern C: Table line with quantity at start + description + unitPrice + lineTotal at end
    // e.g. "12 UND Aceite Vegetal Primor 1L GRAV 8.50 102.00"
    const qtyStartTwoPrices = line.match(
      /^(?:\d{1,3}\s+)?(\d+(?:[.,]\d+)?)\s+(.+?)\s+(?:S\/\.?\s*)?(\d{1,6}(?:[.,]\d{1,4}))\s+(?:S\/\.?\s*)?(\d{1,7}(?:[.,]\d{2}))\s*$/,
    );
    if (qtyStartTwoPrices) {
      const qty = parseLocalizedNumber(qtyStartTwoPrices[1]);
      let middle = qtyStartTwoPrices[2].trim();
      const unitPrice = parseLocalizedNumber(qtyStartTwoPrices[3]);
      const totalAmt = parseLocalizedNumber(qtyStartTwoPrices[4]);

      let unit = 'UND';
      const firstTokenMatch = middle.match(/^([A-Za-z.]{1,10})\s+(.+)$/);
      if (firstTokenMatch) {
        const candidateUnit = firstTokenMatch[1].replace(/\./g, '').toUpperCase();
        if (KNOWN_UNITS.has(candidateUnit)) {
          unit = candidateUnit;
          middle = firstTokenMatch[2].trim();
        }
      }

      const cleanName = middle.replace(/\b(GRAV|GRAVADO|EXON|EXONERADO|INAF|INAFECTO)\b/gi, '').trim();
      if (
        qty > 0 &&
        qty <= 100000 &&
        cleanName.length >= 2 &&
        /[A-Za-zÁÉÍÓÚÑ]{2,}/.test(cleanName) &&
        Number.isFinite(unitPrice)
      ) {
        let finalUnitPrice = unitPrice;
        if (Number.isFinite(totalAmt) && totalAmt > 0 && unitPrice <= 0) {
          finalUnitPrice = totalAmt / qty;
        }
        items.push({
          nombre: cleanName,
          cantidad: round2(qty),
          unidad: unit,
          afecto_igv: !lineExonerated,
          precio_unitario: round2(Math.max(0, finalUnitPrice)),
        });
        continue;
      }
    }

    // Pattern D: Line with quantity at start + description + single price at end (2..10 decimals)
    // e.g. "3 Cinta Aislante 3M 17.70" or "1.00 UNIDAD PRODUCTO 889.83"
    const qtyStartOnePrice = line.match(
      /^(\d+(?:[.,]\d+)?)\s+(.+?)\s+(?:S\/\.?\s*)?(\d{1,7}[.,]\d{2,10})\s*$/,
    );
    if (qtyStartOnePrice) {
      const qty = parseLocalizedNumber(qtyStartOnePrice[1]);
      let middle = qtyStartOnePrice[2].trim();
      const amount = parseLocalizedNumber(qtyStartOnePrice[3]);

      let unit = 'UND';
      const firstTokenMatch = middle.match(/^([A-Za-z.]{1,10})\s+(.+)$/);
      if (firstTokenMatch) {
        const candidateUnit = firstTokenMatch[1].replace(/\./g, '').toUpperCase();
        if (KNOWN_UNITS.has(candidateUnit)) {
          unit = candidateUnit;
          middle = firstTokenMatch[2].trim();
        }
      }

      const cleanName = middle.replace(/\b(GRAV|EXON|INAF)\b/gi, '').trim();
      if (
        qty > 0 &&
        qty <= 10000 &&
        cleanName.length >= 3 &&
        /[A-Za-zÁÉÍÓÚÑ]{2,}/.test(cleanName) &&
        Number.isFinite(amount) &&
        amount > 0
      ) {
        const unitPrice = hasUnitPriceHeader ? amount : amount / qty;
        items.push({
          nombre: cleanName,
          cantidad: round2(qty),
          unidad: unit,
          afecto_igv: !lineExonerated,
          precio_unitario: round2(unitPrice),
        });
        continue;
      }
    }

    // Pattern E: Description first + qty + unitPrice + total (common in some POS tickets)
    const descFirstTwoPrices = line.match(
      /^([A-Za-zÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑ0-9\s./"'-]{2,}?)\s+(\d+(?:[.,]\d+)?)\s+(?:S\/\.?\s*)?(\d{1,6}[.,]\d{2})\s+(?:S\/\.?\s*)?(\d{1,7}[.,]\d{2})\s*$/,
    );
    if (descFirstTwoPrices) {
      const cleanName = descFirstTwoPrices[1].trim();
      const qty = parseLocalizedNumber(descFirstTwoPrices[2]);
      const unitPrice = parseLocalizedNumber(descFirstTwoPrices[3]);
      if (qty > 0 && qty <= 10000 && Number.isFinite(unitPrice)) {
        items.push({
          nombre: cleanName,
          cantidad: round2(qty),
          unidad: 'UND',
          afecto_igv: !lineExonerated,
          precio_unitario: round2(unitPrice),
        });
        continue;
      }
    }

    // Pattern F: Guía de Remisión (no prices): "01 20 CAJA Leche Evaporada Gloria 400g"
    if (voucherType === 'GUIA_REMISION') {
      const guiaLine = line.match(
        /^(?:\d{1,3}\s+)?(\d+(?:[.,]\d+)?)\s+([A-Za-z.]{1,10})\s+([A-Za-zÁÉÍÓÚÑ].{3,})$/,
      );
      if (guiaLine) {
        const qty = parseLocalizedNumber(guiaLine[1]);
        const candidateUnit = guiaLine[2].replace(/\./g, '').toUpperCase();
        const desc = guiaLine[3].trim();
        if (qty > 0 && KNOWN_UNITS.has(candidateUnit) && desc.length >= 3) {
          items.push({
            nombre: desc,
            cantidad: round2(qty),
            unidad: candidateUnit,
            afecto_igv: true,
            precio_unitario: 0,
          });
        }
      }
    }
  }

  return items;
}

export function parsePeruvianVoucherText(rawText: string): ExtractionResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const upperText = rawText.toUpperCase();

  const numeroComprobante = extractVoucherNumber(rawText);
  const tipoComprobante = detectVoucherType(upperText, numeroComprobante);
  const fechaEmision = normalizeDateToIso(rawText);
  const rucProveedor = extractRuc(rawText);
  const proveedor = extractProvider(lines);
  const moneda = detectCurrency(upperText);
  const preciosIncluyenIgv = detectPricesIncludeIgv(upperText, tipoComprobante);

  // Detect if entire document is exonerated (e.g. IGV 0.00 and OP. EXONERADA > 0)
  const hasExonTotal = /OP\.?\s*EXONERADA\s*[:\sS/$]*[1-9]/i.test(rawText);
  const hasZeroIgv = /I\.?G\.?V\.?\s*(?:\(18%\))?\s*[:\sS/$]*0[.,]00\b/i.test(rawText);
  const docIsFullyExonerated = hasExonTotal && hasZeroIgv;
  const hasUnitPriceHeader = /VALOR\s+UNITARIO|PRECIO\s+UNITARIO|V\.?\s*UNIT|P\.?\s*UNIT/i.test(
    upperText,
  );

  const items = extractItemsFromLines(
    lines,
    tipoComprobante,
    docIsFullyExonerated,
    hasUnitPriceHeader,
  );

  return {
    tipo_comprobante: tipoComprobante,
    numero_comprobante: numeroComprobante,
    fecha_emision: fechaEmision,
    proveedor,
    ruc_proveedor: rucProveedor,
    moneda,
    precios_incluyen_igv: preciosIncluyenIgv,
    notas:
      items.length === 0
        ? 'OCR local completado, pero no se identificaron filas de productos automáticamente. Usa el texto OCR o la vista previa para completar los productos.'
        : 'Extraído con Tesseract.js en tu navegador. Verifica cantidades, precios e IGV antes de registrar.',
    items,
  };
}

async function extractTextFromPdfNative(
  pdfUrl: string,
  maxPages = 5,
): Promise<{ text: string; numPages: number }> {
  const loadingTask = pdfjsLib.getDocument({ url: pdfUrl });
  const pdf = await loadingTask.promise;
  const pagesToRead = Math.min(pdf.numPages, maxPages);
  const pageTexts: string[] = [];

  for (let p = 1; p <= pagesToRead; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    // Group PDF text items into visual lines based on Y coordinate
    const rows = new Map<number, Array<{ x: number; str: string }>>();
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 4) * 4;
      const x = item.transform[4];
      const bucket = rows.get(y) || [];
      bucket.push({ x, str: item.str });
      rows.set(y, bucket);
    }

    const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
    const lines = sortedYs.map((y) => {
      const cells = rows.get(y) || [];
      cells.sort((a, b) => a.x - b.x);
      return cells.map((c) => c.str).join(' ');
    });
    pageTexts.push(lines.join('\n'));
  }

  await loadingTask.destroy();
  return { text: pageTexts.join('\n\n').trim(), numPages: pdf.numPages };
}

async function renderPdfPagesToCanvases(
  pdfUrl: string,
  maxPages = 3,
): Promise<HTMLCanvasElement[]> {
  const loadingTask = pdfjsLib.getDocument({ url: pdfUrl });
  const pdf = await loadingTask.promise;
  const pagesToRender = Math.min(pdf.numPages, maxPages);
  const canvases: HTMLCanvasElement[] = [];

  for (let p = 1; p <= pagesToRender; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const context = canvas.getContext('2d');
    if (!context) continue;

    await page.render({ canvas, canvasContext: context, viewport }).promise;
    canvases.push(canvas);
  }

  await loadingTask.destroy();
  return canvases;
}

async function runTesseractOnImages(
  inputs: Array<string | HTMLCanvasElement>,
  onProgress?: ScanProgressCallback,
): Promise<string> {
  onProgress?.('Iniciando OCR local con Tesseract.js (español)...');

  const worker = await createWorker('spa', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = Math.round((m.progress || 0) * 100);
        onProgress?.(`Leyendo comprobante con Tesseract.js (${pct}%)...`);
      } else if (m.status === 'loading language traineddata') {
        onProgress?.('Descargando idioma español para Tesseract.js...');
      }
    },
  });

  try {
    const texts: string[] = [];
    for (let i = 0; i < inputs.length; i++) {
      if (inputs.length > 1) {
        onProgress?.(`Leyendo página ${i + 1} de ${inputs.length} con Tesseract.js...`);
      }
      const { data } = await worker.recognize(inputs[i]);
      if (data.text?.trim()) {
        texts.push(data.text.trim());
      }
    }
    return texts.join('\n\n');
  } finally {
    await worker.terminate();
  }
}

export async function extractVoucherWithTesseract(
  doc: UploadedDocument,
  defaultMarginPercent: number,
  onProgress?: ScanProgressCallback,
): Promise<VoucherDraft> {
  if (doc.isDemo && doc.demoId) {
    const preset = DEMO_VOUCHERS.find((p) => p.id === doc.demoId);
    if (!preset) {
      throw new Error('No se encontró el comprobante de demostración seleccionado.');
    }
    onProgress?.('Cargando comprobante de demostración...');
    await new Promise((resolve) => setTimeout(resolve, 450));
    const demoDraft = buildDraftFromExtraction(preset.extraction, doc, defaultMarginPercent);
    return { ...demoDraft, extractionEngine: 'demo' };
  }

  let rawText = '';
  let engine: ExtractionEngine = 'tesseract';

  if (doc.isPdf) {
    onProgress?.('Extrayendo texto del PDF...');
    const native = await extractTextFromPdfNative(doc.previewUrl);
    if (native.text.replace(/\s+/g, '').length >= 60) {
      rawText = native.text;
      engine = 'pdf-text';
    } else {
      onProgress?.('PDF escaneado detectado. Renderizando páginas para Tesseract.js...');
      const canvases = await renderPdfPagesToCanvases(doc.previewUrl);
      rawText = await runTesseractOnImages(canvases, onProgress);
      engine = 'tesseract';
    }
  } else {
    rawText = await runTesseractOnImages([doc.previewUrl], onProgress);
    engine = 'tesseract';
  }

  const parsed = parsePeruvianVoucherText(rawText);
  const draft = buildDraftFromExtraction(parsed, doc, defaultMarginPercent);

  return {
    ...draft,
    extractionEngine: engine,
    rawOcrText: rawText,
  };
}
