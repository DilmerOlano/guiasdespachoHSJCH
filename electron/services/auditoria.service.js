const { execute } = require("./mysql-write.service");
const { resolveAuditLevel, resolveAuditModule } = require("./audit-helpers");

const auditoriaService = {
  log({ usuarioId = null, accion, tabla, registroId = null, detalle = null, modulo = null, nivel = null }) {
    return execute(
      `
        INSERT INTO auditoria (usuario_id, accion, tabla, modulo, nivel, registro_id, detalle)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        usuarioId,
        accion,
        tabla,
        resolveAuditModule(tabla, modulo),
        resolveAuditLevel(accion, nivel),
        registroId,
        detalle ? JSON.stringify(detalle) : null
      ]
    ).catch((error) => {
      console.warn("[auditoria] No se pudo registrar el evento:", error?.message || error);
      return null;
    });
  }
};

module.exports = { auditoriaService };
