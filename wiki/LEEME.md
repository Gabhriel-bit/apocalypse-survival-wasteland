# Wiki de Apocalypse Survival: Wasteland

Un sitio en inglés, español y portugués que se arma con los textos de `textos/` y los datos que se leen de `pack/`. Describe la versión que
dice `pack/pack.toml`. No usa nada de internet: también se abre como archivo local.

## Uso

| Quiero | Comando |
|---|---|
| Ver el sitio público, el que se puede publicar | `node wiki/generar.mjs` y abrir `wiki/sitio/index.html` |
| Ver el sitio interno, con las propuestas | `node wiki/generar.mjs --interno` y abrir `wiki/sitio-interno/index.html` |
| Actualizar los datos cuando cambia el pack | `node wiki/extraer/extraer.mjs` |
| Saber si algún dato quedó viejo | `node wiki/extraer/extraer.mjs --revisa` |
| Actualizar vida, armadura y comida | correr `extraer/volcar_atributos.js` en un servidor de prueba y después `node wiki/extraer/juego.mjs <wiki_atributos.json>` |
| Correr las pruebas (un segundo) | `node wiki/pruebas/probar.mjs` |
| Probar en Chrome, en PC y celular | `node wiki/generar.mjs --interno` y `node wiki/pruebas/navegador.mjs` |
| Aceptar un cambio de diseño | `node wiki/pruebas/navegador.mjs --acepta` |

Hace falta Node 22. Los nombres oficiales y las armas salen de los jars de los mods y de Minecraft 1.20.1; si no están en esta PC,
`--pack` actualiza solo lo que sale del repositorio y esas pruebas se saltean con aviso.

## Dónde está cada cosa

- `extraer/`: lee el pack. `datos/`: lo que sacó; no se edita a mano. `datos/LLAVES.md`: la lista de valores para los textos.
- `textos/`: una página por archivo, en tres idiomas. El formato está en `textos/LEEME.md`.
- `datos/juego.json`: lo que solo existe con el juego abierto. Si cambian los mods, una prueba avisa que hay que medirlo otra vez.
- `tablas.mjs`: las tablas. `paginas.mjs`: orden, menú y direcciones. `plantilla/`: estilo y buscador.
- `img/ORIGEN.csv`: de dónde salió cada imagen. Todas son capturas del pack o arte propio.

## Cómo sabe el lector qué existe

Lo que está en una rama y no en la release lleva `propuesta:<rama>` en la columna `estado`. Cuando la rama entra en la release, se borra ese
valor y el texto pasa solo al sitio público.

| | Público (por defecto) | Interno (`--interno`) |
|---|---|---|
| Carpeta | `wiki/sitio` | `wiki/sitio-interno` |
| Propuestas | No salen, tampoco en el buscador | Salen con borde rayado y la frase "Todavía no está en el juego" |
| Archivos que usa cada página | No salen | Salen al pie |

`pruebas/publico.test.mjs` falla si en el público aparece una rama, una ruta, un archivo del repositorio o un texto propuesto.

## Lo que cuenta la trama

La página de historia es pública, con aviso y tapada. Lo que va entre `tapado` y `fin_tapado`, en cualquier página, no se escribe en el HTML:
queda en `r/tapado-<idioma>.js` y la página lo pide recién cuando la persona lo abre. Por eso no lo encuentran el buscador, la vista previa de un
enlace, el teclado ni un lector de pantalla. Sin JavaScript no se puede abrir, y la página lo dice.
Lo prueban `pruebas/sitio.test.mjs` (los archivos) y `pruebas/navegador.mjs` (Chrome, los tres idiomas).

## Publicar

El sitio va a GitHub Pages con `.github/workflows/wiki.yml`. **Corre solo a mano**: ningún push ni merge publica nada.

1. Una vez: Settings > Pages > Source: GitHub Actions.
2. Actions > Wiki > Run workflow, en la rama de la versión que se quiere mostrar. El botón aparece cuando
   `wiki.yml` está en `main`; para publicar desde otra rama hay que permitirla en Settings > Environments > github-pages.
3. Si las pruebas fallan, no publica. Para volver atrás, se corre otra vez desde el commit anterior.

Los errores llegan por los Issues del repositorio: el enlace está en todas las páginas y en Preguntas y problemas.

## Cuando cambia el pack

`node wiki/extraer/extraer.mjs` y después las pruebas. Los textos que dependen de un arreglo (`si:` / `no:`) cambian solos.
