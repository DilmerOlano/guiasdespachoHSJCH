const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const { app } = require("electron");
const { appService } = require("./app.service");

const MM_TO_POINTS = 72 / 25.4;
const LABEL_WIDTH_MM = 62;
const LABEL_WIDTH = LABEL_WIDTH_MM * MM_TO_POINTS;
const LABEL_PADDING_X = 7;
const LABEL_PADDING_Y = 8;
const LABEL_INNER_WIDTH = LABEL_WIDTH - LABEL_PADDING_X * 2;
const HEADER_LINE_1 = "HOSPITAL SAN JOSE DE CHINCHA | UE 401 SALUD CHINCHA PISCO |";
const HEADER_LINE_2 = "DEPARTAMENTO DE FARMACIA";

function writePdf(targetPath, writer, options = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: options.size || "A4", margin: options.margin ?? 40 });
    const stream = fs.createWriteStream(targetPath);
    doc.pipe(stream);
    writer(doc);
    doc.end();
    stream.on("finish", () => resolve(targetPath));
    stream.on("error", reject);
  });
}

function findLogoPath() {
  const candidates = [
    path.join(__dirname, "..", "..", "dist", "assets", "logo guia _impresion.png.png"),
    path.join(__dirname, "..", "..", "dist", "assets", "logo guia _impresion.png"),
    path.join(__dirname, "..", "..", "src", "asset", "logo guia _impresion.png"),
    path.join(__dirname, "..", "..", "src", "asset", "logo guia _impresion.jpg"),
    path.join(__dirname, "..", "..", "src", "asset", "logo guia _impresion.jpeg"),
    path.join(__dirname, "..", "..", "src", "asset", "logo guia _impresion.webp"),
    path.join(__dirname, "..", "..", "src", "asset", "logo_guia_impresion.png"),
    path.join(__dirname, "..", "..", "src", "asset", "logo_guia_impresion.jpg"),
    path.join(__dirname, "..", "..", "src", "asset", "LOGO_HSJCH.png"),
    path.join(__dirname, "..", "..", "dist", "assets", "LOGO_HSJCH-avp6Fgnf.png")
  ];

  return candidates.find((candidate) => fs.existsSync(candidate));
}

function guideCode(guia) {
  return String(guia.nro_guia || guia.numero_guia || guia.id || "0").padStart(6, "0");
}

