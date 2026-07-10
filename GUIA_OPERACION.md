# Guia de Operacion del Sistema

## Desarrollo diario
```powershell
cd C:\Users\dilme\Desktop\Sistema_HSJCH
npm.cmd run dev
```

## Inicializar o recrear base local
```powershell
cd C:\Users\dilme\Desktop\Sistema_HSJCH
npm.cmd run db:init
```

## Ejecutar migraciones
```powershell
cd C:\Users\dilme\Desktop\Sistema_HSJCH
npm.cmd run db:migrate
```

## Reaplicar datos semilla
```powershell
cd C:\Users\dilme\Desktop\Sistema_HSJCH
npm.cmd run db:seed
```

## Generar instalador de Windows
```powershell
cd C:\Users\dilme\Desktop\Sistema_HSJCH
npm.cmd install
npm.cmd run build:win
```

## Credenciales iniciales
- Usuario: `admin`
- Contrasena: `Admin2026!`

- Usuario: `asistente`
- Contrasena: `Admin2026!`

## Ubicaciones utiles
- Base local de escritorio: `C:\Users\dilme\AppData\Roaming\hospital-guias\db_guias_hospital.sqlite`
- Base creada manualmente en el proyecto: `C:\Users\dilme\Desktop\Sistema_HSJCH\db_guias_hospital.sqlite`
- Carpeta de reportes: `Documentos\GuiasHospital\reportes`
- Carpeta de backups: `Documentos\GuiasHospital\backups`

## Backups
- Backup manual disponible desde `Configuracion`.
- Backup automatico diario a las `23:00`.
- Retencion automatica de `30 dias`.
