# ComproScan Perú — Escáner de Comprobantes SUNAT (MVP)

Aplicación web estática diseñada para **GitHub Pages** que permite escanear **facturas electrónicas, boletas de venta, guías de remisión y otros comprobantes de Perú** (en formato imagen o PDF), revisar y editar cada producto detectado y registrarlos localmente con exportación a **Excel (`.xlsx`)** y **CSV**.

## Funcionalidades principales

- **Carga flexible:** Subida por arrastre (*drag & drop*), selector de archivos (JPG, PNG, WebP, PDF) y captura directa con cámara en celular.
- **Previsualización integrada:** Visor con zoom para imágenes y renderizado multipágina de PDFs (`pdfjs-dist`) junto a la tabla editable.
- **Extracción con Gemini API (`gemini-4-hydrogen`):** Usa el SDK oficial `@google/genai` (Interactions API con *Structured Outputs*) directamente desde el navegador con tu propia API Key gratuita de Google AI Studio (guardada solo en `localStorage`).
- **Modo Demo sin API Key:** Incluye 3 comprobantes peruanos simulados (Factura con IGV mixto, Boleta tipo ticket y Guía de Remisión sin precios) para probar todo el flujo de inmediato.
- **Edición completa y cálculo de IGV (18%):**
  - Nombre del producto, cantidad, unidad, afecto o no al IGV (Gravado 18% vs Exonerado/Inafecto), fecha de registro, número de comprobante, precio unitario y valor de venta sugerido.
  - Alternador de base de precios del comprobante (**Precios con IGV** vs **Valores sin IGV**).
  - Margen de ganancia configurable (+30% por defecto), editable globalmente y por producto.
- **Historial y exportación:** Persistencia en `localStorage`, búsqueda por producto/comprobante/proveedor y descarga a **Excel (`.xlsx`)** y **CSV (UTF-8)**.

## Desarrollo local

```bash
npm install
npm run dev
```

Compilación de producción:

```bash
npm run build
```

## Cómo obtener tu Gemini API Key gratuita

1. Ingresa a [Google AI Studio — API Keys](https://aistudio.google.com/apikey).
2. Haz clic en **Create API key**.
3. Abre **ComproScan Perú**, haz clic en **Configurar API Key** (arriba a la derecha) y pega tu clave.

## Despliegue en GitHub Pages

El proyecto ya incluye `base: './'` en `vite.config.ts` y el workflow automático en `.github/workflows/deploy.yml`:

1. Crea un repositorio en GitHub y sube este proyecto a la rama `main`.
2. Ve a **Settings → Pages** en tu repositorio.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Cada push a `main` compilará y publicará automáticamente el sitio en GitHub Pages.