function formatDateTime(value) {
  const date = value instanceof Date ? value : value ? new Date(String(value).replace(" ", "T")) : new Date();
  if (Number.isNaN(date.getTime())) return String(value || "");
  const pad = (number) => String(number).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function mm(value) {
  return value * MM_TO_POINTS;
}

function fitText(text = "", fallback = "-") {
  const normalized = String(text || "").trim();
  return normalized || fallback;
}

function estimateLineCount(text = "", charsPerLine = 28) {
  return Math.max(1, Math.ceil(fitText(text).length / charsPerLine));
}

function estimateTicketHeight(guia, items = []) {
  const headerHeight = 72;
  const routeHeight =
    30 +
    estimateLineCount(`${fitText(guia.origen_nombre)} -> ${fitText(guia.destino_nombre)}`, 24) * 10;
  const receiveHeight = 24 + estimateLineCount(guia.recepcionista, 24) * 9;
  const metricsHeight = 62;
  const footerHeight = 34;
  const barcodeHeight = 56;

  return Math.max(mm(95), headerHeight + routeHeight + receiveHeight + metricsHeight + footerHeight + barcodeHeight);
}

function drawBarcode(doc, value, x, y, width, height) {
  const patterns = {
    "0": "nnnwwnwnn",
    "1": "wnnwnnnnw",
    "2": "nnwwnnnnw",
    "3": "wnwwnnnnn",
    "4": "nnnwwnnnw",
    "5": "wnnwwnnnn",
    "6": "nnwwwnnnn",
    "7": "nnnwnnwnw",
    "8": "wnnwnnwnn",
    "9": "nnwwnnwnn",
    A: "wnnnnwnnw",
    B: "nnwnnwnnw",
    C: "wnwnnwnnn",
    D: "nnnnwwnnw",
    E: "wnnnwwnnn",
    F: "nnwnwwnnn",
    G: "nnnnnwwnw",
    H: "wnnnnwwnn",
    I: "nnwnnwwnn",
    J: "nnnnwwwnn",
    "-": "nnnnwnnww",
    ".": "wnnnwnnwn",
    " ": "nnwnwnnwn",
    "*": "nwnnwnwnn"
  };
  const text = `*${String(value || "0").toUpperCase().replace(/[^0-9A-Z-. ]/g, "")}*`;
  const narrow = width / text.split("").reduce((sum, char) => {
    const pattern = patterns[char] || patterns["0"];
    return sum + pattern.split("").reduce((inner, marker) => inner + (marker === "w" ? 2.6 : 1), 0) + 1;
  }, 0);
  let cursor = x;

  doc.fillColor("#050505");

  text.split("").forEach((char) => {
    const pattern = patterns[char] || patterns["0"];
    pattern.split("").forEach((marker, index) => {
      const moduleWidth = narrow * (marker === "w" ? 2.6 : 1);
      if (index % 2 === 0) {
        doc.rect(cursor, y, moduleWidth, height).fill();
      }
      cursor += moduleWidth;
    });
    cursor += narrow;
  });
}

function drawWatermarkLogo(doc, logoPath, x, y, size) {
  if (!logoPath) return;
  doc.save();
  doc.opacity(0.08);
  doc.image(logoPath, x, y, { width: size, height: size });
  doc.restore();
}

function drawGuideLabel(doc, guia, items) {
  const logoPath = findLogoPath();
  const code = guideCode(guia);
  const printedAt = formatDateTime(new Date());
  const itemCount = Number(guia.nro_item || items.length || 0);
  const bultos = `${Number(guia.nro_bultos || 0)}/${Number(guia.total_bultos || 0)}`;
  const peso = `${Number(guia.peso_referencia || 0).toFixed(Number(guia.peso_referencia || 0) % 1 ? 2 : 0)} kg`;
  const title = "GUIA DE REMISION";
  let y = LABEL_PADDING_Y;

  doc.rect(0, 0, LABEL_WIDTH, doc.page.height).fill("#ffffff");
  const headerTop = y;
  const logoSize = 16;
  const logoX = LABEL_PADDING_X;
  const logoY = headerTop + 3;
  const textX = logoX + logoSize + 6;
  const textWidth = LABEL_WIDTH - textX - (LABEL_PADDING_X - 1);
  const headerBlockHeight = 18;
  const line1Height = 4.6;
  const line2Height = 3.65;
  const lineGap = 2.2;
  const textBlockHeight = line1Height + line2Height + lineGap;
  const textStartY = headerTop + Math.max(2, (headerBlockHeight - textBlockHeight) / 2);

  if (logoPath) {
    doc.image(logoPath, logoX, logoY, { width: logoSize, height: logoSize });
  }

  doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(3.35);
  doc.text(HEADER_LINE_1, textX, textStartY, {
    width: textWidth,
    lineBreak: false,
    align: "left"
  });
  doc.font("Helvetica-Bold").fontSize(3.65);
  doc.text(HEADER_LINE_2, textX, textStartY + line1Height + lineGap, {
    width: textWidth,
    lineBreak: false,
    align: "left"
  });

  y += 22;
  doc.roundedRect(LABEL_PADDING_X, y, LABEL_INNER_WIDTH, 34, 4).fill("#0f1f32");
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11.2);
  doc.text(title, LABEL_PADDING_X + 8, y + 7, {
    width: LABEL_INNER_WIDTH - 16,
    align: "center"
  });
  doc.fontSize(12.5);
  doc.text(code, LABEL_PADDING_X + 8, y + 19, {
    width: LABEL_INNER_WIDTH - 16,
    align: "center"
  });

  y += 42;
  const routeHeight = 54;
  doc.roundedRect(LABEL_PADDING_X, y, LABEL_INNER_WIDTH, routeHeight, 4).fill("#ffffff").strokeColor("#d9e2ec").lineWidth(0.7).stroke();
  doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.8);
  doc.text(`${fitText(guia.origen_nombre, "Origen")} -> ${fitText(guia.destino_nombre, "Destino")}`, LABEL_PADDING_X + 7, y + 9, {
    width: LABEL_INNER_WIDTH - 14,
    align: "center"
  });
  doc.fillColor("#334155").font("Helvetica-Bold").fontSize(6.3);
  doc.text(`Origen: ${fitText(guia.origen_codigo)}   |   Destino: ${fitText(guia.destino_codigo)}`, LABEL_PADDING_X + 7, y + 31, {
    width: LABEL_INNER_WIDTH - 14,
    align: "center"
  });

  y += routeHeight + 8;
  doc.fillColor("#1f2937").font("Helvetica-Bold").fontSize(6.8);
  doc.text("RECIBE:", LABEL_PADDING_X, y, { width: 34 });
  doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.2);
  doc.text(fitText(guia.recepcionista, "No registrado"), LABEL_PADDING_X + 34, y - 1, {
    width: LABEL_INNER_WIDTH - 34
  });

  y += 20;
  doc.roundedRect(LABEL_PADDING_X, y, LABEL_INNER_WIDTH, 48, 4).fill("#f8fafc").strokeColor("#e2e8f0").lineWidth(0.6).stroke();
  const metricWidth = (LABEL_INNER_WIDTH - 12) / 3;
  const metricX = LABEL_PADDING_X + 6;
  const metricY = y + 6;
  const metrics = [
    { label: "ITEMS", value: String(itemCount) },
    { label: "BULTOS", value: bultos },
    { label: "PESO", value: peso }
  ];

  metrics.forEach((metric, index) => {
    const currentX = metricX + index * metricWidth;
    if (index > 0) {
      doc.moveTo(currentX, metricY).lineTo(currentX, metricY + 36).strokeColor("#d8dee8").lineWidth(0.5).stroke();
    }
    doc.fillColor("#94a3b8").font("Helvetica-Bold").fontSize(5.6);
    doc.text(metric.label, currentX, metricY + 1, { width: metricWidth, align: "center" });
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.2);
    doc.text(metric.value, currentX, metricY + 15, { width: metricWidth, align: "center" });
  });

  y += 56;
  doc.roundedRect(LABEL_PADDING_X, y, LABEL_INNER_WIDTH, 24, 4).fill("#ffffff").strokeColor("#e2e8f0").lineWidth(0.55).stroke();
  doc.fillColor("#111827").font("Helvetica-Bold").fontSize(6.4);
  doc.text("Fecha/Hora:", LABEL_PADDING_X + 6, y + 8, { width: 44 });
  doc.font("Helvetica-Bold").fontSize(6.4).text(printedAt, LABEL_PADDING_X + 48, y + 8, {
    width: LABEL_INNER_WIDTH - 54
  });

  y += 32;
  const barcodeWidth = LABEL_INNER_WIDTH - 18;
  const barcodeX = LABEL_PADDING_X + (LABEL_INNER_WIDTH - barcodeWidth) / 2;
  drawBarcode(doc, code, barcodeX, y, barcodeWidth, 28);
  doc.fillColor("#111827").font("Helvetica-Bold").fontSize(6.3).text(code, LABEL_PADDING_X, y + 32, {
    width: LABEL_INNER_WIDTH,
    align: "center"
  });
}

