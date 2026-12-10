# Cine Data Lab

Laboratorio web de visualización de datos de cine (MVP). Plataforma en inglés.
PRD completo: `docs/PRD-v1.1.md`.

## Antes de escribir código
Leer `AGENTS.md`: esta versión de Next.js tiene cambios respecto a lo habitual;
consultar `node_modules/next/dist/docs/` antes de usar APIs de Next.

## Stack y decisiones
- Next.js (App Router) + TypeScript + Tailwind, desplegado en Vercel
- Gráficos: Recharts (scatter); la Huella es SVG propio (48 segmentos)
- Sin base de datos ni backend: los datos son un JSON estático en `/src/data`
- Sin cuentas, comentarios ni subtítulos/diálogo (fuera de alcance)
- Se publican solo datos derivados (HEX, números), nunca frames
- El estado de la vista (ejes, filtros, películas) vive en la URL
- Responsive y paleta apta para daltonismo

## Modelo de datos
Ver `docs/PRD-v1.1.md`, sección 6.3.

## Forma de trabajo
Tareas chicas, una por vez. No agregar dependencias sin avisar.
