import type { ExtractionResult, UploadedDocument } from '../types/voucher';

export interface DemoVoucherPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  fileName: string;
  extraction: ExtractionResult;
  svgMarkup: string;
}

function createFacturaSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="880" viewBox="0 0 680 880">
  <rect width="680" height="880" fill="#ffffff"/>
  <rect x="24" y="24" width="632" height="832" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <text x="48" y="72" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#0f172a">DISTRIBUIDORA MAYORISTA LIMA S.A.C.</text>
  <text x="48" y="96" font-family="Arial, sans-serif" font-size="12" fill="#475569">Av. Argentina 2450, Cercado de Lima - Perú</text>
  <text x="48" y="114" font-family="Arial, sans-serif" font-size="12" fill="#475569">ventas@mayoristalima.pe | Tel: (01) 425-8810</text>
  <rect x="430" y="44" width="202" height="92" rx="6" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
  <text x="531" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">R.U.C. 20601234567</text>
  <rect x="432" y="78" width="198" height="26" fill="#0f172a"/>
  <text x="531" y="95" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">FACTURA ELECTRÓNICA</text>
  <text x="531" y="124" text-anchor="middle" font-family="monospace" font-size="15" font-weight="bold" fill="#0f172a">F001-00048219</text>
  <line x1="48" y1="156" x2="632" y2="156" stroke="#e2e8f0" stroke-width="1.5"/>
  <text x="48" y="182" font-family="Arial, sans-serif" font-size="12" fill="#334155"><tspan font-weight="bold">Fecha Emisión:</tspan> 2026-12-15</text>
  <text x="340" y="182" font-family="Arial, sans-serif" font-size="12" fill="#334155"><tspan font-weight="bold">Moneda:</tspan> SOLES (PEN)</text>
  <text x="48" y="204" font-family="Arial, sans-serif" font-size="12" fill="#334155"><tspan font-weight="bold">Cliente:</tspan> MINIMARKET SAN MARTÍN E.I.R.L.</text>
  <text x="48" y="226" font-family="Arial, sans-serif" font-size="11" fill="#64748b">Nota: Valores unitarios expresados SIN IGV (18% en ítems gravados)</text>
  <rect x="48" y="246" width="584" height="32" rx="4" fill="#0f172a"/>
  <text x="60" y="266" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">CANT.</text>
  <text x="115" y="266" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">UND</text>
  <text x="165" y="266" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">DESCRIPCIÓN</text>
  <text x="455" y="266" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">IGV</text>
  <text x="515" y="266" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">V. UNIT.</text>
  <text x="580" y="266" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">IMPORTE</text>
  <g font-family="Arial, sans-serif" font-size="12" fill="#1e293b">
    <text x="64" y="306">12</text><text x="115" y="306">UND</text><text x="165" y="306">Aceite Vegetal Primor 1L</text><text x="455" y="306" fill="#0369a1">GRAV</text><text x="515" y="306">8.50</text><text x="580" y="306">102.00</text>
    <line x1="48" y1="322" x2="632" y2="322" stroke="#f1f5f9"/>
    <text x="64" y="348">6</text><text x="115" y="348">PACK</text><text x="165" y="348">Gaseosa Inca Kola 500ml x12</text><text x="455" y="348" fill="#0369a1">GRAV</text><text x="515" y="348">24.00</text><text x="580" y="348">144.00</text>
    <line x1="48" y1="364" x2="632" y2="364" stroke="#f1f5f9"/>
    <text x="64" y="390">2</text><text x="115" y="390">SACO</text><text x="165" y="390">Arroz Superior Costeño 50Kg (Exonerado)</text><text x="455" y="390" fill="#15803d">EXON</text><text x="515" y="390">175.00</text><text x="580" y="390">350.00</text>
    <line x1="48" y1="406" x2="632" y2="406" stroke="#f1f5f9"/>
    <text x="64" y="432">10</text><text x="115" y="432">UND</text><text x="165" y="432">Detergente Bolívar Active 800g</text><text x="455" y="432" fill="#0369a1">GRAV</text><text x="515" y="432">7.20</text><text x="580" y="432">72.00</text>
    <line x1="48" y1="448" x2="632" y2="448" stroke="#f1f5f9"/>
    <text x="64" y="474">4</text><text x="115" y="474">BOLSA</text><text x="165" y="474">Papa Amarilla Seleccionada 10Kg (Exon.)</text><text x="455" y="474" fill="#15803d">EXON</text><text x="515" y="474">38.00</text><text x="580" y="474">152.00</text>
  </g>
  <rect x="370" y="540" width="262" height="148" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
  <text x="386" y="568" font-family="Arial, sans-serif" font-size="12" fill="#475569">OP. GRAVADA:</text><text x="616" y="568" text-anchor="end" font-family="monospace" font-size="12" fill="#0f172a">S/ 318.00</text>
  <text x="386" y="594" font-family="Arial, sans-serif" font-size="12" fill="#475569">OP. EXONERADA:</text><text x="616" y="594" text-anchor="end" font-family="monospace" font-size="12" fill="#0f172a">S/ 502.00</text>
  <text x="386" y="620" font-family="Arial, sans-serif" font-size="12" fill="#475569">I.G.V. (18%):</text><text x="616" y="620" text-anchor="end" font-family="monospace" font-size="12" fill="#0f172a">S/ 57.24</text>
  <line x1="386" y1="638" x2="616" y2="638" stroke="#94a3b8"/>
  <text x="386" y="668" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#0f172a">IMPORTE TOTAL:</text><text x="616" y="668" text-anchor="end" font-family="monospace" font-size="16" font-weight="bold" fill="#0f172a">S/ 877.24</text>
  <text x="48" y="810" font-family="Arial, sans-serif" font-size="11" fill="#64748b">Representación impresa de la Factura Electrónica — Comprobante de ejemplo (Modo Demo)</text>
