# ComproScan Perú — Escáner de Comprobantes SUNAT (MVP)

Aplicación web estática desplegada en **GitHub Pages** que permite escanear **facturas electrónicas, boletas de venta, guías de remisión y otros comprobantes de Perú** (en formato imagen o PDF) **100% en el navegador con Tesseract.js y PDF.js**, revisar y editar cada producto detectado y registrarlos localmente con exportación a **Excel (`.xlsx`)** y **CSV**.

## Funcionalidades principales

- **100% local y sin API Keys:** Procesa imágenes con **Tesseract.js (español)** y PDFs con **PDF.js** (lectura directa de texto en PDFs digitales y renderizado a OCR en PDFs escaneados), sin enviar comprobantes a servidores externos.
- **Carga flexible:** Arrastrar y soltar (*drag & drop*), selector de archivos (JPG, PNG, WebP, PDF) y captura directa con cámara en celular.
- **Previsualización integrada:** Visor con zoom para imágenes y renderizado multipágina de PDFs junto a la tabla editable.
- **Ejemplos rápidos (Modo Demo):** Incluye 3 comprobantes peruanos simulados (Factura con IGV mixto, Boleta tipo ticket y Guía de Remisión sin precios).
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

## Despliegue en GitHub Pages

El proyecto incluye `base: './'` en `vite.config.ts` y el workflow automático en `.github/workflows/deploy.yml`. Cada push a `main` compila y publica automáticamente en GitHub Pages.
