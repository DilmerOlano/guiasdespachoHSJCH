# Analisis del Sistema de Guias de Despacho HSJCH

## Fuente analizada
- Documento base: `C:\Users\dilme\Downloads\GUIA A DETALLE DEL SISTEMA.pdf`
- Extraccion de trabajo:
  - `C:\Users\dilme\Desktop\Sistema_HSJCH\guia_sistema_extraida.txt`
  - `C:\Users\dilme\Desktop\Sistema_HSJCH\guia_sistema_extraida_limpia.txt`

## Objetivo del sistema
Aplicacion de escritorio para Windows orientada al area de farmacia/almacen del Hospital San Jose de Chincha. Su funcion principal es registrar, gestionar, imprimir, entregar y auditar guias de despacho de medicamentos e insumos hacia establecimientos de salud de la red Chincha.

## Alcance funcional
- Autenticacion con roles `ADMIN` y `ASISTENTE`.
- Registro de guias de despacho con items detallados.
- Listado, filtro, impresion, entrega y anulacion de guias.
- Gestion de origenes.
- Gestion de destinos o establecimientos.
- Administracion de usuarios.
- Dashboard general.
- Dashboard de reportes con exportacion a Excel y PDF.
- Auditoria de operaciones criticas.
- Backup automatico de base de datos.
- Auto-update y empaquetado para distribucion en Windows.

## Roles y permisos
### ADMIN
- Acceso total a guias, origenes, destinos, usuarios, reportes y configuracion.
- Puede crear, editar, imprimir, anular y administrar catalogos.

### ASISTENTE
- Puede crear guias, ver listado, imprimir y confirmar entrega.
- No debe poder administrar usuarios, origenes, destinos ni reportes.

## Stack definido por el documento
- `Electron 30+`
- `React 18`
- `Vite 5`
- `SQLite` con `better-sqlite3`
- `Knex` para migraciones
- `bcryptjs` para contrasenas
- `PDFKit` para guias y reportes PDF
- `ExcelJS` para reportes XLSX
- `Zustand` para estado global
- `React Hook Form` para formularios
- `React Router`
- `Tailwind CSS`
- `electron-updater`
- `electron-store`
- `node-cron`

## Arquitectura esperada
### Capa desktop
- Electron envuelve toda la app.
- `Main Process` centraliza DB, seguridad, archivos, PDF, Excel e impresion.
- `Renderer Process` contiene toda la UI en React.
- `Preload` expone una API segura con `contextBridge`.

### Reglas de seguridad de arquitectura
- `nodeIntegration: false`
- `contextIsolation: true`
- El renderer no accede directo a Node ni a SQLite.
- Toda validacion fuerte vive en `Main`.
- Toda escritura a DB pasa por servicios.

## Modelo de datos principal
### `usuarios`
- `username` unico e insensible a mayusculas.
- `password_hash`
- `nombre_completo`
- `rol`: `ADMIN | ASISTENTE`
- `activo`

### `origenes`
- Catalogo de almacenes/hospitales que despachan.
- Campos operativos: codigo, nombre, tipo, distrito, responsable, telefono, activo.

### `establecimientos`
- Destinos de la red.
- Igual que origenes, con `creado_por`.

### `guias`
- Entidad principal del sistema.
- Relaciones: `origen_id`, `destino_id`, `usuario_id`.
- Datos clave: `nro_guia`, `fecha_emision`, `fecha_recojo`, `recepcionista`, `nro_item`, `valorizado`, `nro_bultos`, `total_bultos`, `peso_referencia`.
- Estados: `Registrada`, `Impresa`, `Entregada`, `Anulada`.
- Trazabilidad: `impreso_en`, `impreso_por_id`, `entregado_en`, `entregado_por_id`, `motivo_anulacion`.

### `items_guia`
- Detalle de productos/insumos.
- Cada item guarda descripcion, codigo, cajas, unidades por caja, cantidad, unidad, precio unitario, orden.
- `subtotal` calculado en DB.

### `reportes`
- Registro historico de exportaciones.
- Guarda filtros, formato, estado y ruta del archivo generado.

### `auditoria`
- Log obligatorio de operaciones criticas.
- Debe registrar accion, tabla, registro, detalle, maquina y fecha.

### Vistas
- `v_guias`
- `v_items_guia`
- `v_resumen_por_destino`

## Modulos funcionales
### 1. Login
- Formulario con usuario/correo y contrasena.
- Opcion recordar sesion.
- Bloqueo temporal despues de 5 intentos fallidos por 30 segundos.
- Persistencia de sesion en `electron-store`.

### 2. Dashboard
- 3 metricas principales:
  - total de guias
  - guias impresas
  - guias entregadas
- Tabla con ultimas 10 guias.
- Badges por estado.

### 3. Nueva guia
- Formulario con encabezado, origen, destino, detalles de envio e items.
- Calculo en tiempo real de subtotales, total valorizado y numero de items.
- Validaciones de unicidad de numero de guia y consistencia de fechas.

### 4. Listado de guias
- Busqueda con debounce sobre numero, recepcionista, destino y origen.
- Acciones:
  - ver detalle
  - imprimir
  - entregar
  - editar
  - anular

### 5. Gestion de origenes
- Solo `ADMIN`.
- Segun el documento, inicialmente solo edicion/activacion.
- La creacion puede quedar opcional para una segunda iteracion.

### 6. Gestion de destinos
- Solo `ADMIN`.
- Alta, edicion y activacion/desactivacion.

### 7. Usuarios
- Solo `ADMIN`.
- Alta, edicion, activacion/desactivacion.
- Restricciones:
  - no editar al usuario actual
  - no desactivar el unico admin activo

