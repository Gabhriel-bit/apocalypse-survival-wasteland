# Formato de los textos de la wiki

Una página = un archivo `wiki/textos/<pagina>.csv`. **El orden de las filas es el orden de la página.**
Columnas (UTF-8, coma, comillas dobles):

`clave,tipo,en_us,es_es,pt_br,antes,nota,estado`

- **clave:** `wiki.<pagina>.<seccion>.<nombre>`, única en toda la wiki.
- **antes, nota:** el texto anterior y una nota para quien edita. No salen en el sitio.
- **estado:** vacío = ya está en la release. `propuesta:arte-mobs` = todavía es propuesta de esa rama; sale solo en el sitio interno, con su marca; el público no lo muestra. En un `h2` vale para toda la sección.
  `si:<hecho>` o `no:<hecho>` = sale solo si el pack de hoy lo cumple; varios, separados por espacio. Los hechos están en `wiki/datos/hechos.json` y se agregan en `extraer/pack.mjs`.

## Tipos

| tipo | Qué sale |
|---|---|
| `titulo` | Título de la página (una vez, primera fila) |
| `bajada` | Una o dos frases debajo del título; también es el resumen del buscador |
| `h2`, `h3` | Sección; el ancla es la última parte de la clave |
| `p` | Párrafo |
| `lista` | Punto de una lista (filas seguidas = una lista) |
| `paso` | Paso numerado (filas seguidas = una lista numerada) |
| `aviso` | Recuadro de peligro |
| `consejo` | Recuadro de consejo |
| `pregunta`, `respuesta` | Problemas comunes; van en pareja |
| `img:<archivo>` | Imagen de `wiki/img/`; el texto es la descripción (para quien no la ve). Si se leen palabras del juego, una por idioma: `<archivo>.en.jpg`, `.es.jpg` y `.pt.jpg` |
| `punto:<x>,<y>` | Va después de una `img:`: número sobre la imagen (en % de ancho y alto) y su explicación debajo |
| `datos:<tabla>` | Tabla generada desde el pack. Sin texto, o con el título de la tabla |
| `tapado` / `fin_tapado` | Empieza / termina un bloque cerrado que el lector abre. El texto de `tapado` es lo que se lee antes de abrir: no debe contar nada, tampoco el `h2` de arriba. El nombre de cada acto va adentro, como `h3` |

## Dentro del texto

- `**negrita**` y `[texto](pagina)` o `[texto](pagina#seccion)`. Nada más de formato.
  `[GitHub](errores)` lleva a la página para avisar errores; la dirección está en `paginas.mjs`, en `EXTERNOS`.
- **Ningún número del juego escrito a mano.** Se pone la llave y el generador pone el valor: `{horda.cada_dias}`.
  Las llaves que existen están en `wiki/datos/LLAVES.md`. La prueba falla si hay una cifra suelta o una llave que no existe.
- Si el dato no está en la lista, se deja pedido: `{?cuántos golpes aguanta la barricada}`. La prueba lo junta en una lista; o lo saco del pack o digo que no se puede.
- Nombres oficiales, en el idioma de la página: `{item:kubejs:amuleto_alerta}`, `{mob:rottencreatures:zap}`, `{tecla:key.inventory}`.
- Una cifra que no es un dato del juego ("los primeros 10 minutos") se permite escribiendo `cifra-ok` en `nota`.
- La misma fila lleva las mismas llaves en los tres idiomas.

## Páginas

`inicio`, `primeros-10-minutos`, `primera-horda`, `clases`, `personajes-y-oficios`, `armas`, `armaduras-y-escudos`, `comida-y-agua`,
`infeccion`, `zombis` (y una por criatura: `mob-<nombre>`), `jefes`, `mapa-y-lugares`, `vehiculos`, `muerte-y-radios`,
`multijugador`, `instalar`, `servidor`, `problemas`, `creditos`, `historia` (aparte, todo tapado).