function drawReportHeader(doc, filtros, resumen) {
  doc.fillColor("#0d2438").fontSize(18).text("Hospital San Jose de Chincha", 40, 40);
  doc.fillColor("#4b5f70").fontSize(10).text("Reporte consolidado de guias", 40, 62);
  doc.text(`Generado: ${new Date().toLocaleString()}`, 380, 62, { align: "right" });
  doc.moveTo(40, 88).lineTo(555, 88).strokeColor("#d7e2eb").stroke();

  doc.fillColor("#102335").fontSize(10);
  doc.text(`Mes: ${filtros.mes || "Todos"}`, 40, 104);
  doc.text(`Año: ${filtros.anio || "Todos"}`, 180, 104);
  doc.text(`Estado: ${filtros.estado || "Todos"}`, 320, 104);
  doc.text(`Destino: ${filtros.destino_id || "Todos"}`, 40, 124);
  doc.text(`Total guias: ${resumen.total_guias}`, 40, 154);
  doc.text(`Total bultos: ${resumen.total_bultos}`, 180, 154);
}

function drawReportTableHeader(doc, y) {
  doc.rect(40, y, 515, 22).fill("#edf3f8");
  doc.fillColor("#0d2438").fontSize(9);
  doc.text("Guia", 46, y + 6);
  doc.text("Fecha", 112, y + 6);
  doc.text("Origen", 175, y + 6);
  doc.text("Destino", 275, y + 6);
  doc.text("Bultos", 412, y + 6);
  doc.text("Estado", 472, y + 6);
}

const pdfService = {
  async generarGuia(guia, items) {
    const outputDir = appService.ensureDirectory(path.join(app.getPath("documents"), "GuiasHospital", "guias"));
    const targetPath = path.join(outputDir, `guia_${guia.id}_${Date.now()}.pdf`);
    const dynamicHeight = estimateTicketHeight(guia, items);

    await writePdf(targetPath, (doc) => drawGuideLabel(doc, guia, items), { size: [LABEL_WIDTH, dynamicHeight], margin: 0 });

    return targetPath;
  },

  async generarReporte(resumen, filtros, rows) {
    const outputDir = appService.ensureDirectory(path.join(app.getPath("documents"), "GuiasHospital", "reportes"));
    const targetPath = path.join(outputDir, `reporte_guias_${Date.now()}.pdf`);

    await writePdf(targetPath, (doc) => {
      drawReportHeader(doc, filtros, resumen);

      let y = 190;
      drawReportTableHeader(doc, y);
      y += 28;

      rows.forEach((row, index) => {
        if (y > 760) {
          doc.addPage();
          drawReportHeader(doc, filtros, resumen);
          y = 190;
          drawReportTableHeader(doc, y);
          y += 28;
        }

        doc.fillColor("#102335").fontSize(8.5);
        doc.text(row.nro_guia || `REG-${row.id}`, 46, y);
        doc.text(row.fecha_emision, 112, y);
        doc.text(row.origen_nombre, 175, y, { width: 90 });
        doc.text(row.destino_nombre, 275, y, { width: 120 });
        doc.text(`${row.nro_bultos || 0}/${row.total_bultos || 0}`, 412, y, { width: 48, align: "center" });
        doc.text(row.estado, 472, y, { width: 72 });
        y += 18;
      });
    });

    return targetPath;
  }
};

module.exports = { pdfService };
