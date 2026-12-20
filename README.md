# Horatriz

Genera horarios universitarios optimizados a partir de tu oferta académica.
Todo el procesamiento (parseo, agrupación por LIGA, generación y scoring) ocurre **100% en el navegador**: no hay base de datos ni API, y los cursos se procesan en tu propio dispositivo.

## Cómo usarlo

Si es tu primera vez, abre **Guía paso a paso** para practicar con dos cursos sin cambiar tus datos. **Ayuda** abre el paso en el que estás. Para ver dónde copiar la tabla de UPAO, pulsa **Ver guía con imágenes**.

1. En **Importar**, pega la tabla de tu portal o elige un archivo TXT, CSV, Excel o PDF. También puedes usar una foto o pegar una captura. Si quieres probar la aplicación primero, pulsa **Usar ejemplo** y **Detectar cursos**.
2. En **Revisar**, abre cada curso para corregir sus clases. El filtro **Por revisar** muestra días u horas incompletas o inválidas. **Añadir cursos** permite combinar páginas de la oferta.
3. En **Horarios**, selecciona cursos y abre sus ajustes para modificar créditos, docentes y secciones. Las preferencias ordenan las opciones y las reglas estrictas descartan horarios. En el celular encontrarás estos controles en **Ajustes**.
4. Compara hasta tres alternativas. Puedes guardar una en **Mis horarios**, descargar una imagen PNG o un calendario iCal. **Compartir** copia un enlace con la oferta y las preferencias para que otra persona pueda calcular las opciones en su dispositivo.

## Estructura

```
lib/
  model.ts      # tipos del dominio (Sesion, Opcion, Curso, Preferencias)
  parser.ts     # parseo de texto (columnas + texto libre + formato portal UPAO) y normalización
  portal.ts     # lector del formato "impresión en texto" del portal UPAO (NRC/ID LIGA/BLOQUE)
  groups.ts     # agrupación de T/P/L por ID LIGA → opciones válidas (y combos de alternativas)
  generator.ts  # backtracking con poda por solapamiento, opciones fijadas y límites
  scoring.ts    # puntuación 0-100 con pesos configurables y rango de créditos objetivo
  ocr.ts        # limpieza de texto reconocido por OCR
  lectorArchivos.ts # lectura de TXT/CSV/Excel (SheetJS) y PDF (pdf.js)
app/
  components/   # wizard, grid semanal, editor de filas, preferencias, OCR, archivo
tests/          # Vitest para parser, grupos, generador, scoring, OCR y archivos
```

## Comandos

```bash
npm ci               # instalar las dependencias del lockfile
npm run dev          # servidor de desarrollo
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # tests
npm run build        # build de producción
npm run start        # probar el build localmente
```

## Rendimiento y Vercel

El proyecto usa el preset de Next.js y no requiere base de datos ni variables de entorno. La página inicial se genera estáticamente. El navegador busca hasta 60 horarios en segundo plano y cancela la búsqueda anterior si cambias tus preferencias. Si se alcanza el límite de dos segundos, el resultado puede ser parcial. Fijar secciones reduce las combinaciones pendientes.

La aplicación incluye la fuente y el worker de PDF.js. Los PDF escaneados requieren una captura de la tabla. La primera lectura de una foto necesita conexión para descargar el lector y el modelo de español.

Consulta [la arquitectura y la guía de verificación](docs/SYSTEM_DESIGN.md).