</svg>`;
}

function createBoletaSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="820" viewBox="0 0 520 820">
  <rect width="520" height="820" fill="#f8fafc"/>
  <rect x="40" y="28" width="440" height="764" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-dasharray="6 4" stroke-width="2"/>
  <text x="260" y="76" text-anchor="middle" font-family="monospace" font-size="17" font-weight="bold" fill="#0f172a">FERRETERÍA INDUSTRIAL DEL SUR</text>
  <text x="260" y="98" text-anchor="middle" font-family="monospace" font-size="13" fill="#334155">E.I.R.L. — RUC: 20548791234</text>
  <text x="260" y="118" text-anchor="middle" font-family="monospace" font-size="11" fill="#64748b">Av. Aviación 1842, San Borja - Lima</text>
  <line x1="64" y1="140" x2="456" y2="140" stroke="#94a3b8" stroke-dasharray="4 4"/>
  <text x="260" y="168" text-anchor="middle" font-family="monospace" font-size="15" font-weight="bold" fill="#0f172a">BOLETA DE VENTA ELECTRÓNICA</text>
  <text x="260" y="192" text-anchor="middle" font-family="monospace" font-size="16" font-weight="bold" fill="#0f172a">B002-00192844</text>
  <text x="64" y="228" font-family="monospace" font-size="12" fill="#334155">FECHA: 2026-12-16 10:42   MONEDA: PEN</text>
  <text x="64" y="248" font-family="monospace" font-size="11" fill="#64748b">PRECIOS UNITARIOS INCLUYEN IGV (18%)</text>
  <line x1="64" y1="264" x2="456" y2="264" stroke="#0f172a" stroke-width="1.5"/>
  <text x="64" y="284" font-family="monospace" font-size="12" font-weight="bold" fill="#0f172a">CANT  DESCRIPCIÓN                P.UNIT   TOTAL</text>
  <line x1="64" y1="294" x2="456" y2="294" stroke="#cbd5e1"/>
  <g font-family="monospace" font-size="12" fill="#1e293b">
    <text x="64" y="324">8     Foco LED 12W Luz Fría       9.50    76.00</text>
    <text x="64" y="356">15    Cinta Aislante 3M Negra     5.90    88.50</text>
    <text x="64" y="388">3     Juego Brocas Concreto x5   28.00    84.00</text>
    <text x="64" y="420">2     Llave Francesa 10" Stanley 45.00    90.00</text>
  </g>
  <line x1="64" y1="454" x2="456" y2="454" stroke="#94a3b8" stroke-dasharray="4 4"/>
  <text x="64" y="486" font-family="monospace" font-size="13" fill="#475569">OP. GRAVADA:</text><text x="456" y="486" text-anchor="end" font-family="monospace" font-size="13" fill="#0f172a">S/ 286.86</text>
  <text x="64" y="512" font-family="monospace" font-size="13" fill="#475569">I.G.V. 18%:</text><text x="456" y="512" text-anchor="end" font-family="monospace" font-size="13" fill="#0f172a">S/ 51.64</text>
  <text x="64" y="546" font-family="monospace" font-size="16" font-weight="bold" fill="#0f172a">TOTAL A PAGAR:</text><text x="456" y="546" text-anchor="end" font-family="monospace" font-size="16" font-weight="bold" fill="#0f172a">S/ 338.50</text>
  <line x1="64" y1="576" x2="456" y2="576" stroke="#94a3b8" stroke-dasharray="4 4"/>
  <text x="260" y="616" text-anchor="middle" font-family="monospace" font-size="11" fill="#64748b">¡GRACIAS POR SU COMPRA!</text>
  <text x="260" y="640" text-anchor="middle" font-family="monospace" font-size="10" fill="#94a3b8">Ticket de ejemplo (Modo Demo)</text>
</svg>`;
}

function createGuiaSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="820" viewBox="0 0 680 820">
  <rect width="680" height="820" fill="#ffffff"/>
  <rect x="24" y="24" width="632" height="772" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <text x="48" y="72" font-family="Arial, sans-serif" font-size="19" font-weight="bold" fill="#0f172a">COMERCIAL ANDINA LOGISTICS S.A.</text>
  <text x="48" y="96" font-family="Arial, sans-serif" font-size="12" fill="#475569">Almacén Central Lurín — Lima, Perú</text>
  <rect x="410" y="44" width="222" height="92" rx="6" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
  <text x="521" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#92400e">R.U.C. 20498112233</text>
  <rect x="412" y="78" width="218" height="26" fill="#d97706"/>
  <text x="521" y="95" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">GUÍA DE REMISIÓN REMITENTE</text>
  <text x="521" y="124" text-anchor="middle" font-family="monospace" font-size="15" font-weight="bold" fill="#92400e">T001-00003152</text>
  <line x1="48" y1="158" x2="632" y2="158" stroke="#e2e8f0" stroke-width="1.5"/>
  <text x="48" y="186" font-family="Arial, sans-serif" font-size="12" fill="#334155"><tspan font-weight="bold">Fecha de Traslado:</tspan> 2026-12-16</text>
  <text x="48" y="208" font-family="Arial, sans-serif" font-size="12" fill="#334155"><tspan font-weight="bold">Motivo:</tspan> Compra — Despacho a Tienda Principal</text>
  <rect x="48" y="236" width="584" height="32" rx="4" fill="#92400e"/>
  <text x="64" y="256" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">ÍTEM</text>
  <text x="120" y="256" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">CANTIDAD</text>
  <text x="210" y="256" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">UNIDAD</text>
  <text x="290" y="256" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">DESCRIPCIÓN DEL BIEN</text>
  <g font-family="Arial, sans-serif" font-size="12" fill="#1e293b">
    <text x="72" y="300">01</text><text x="135" y="300">20</text><text x="210" y="300">CAJA</text><text x="290" y="300">Leche Evaporada Gloria Azul 400g x24</text>
    <line x1="48" y1="316" x2="632" y2="316" stroke="#f1f5f9"/>
    <text x="72" y="346">02</text><text x="135" y="346">15</text><text x="210" y="346">PAQ</text><text x="290" y="346">Papel Higiénico Suave Doble Hoja x24</text>
    <line x1="48" y1="362" x2="632" y2="362" stroke="#f1f5f9"/>
    <text x="72" y="392">03</text><text x="135" y="392">5</text><text x="210" y="392">SACO</text><text x="290" y="392">Azúcar Rubia Cartavio 50Kg</text>
  </g>
  <rect x="48" y="456" width="584" height="58" rx="6" fill="#fef3c7" stroke="#f59e0b"/>
  <text x="66" y="482" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#92400e">Documento sin precios unitarios (Guía de Remisión SUNAT)</text>
  <text x="66" y="502" font-family="Arial, sans-serif" font-size="11" fill="#92400e">Ingresa los precios unitarios manualmente en la pantalla de revisión antes de registrar.</text>
  <text x="48" y="756" font-family="Arial, sans-serif" font-size="11" fill="#64748b">Guía de Remisión Electrónica de ejemplo (Modo Demo)</text>
