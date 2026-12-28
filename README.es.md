# Vitrina

**Direcciones de diseño que puedes ver, hechas con tu producto real.**

[English](README.md)

Vitrina es una skill de diseño frontend para agentes. Lee tu proyecto y abre en tu navegador una galería con 3–4 direcciones distintas y de nivel producción para **tus pantallas reales, con datos de tu propio dominio**. Eliges una, la refinas y Vitrina escribe los tokens de diseño y un `DESIGN.md` en tu repo.

> Estado: en desarrollo (v1). Sigue el [roadmap](https://github.com/Arenx3/vitrina/issues).

## Instalación

```bash
npx skills add Arenx3/vitrina
```

Funciona con Claude Code, Cursor, Codex y otros agentes compatibles con el [CLI de skills](https://github.com/vercel-labs/skills). El instalador requiere Node.js 22.20+; los scripts de la skill funcionan con Node.js 18+.

## Uso

| Comando | Qué hace |
| --- | --- |
| `explore` | Genera 3–4 direcciones para tus pantallas clave y abre la galería |
| `refine` | Toma la ganadora y produce variaciones sutil, media y atrevida |
| `apply` | Escribe los tokens (tema shadcn, Tailwind v4 `@theme`, preset de Tailwind v3, variables CSS o `tokens.json`), lleva la dirección a tus componentes y momentos héroe, y escribe `DESIGN.md` |

Pídeselo a tu agente con lenguaje natural, por ejemplo: *"usa vitrina para explorar un nuevo look del dashboard"*. En un proyecto típico la primera galería se abre en unos 15 minutos; los agentes que pueden lanzar subagentes construyen las direcciones en paralelo.

## La galería

`explore` y `refine` abren una galería local en `http://127.0.0.1:4400/`:

- **Grid** muestra todas las direcciones a la vez, marcadas A, B, C, D; **Focus** muestra una a tamaño completo; **Compare** pone dos bajo un slider dividido, con scroll sincronizado.
- Cambia de pantalla, de estado (default, loading, empty, error), entre claro y oscuro, y entre escritorio (1440 × 900) y móvil (390 × 844).
- **Choose** o **Refine**, con notas opcionales, guarda tu elección en `.vitrina/`, donde tu agente la recoge.
- Los previews se recargan solos mientras el agente los reconstruye. Todo funciona con teclado; pulsa `?` para ver los atajos.

El servidor es un solo script de Node.js sin dependencias. Solo escucha en tu máquina y se apaga solo tras una hora sin pestañas abiertas.

## El filtro de calidad

Antes de abrir la galería, cada dirección pasa por `scripts/gate.mjs`:

- **Contraste** de cada par de texto y superficie de los tokens, en claro y oscuro, contra los mínimos de WCAG.
- **Patrones de plantilla** leídos del HTML y el CSS: degradados violeta-azul, emojis como íconos, resplandores, texto con degradado, lorem ipsum y nombres de relleno, valores fijos en el código, anillos de foco eliminados, acciones que solo aparecen con hover y más.
- **Revisiones renderizadas** en un navegador headless: todo centrado, jerarquía plana, espaciado uniforme, objetivos de menos de 24 px, desbordamiento horizontal en móvil y en anchos de tableta y laptop, campos tan pequeños que el iPhone hace zoom, campos y botones principales de menos de 44 px en un teléfono, controles de distinta altura lado a lado, contraste real del texto, texto sobre color saturado.
- **Capturas y una hoja de contactos** por pantalla (escritorio, móvil, el otro tema, cada estado, una prueba de entrecerrar los ojos con desenfoque) que el agente revisa por punto focal, jerarquía, ritmo y alineación.

El `tokens.css` de cada dirección además sube controles y filas a 44 px y reduce el margen de página a 16 px por debajo de 768 px, y apply escribe lo mismo en el proyecto. Las direcciones que fallan se rehacen. Las revisiones renderizadas usan Chrome, Edge, Brave o Chromium si hay uno instalado (no se descarga nada); define `VITRINA_BROWSER` para elegir uno. Sin navegador, el filtro corre lo demás y dice qué se saltó.

## Refinar

Elige **Refine** en una dirección, di qué conservar y qué cambiar, y tu agente construye tres variaciones de ella sobre las mismas pantallas:

- **Sutil**: el mismo carácter, con valores movidos un paso (tamaño de texto, croma y tono del acento, radio, espaciado).
- **Media**: un eje se mueve una posición, por ejemplo de densidad compacta a regular.
- **Atrevida**: se mueven dos ejes, o se reemplaza el elemento distintivo.

Cada ronda de refine guarda de qué ronda y dirección viene y tus notas, y pasa por el mismo filtro de calidad, que además comprueba que cada variación cumpla su regla. La mayoría de las elecciones se resuelven en dos o tres rondas.

## En qué es distinta

- **Recetas, no adjetivos.** Cada dirección se define con valores medibles: escala tipográfica, tracking, paletas OKLCH, opacidad de bordes, radio, modelo de elevación, densidad, curvas de animación.
- **Diseños, no pieles.** Cada receta acomoda cada tipo de pantalla a su manera (tablas, tableros, detalle, comparaciones, dashboards, formularios, landings), nombra el momento protagonista con el que abre cada pantalla y lista los detalles de oficio que se construyen al píxel. El protagonista nunca tapa el trabajo de la pantalla: en listas, tableros y precios queda en una franja de 40% de la primera pantalla o menos, y el filtro bloquea cualquier pantalla cuyas filas, planes o campos empiecen debajo del pliegue. Una dirección reorganiza tu pantalla; no la recolorea. Los momentos protagonistas parten de una biblioteca de diez patrones medidos (franjas de KPI con sparklines, franjas de etapas, medidores, líneas de tiempo, tarjetas de tablero, matrices de comparación, anillos de puntaje, barras de comandos, chips de filtro, estados vacíos dibujados) que toman los tokens de cada dirección y pasan el filtro de calidad en claro y oscuro.
- **Distancia real entre opciones.** Las direcciones deben diferir en al menos 3 de 5 ejes (tema, densidad, tipografía, profundidad, expresividad), así nunca recibes cuatro copias con otro color de acento. Cada corrida incluye una opción audaz cuando alguna receta audaz encaja con tu producto; en pantallas densas es ruidosa en el chrome y silenciosa en los datos.
- **Diseños que conocen tu sector.** Vitrina lee a qué mundo sirve tu producto a partir de su nombre, README, rutas y modelos: un tostador de café, una agencia de autos, una clínica, un vivero. Doce notas de sector fijan las imágenes (o un sustituto hecho con tus registros cuando no tienes fotos), materiales, motivos, tono del texto y movimientos de color, cada una con su propia lista de clichés a evitar, y el sector cambia qué recetas se eligen. Dos tiendas de sectores distintos reciben corridas distintas, y el filtro comprueba que una pantalla siga leyéndose como su sector con el logo tapado.
- **Tus pantallas, tus datos.** Las vistas previas muestran las pantallas importantes de tu producto con contenido de tu dominio. Sin lorem ipsum ni landing genérica.
- **Filtro de calidad antes de que veas nada.** Se toma captura de cada dirección y se revisa jerarquía, contraste (WCAG), ritmo de espaciado y patrones genéricos de "plantilla". Las débiles se rehacen primero.
- **Estados completos.** Hover, press, focus, skeletons de carga, estados vacío y de error, tokens de animación.
- **Proceso ligero.** Máximo dos preguntas. Lo demás se infiere de tu código.

## Qué escribe en tu proyecto

- `.vitrina/`: corridas de la galería y tus elecciones (agrégalo a `.gitignore`).
- Tokens de diseño en el formato que usa tu stack, escritos sobre los nombres que tu proyecto ya declara (`--primary`, `--background`, `--color-brand`…), en su lugar. Lo nuevo va en un bloque marcado `vitrina:start` / `vitrina:end`, que el siguiente apply reemplaza.
- Tus componentes (button, card, badge, input, select, tabs, toggle, table, sidebar) con la altura, el radio, la profundidad, el foco, el hover y el movimiento de la dirección, medidos contra ella antes de que veas el diff, y el momento héroe de cada pantalla clave como componente de tu stack.
- `DESIGN.md`: el sistema elegido con todos sus valores, las clases de cada componente, por qué encaja con tu producto, tus notas de cada ronda y reglas de qué hacer y qué no, medidas en px y roles, para que el trabajo futuro sea consistente.

No se escribe nada fuera de `.vitrina/` hasta que ves el diff: `apply` prepara los archivos e imprime el diff primero, y escribe solo cuando confirmas, exactamente lo que viste. También lista los componentes que todavía tienen colores o tamaños fijos en el código, y los botones y campos con una altura propia donde se usan. Después revisa tus páginas reales en el servidor de desarrollo, por URL, con las mismas revisiones renderizadas del filtro (pasa una cookie de sesión para las páginas que piden iniciar sesión). Si lo corres de nuevo tras un `refine` o una nueva elección, conserva los valores de tokens y los archivos portados que tu proyecto cambió desde entonces.

## Desarrollo

La skill vive en [`skills/vitrina/`](skills/vitrina/). Los scripts usan solo la biblioteca estándar de Node.js.

```bash
npm test    # valida la skill y luego corre las pruebas unitarias
```

`scripts/validate-skill.mjs` revisa el frontmatter contra la [especificación de Agent Skills](https://agentskills.io/specification) y comprueba que existan todos los archivos a los que apunta la skill.

[`evals/`](evals/) mide la skill contra el mismo agente sin ella: cinco proyectos de muestra (dashboard SaaS, ATS, e-commerce, landing y app web móvil), capturas comparadas a ciegas por una persona y los propios checks de la skill corridos sobre ambos. Los resultados quedan registrados por commit en [`evals/results/`](evals/results/), así que un cambio en las recetas se puede medir antes de publicarlo. El protocolo está en [`evals/README.md`](evals/README.md) (en inglés).

## Licencia

[MIT](LICENSE)
