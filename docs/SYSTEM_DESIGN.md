# Arquitectura de Horatriz

La aplicación genera combinaciones de clases sin cruces a partir de la oferta académica. La selección, el cálculo y el guardado ocurren en el navegador.

## Flujo de la aplicación

`app/page.tsx` monta `HorariosApp`. La cabecera permite consultar la guía, cambiar el tema y acceder a los horarios guardados desde los tres pasos. La lógica de dominio vive en `lib/` y no importa componentes de React.

| Pantalla | Componentes | Función |
| --- | --- | --- |
| Importar | `PasoTexto`, `SubirArchivo`, `OcrUpload` | Texto, archivo o foto de la oferta |
| Revisar | `PasoRevisar`, `EditorFilas` | Corrección de clases y exclusión de filas |
| Horarios | `PasoCursosResultados`, `PreferenciasPanel` | Selección de materias, reglas de disponibilidad y resultados |
| Semana | `GridSemana` | Calendario semanal o agenda diaria en espacios estrechos |
| Resumen | `SuperVisualView`, `SuperVisual/` | Carga por día y hora, descansos y coincidencia con preferencias |
| Comparar | `ComparadorHorarios` | Comparación de hasta tres alternativas |
| Mis horarios | `Guardados`, `Exportar` | Consulta, eliminación y descarga de horarios guardados |

## Importación y agrupación

`lectorArchivos.ts` obtiene texto de TXT, CSV, Excel y PDF con texto seleccionable. La lectura de imágenes se hace con Tesseract en español. `ocr.ts` limpia los caracteres sin unir las líneas de la oferta.

`parser.ts` reconoce el formato de búsqueda de clases con `banner.ts`, el formato de impresión con `portal.ts`, tablas y texto libre. Las filas conservan los campos NRC, ID LIGA, sección y tipo de clase. `combinarFilas` evita duplicados y asigna identificadores únicos cuando se añade otra página. `filaValida` comprueba el día y el orden de las horas tanto al revisar como al generar.

`groups.ts` reúne las sesiones por curso y por liga. Por ejemplo, T1, P1 y L1 pertenecen al mismo grupo. Cuando hay varias alternativas de un tipo, `combosPorTipo` conserva juntas las reuniones del mismo NRC. En ausencia de liga se usa el NRC o el identificador de la fila.

## Generación y puntaje

`lib/hooks/useGeneracion.ts` espera 150 ms tras el último cambio y crea un Web Worker solo en el tercer paso. Una nueva selección cancela el temporizador y termina la búsqueda anterior. Solo se muestran resultados de la consulta vigente. Si falla la creación o carga del worker, el hook importa el motor y calcula en el hilo principal. En ese caso el dispositivo puede dejar de responder durante la búsqueda.

`generator.ts` ordena los cursos por cantidad de opciones. Antes del recorrido descarta los conflictos internos y aplica las secciones fijadas, los docentes y las restricciones independientes de la ruta. Durante la exploración controla los cruces y el máximo de horas por día. Al retroceder se libera una entrada por sesión, incluso si varias clases comparten el día.

`scoring.ts` calcula un puntaje de 0 a 100. Los pesos iniciales están en `DEFAULT_PREFERENCIAS` en `model.ts`. La elección de un perfil, docentes específicos y créditos objetivo afecta la clasificación.

El generador conserva hasta 60 opciones mediante inserción binaria estable. Primero compara coincidencias de docentes específicos, luego el puntaje y por último el tiempo libre entre clases. Al superar el presupuesto de 2000 ms, la marca `limite` indica que la búsqueda quedó incompleta. En conjuntos grandes los resultados pueden variar por dispositivo.

## Estado y exportación

- `useEstadoHorarios.ts` restaura los enlaces compartidos válidos y recurre a la copia local para los enlaces inválidos. El guardado espera 400 ms tras la última modificación y solo comienza después de restaurar el estado.
- `estado.ts` mantiene la versión 1 en `horatriz-estado-v1`, con compatibilidad para `hupao-estado-v1`. Los borradores están en `horatriz-borradores` y la vista elegida en `horatriz_vista_preferida`.
- `lib/colores.ts` conserva la paleta asignada y prioriza colores distintos para los cursos nuevos. El logotipo y la ilustración están en `public/horatriz.svg` y `public/agenda.svg`.
- Al descargar un PNG, `Exportar` monta una cuadrícula de lunes a domingo sin controles ni avisos de cupos. Carga `html-to-image` bajo demanda y desmonta la cuadrícula al terminar. `ical.ts` genera los eventos semanales del calendario.

## Despliegue y rendimiento

Next.js prerenderiza la página en el build. En Vercel se usa la configuración del proyecto Next.js sin una API de cálculo. Cada navegador procesa su propia oferta. Solo se descargan los componentes de revisión, resultados, comparación y resumen cuando se necesitan. Excel y PDF también se cargan bajo demanda. El worker de PDF.js forma parte del build. El reconocimiento de fotos necesita descargar el motor y el modelo de español la primera vez.

Las filas importadas y los borradores se guardan en el navegador. Los enlaces compartidos incluyen datos de la oferta y las preferencias en el fragmento. Quien recibe el enlace puede leer esa información.

## Verificación

Ejecutar `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`, en ese orden. Para probar la compilación local se usa `npm run start`.

- Importar el ejemplo y comprobar que aparecen 4 cursos, 14 clases y 8 horarios.
- Editar una clase, añadir otra página y cambiar de preferencia durante la búsqueda. Verificar que solo se pueda guardar el resultado actual.
- Comprobar la vista diaria de celular, Semana, Resumen, Comparar, Mis horarios, descarga PNG e iCal.
- Probar el mismo archivo en sesiones aisladas. Si un dispositivo llega al límite de tiempo, sus resultados pueden diferir. Una prueba local no mide la red de los alumnos ni los límites del alojamiento.
- Si se reporta un fallo, registrar navegador, dispositivo, hora, método de entrada, cantidad de cursos y si aparece el aviso de búsqueda parcial. Contrastar las solicitudes fallidas de recursos estáticos con los registros del despliegue correspondiente.
