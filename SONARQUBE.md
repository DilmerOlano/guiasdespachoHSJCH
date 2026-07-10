# SonarQube En Este Proyecto

## Lo que ya quedo preparado

- Archivo de configuracion: `sonar-project.properties`
- Comando npm: `npm run sonar`

## Requisitos previos

Necesitas tener un servidor SonarQube funcionando y un scanner disponible en la maquina.

Ejemplo comun:

- SonarQube Server en `http://localhost:9000`
- Token de acceso en la variable `SONAR_TOKEN`
- `sonar-scanner` instalado y disponible en `PATH`

## Ejecutar analisis

Desde la raiz del proyecto:

```powershell
$env:SONAR_HOST_URL="http://localhost:9000"
$env:SONAR_TOKEN="TU_TOKEN"
npm run sonar
```

Tambien puedes ejecutarlo sin script:

```powershell
sonar-scanner
```

## Cobertura de pruebas

La configuracion ya apunta a:

```text
coverage/lcov.info
```

Si luego quieres que SonarQube muestre coverage, primero debes generar ese archivo con tu herramienta de cobertura antes de correr el scanner.

## Alcance configurado

- Codigo fuente: `src`, `electron`
- Tests incluidos: `**/*.test.js`, `**/*.integration.test.js`
- Excluidos: `node_modules`, `dist`, `release`, `coverage`, `.agents`

## Nota

En esta maquina actual no estan disponibles `sonar-scanner` ni `java`, asi que el proyecto ya quedo listo, pero el analisis no puede ejecutarse hasta instalar el scanner o usar una distribucion oficial que ya incluya JRE.
