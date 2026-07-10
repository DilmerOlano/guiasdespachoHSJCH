const path = require("path");
const ExcelJS = require("exceljs");
const { app } = require("electron");
const { appService } = require("./app.service");

function stateFill(state) {
  if (state === "Entregada") return "FFD1FAE5";
  if (state === "Impresa") return "FFFDE7C3";
  if (state === "Anulada") return "FFFEE2E2";
  return "FFE2E8F0";
}

const excelService = {
  async exportarGuias(resumen, filtros, rows, ranking) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Guias");
    const summary = workbook.addWorksheet("Resumen");

    sheet.columns = [
      { header: "N", key: "id", width: 8 },
      { header: "N Guia", key: "nro_guia", width: 18 },
      { header: "Fecha", key: "fecha_emision", width: 14 },
      { header: "Origen", key: "origen_nombre", width: 28 },
      { header: "Destino", key: "destino_nombre", width: 28 },
      { header: "Recepcionista", key: "recepcionista", width: 24 },
      { header: "Bultos", key: "total_bultos", width: 12 },
      { header: "Estado", key: "estado", width: 14 }
    ];

    sheet.mergeCells("A1:H1");
    sheet.getCell("A1").value = "Hospital San Jose de Chincha - Reporte de Guias";
    sheet.getCell("A1").font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
    sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
    sheet.getCell("A1").alignment = { horizontal: "center" };

    sheet.getRow(3).values = sheet.columns.map((column) => column.header);
    sheet.getRow(3).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2F6B9A" } };

    rows.forEach((row, index) => {
      const excelRow = sheet.addRow({
        ...row,
        nro_guia: row.nro_guia || `REG-${row.id}`
      });

      if (index % 2 === 1) {
        excelRow.eachCell((cell) => {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        });
      }

      excelRow.getCell(8).fill = { type: "pattern", pattern: "solid", fgColor: { argb: stateFill(row.estado) } };
    });

    const totalRow = sheet.addRow({
      origen_nombre: "TOTAL",
      total_bultos: resumen.total_bultos
    });
    totalRow.font = { bold: true };

    summary.addRows([
      ["Filtro mes", filtros.mes || "Todos"],
      ["Filtro año", filtros.anio || "Todos"],
      ["Filtro estado", filtros.estado || "Todos"],
      ["Filtro destino", filtros.destino_id || "Todos"],
      [],
      ["Total guias", resumen.total_guias],
      ["Total bultos", resumen.total_bultos],
      ["Establecimientos activos", resumen.establecimientos_activos],
      [],
      ["Ranking", "Total guias"]
    ]);

    summary.getRow(10).font = { bold: true };
    summary.getRow(10).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
    ranking.forEach((item) => {
      summary.addRow([item.nombre, item.total_guias]);
    });

    const outputDir = appService.ensureDirectory(path.join(app.getPath("documents"), "GuiasHospital", "reportes"));
    const targetPath = path.join(outputDir, `reporte_guias_${Date.now()}.xlsx`);
    await workbook.xlsx.writeFile(targetPath);
    return targetPath;
  }
};

module.exports = { excelService };