</svg>`;
}

export const DEMO_VOUCHERS: DemoVoucherPreset[] = [
  {
    id: 'demo-factura-mixta',
    label: 'Factura Electrónica (IGV mixto)',
    badge: 'F001-00048219',
    description: 'Precios sin IGV, mezcla productos gravados (18%) y exonerados (arroz, papa).',
    fileName: 'Factura_F001-00048219_Demo.svg',
    svgMarkup: createFacturaSvg(),
    extraction: {
      tipo_comprobante: 'FACTURA',
      numero_comprobante: 'F001-00048219',
      fecha_emision: '2026-12-15',
      proveedor: 'DISTRIBUIDORA MAYORISTA LIMA S.A.C.',
      ruc_proveedor: '20601234567',
      moneda: 'PEN',
      precios_incluyen_igv: false,
      notas: 'Factura con valores unitarios sin IGV e ítems mixtos (gravados y exonerados).',
      items: [
        {
          nombre: 'Aceite Vegetal Primor 1L',
          cantidad: 12,
          unidad: 'UND',
          afecto_igv: true,
          precio_unitario: 8.5,
        },
        {
          nombre: 'Gaseosa Inca Kola 500ml x12',
          cantidad: 6,
          unidad: 'PACK',
          afecto_igv: true,
          precio_unitario: 24.0,
        },
        {
          nombre: 'Arroz Superior Costeño 50Kg',
          cantidad: 2,
          unidad: 'SACO',
          afecto_igv: false,
          precio_unitario: 175.0,
        },
        {
          nombre: 'Detergente Bolívar Active 800g',
          cantidad: 10,
          unidad: 'UND',
          afecto_igv: true,
          precio_unitario: 7.2,
        },
        {
          nombre: 'Papa Amarilla Seleccionada 10Kg',
          cantidad: 4,
          unidad: 'BOLSA',
          afecto_igv: false,
          precio_unitario: 38.0,
        },
      ],
    },
  },
  {
    id: 'demo-boleta-ferreteria',
    label: 'Boleta de Venta (Ticket)',
    badge: 'B002-00192844',
    description: 'Formato ticket con precios unitarios que ya incluyen IGV (18%).',
    fileName: 'Boleta_B002-00192844_Demo.svg',
    svgMarkup: createBoletaSvg(),
    extraction: {
      tipo_comprobante: 'BOLETA',
      numero_comprobante: 'B002-00192844',
      fecha_emision: '2026-12-16',
      proveedor: 'FERRETERÍA INDUSTRIAL DEL SUR E.I.R.L.',
      ruc_proveedor: '20548791234',
      moneda: 'PEN',
      precios_incluyen_igv: true,
      notas: 'Boleta electrónica con precios finales con IGV incluido.',
      items: [
        {
          nombre: 'Foco LED 12W Luz Fría',
          cantidad: 8,
          unidad: 'UND',
          afecto_igv: true,
          precio_unitario: 9.5,
        },
        {
          nombre: 'Cinta Aislante 3M Negra',
          cantidad: 15,
          unidad: 'UND',
          afecto_igv: true,
          precio_unitario: 5.9,
        },
        {
          nombre: 'Juego Brocas Concreto x5',
          cantidad: 3,
          unidad: 'JGO',
          afecto_igv: true,
          precio_unitario: 28.0,
        },
        {
          nombre: 'Llave Francesa 10" Stanley',
          cantidad: 2,
          unidad: 'UND',
          afecto_igv: true,
          precio_unitario: 45.0,
        },
      ],
    },
  },
  {
    id: 'demo-guia-remision',
    label: 'Guía de Remisión (Sin precios)',
    badge: 'T001-00003152',
    description: 'Detecta productos y cantidades; permite completar precios unitarios en revisión.',
    fileName: 'Guia_T001-00003152_Demo.svg',
    svgMarkup: createGuiaSvg(),
    extraction: {
      tipo_comprobante: 'GUIA_REMISION',
      numero_comprobante: 'T001-00003152',
      fecha_emision: '2026-12-16',
      proveedor: 'COMERCIAL ANDINA LOGISTICS S.A.',
      ruc_proveedor: '20498112233',
      moneda: 'PEN',
      precios_incluyen_igv: true,
      notas: 'Guía de remisión sin importes: completa el precio unitario de cada producto antes de registrar.',
      items: [
        {
          nombre: 'Leche Evaporada Gloria Azul 400g x24',
          cantidad: 20,
          unidad: 'CAJA',
          afecto_igv: true,
          precio_unitario: 0,
        },
        {
          nombre: 'Papel Higiénico Suave Doble Hoja x24',
          cantidad: 15,
          unidad: 'PAQ',
          afecto_igv: true,
          precio_unitario: 0,
        },
        {
          nombre: 'Azúcar Rubia Cartavio 50Kg',
          cantidad: 5,
          unidad: 'SACO',
          afecto_igv: true,
          precio_unitario: 0,
        },
      ],
    },
  },
];

export function buildDemoUploadedDocument(preset: DemoVoucherPreset): UploadedDocument {
  const encoded = encodeURIComponent(preset.svgMarkup);
  return {
    fileName: preset.fileName,
    mimeType: 'image/svg+xml',
    sizeBytes: preset.svgMarkup.length,
    base64Data: '',
    previewUrl: `data:image/svg+xml;charset=utf-8,${encoded}`,
    isPdf: false,
    isDemo: true,
    demoId: preset.id,
  };
}