### 8. Reportes
- Solo `ADMIN`.
- Filtros por mes, anio, destino y estado.
- Exporta a Excel y PDF.

## Flujos criticos de negocio
### Ciclo de vida de una guia
1. Se crea con estado `Registrada`.
2. Se imprime y cambia a `Impresa`.
3. Se entrega y cambia a `Entregada`.
4. Puede anularse solo si no esta `Entregada`.

### Flujo de impresion
1. Generar PDF con datos de guia e items.
2. Guardar temporalmente.
3. Abrir con visor PDF nativo de Windows.
4. El usuario imprime desde el dialogo del sistema operativo.
5. Luego marcar como `Impresa`.

### Flujo de entrega
1. Solo aplica a guias `Impresa`.
2. Confirmacion explicita.
3. Actualizar `entregado_en` y `entregado_por_id`.

### Flujo de anulacion
1. Solo para `Registrada` o `Impresa`.
2. Permite motivo opcional.
3. Debe quedar en auditoria.

## Reglas de negocio extraidas
- `RN-01` Solo `ADMIN` gestiona usuarios, origenes, destinos y reportes.
- `RN-02` Una guia `Entregada` no puede anularse ni editarse.
- `RN-03` Solo se puede entregar una guia `Impresa`.
- `RN-04` Al imprimir, el estado cambia automaticamente a `Impresa`.
- `RN-05` No se eliminan registros; solo se desactivan o anulan.
- `RN-06` El numero de guia puede estar vacio al crear, pero debe ser obligatorio al imprimir.
- `RN-07` Origenes y destinos inactivos no aparecen en selects.
- `RN-08` Toda operacion critica debe registrarse en `auditoria`.
- `RN-09` No se puede desactivar el unico `ADMIN` activo.
- `RN-10` Backup diario a las 11 PM con retencion de 30 dias.
- `RN-11` `subtotal = cantidad * precio_unitario`.
- `RN-12` `valorizado = suma de subtotales`.

## IPC requerido
### Auth
- `auth:login`
- `auth:logout`
- `auth:check-session`

### Guias
- `guias:listar`
- `guias:obtener`
- `guias:crear`
- `guias:actualizar`
- `guias:imprimir`
- `guias:entregar`
- `guias:anular`
- `guias:items`

### Catalogos y administracion
- `origenes:listar`
- `origenes:obtener`
- `origenes:actualizar`
- `origenes:toggle`
- `destinos:listar`
- `destinos:obtener`
- `destinos:crear`
- `destinos:actualizar`
- `destinos:toggle`
- `usuarios:listar`
- `usuarios:obtener`
- `usuarios:crear`
- `usuarios:actualizar`
- `usuarios:toggle`

### Reportes y app
- `reportes:dashboard`
- `reportes:exportar-excel`
- `reportes:exportar-pdf`
- `app:version`
- `app:backup-db`
- `app:open-file`

## Impresion y reportes
### PDF de guia
- Formato `A4`.
- Logo institucional.
- Cabecera con hospital, red y numero de guia.
- Datos de origen, destino, fechas y recepcionista.
- Tabla de items.
- Totales.
- Zona de firmas.

### Excel de reportes
- Hoja `Guias` con detalle filtrado.
- Hoja `Resumen` con metricas y ranking.
- Colores condicionales por estado.
- Totales al pie.

## Sesion y seguridad
- Sesion almacenada con `electron-store`.
- Clave de encriptacion por variable de entorno.
- Rutas protegidas por rol.
- Entorno productivo con BrowserWindow endurecido.

## Operacion y soporte
- Auto-update por GitHub Releases.
- Instalador `NSIS`.
- Backup automatico diario.
- Seeds iniciales para admin y establecimientos.

## Hallazgos importantes para construir bien
### Lo que ya esta muy definido
- Stack tecnico.
- Estructura de carpetas.
- Entidades y relaciones.
- Estados de la guia.
- Permisos por rol.
- Canales IPC.
- Flujos principales.

### Lo que sigue ambiguo o conviene cerrar antes de desarrollar
- Si `ASISTENTE` puede editar guias creadas por otros usuarios o solo las suyas.
- Si la numeracion `nro_guia` sigue una serie manual o una serie institucional.
- Si la impresion debe marcar estado `Impresa` antes o despues de confirmar que realmente se imprimio.
- Si el campo `valorizado` debe ser siempre editable o recalculado en estricto desde items.
- Si se requiere historial de cambios por campo en guias, no solo auditoria general.
- Si los backups deben poder restaurarse desde UI.
- Si el sistema operara totalmente offline o luego se sincronizara con otro origen.

## Recomendacion de implementacion por fases
### Fase 1
- Base Electron + React + SQLite.
- Login y sesion.
- CRUD de guias + items.
- Listado, detalle y estados.
- Impresion PDF.

### Fase 2
- Catalogos de origenes y destinos.
- Usuarios.
- Auditoria completa.
- Dashboard principal.

### Fase 3
- Reportes avanzados.
- Exportaciones Excel/PDF.
- Backup UI.
- Auto-update e instalador.

## Decision tecnica recomendada
- Tomar este PDF como especificacion funcional base.
- Convertir estas reglas en:
  - historias de usuario
  - esquema SQL real
  - contratos IPC
  - validaciones de servicio
  - pruebas de flujo por estado

## Siguiente paso ideal
- Elaborar desde este analisis una lista priorizada de modulos para empezar el desarrollo real:
  1. base del proyecto
  2. base de datos y migraciones
  3. autenticacion
  4. modulo de guias
  5. impresion
  6. reportes
