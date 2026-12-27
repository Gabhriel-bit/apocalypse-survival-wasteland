# El diario del sobreviviente

**Estado: aprobado para la versión siguiente, no para la 26.12.8.0.** Hay un boceto; no hay nada programado.

## Decidido por Gabriel (27-12-2026)

- Lo que encuentra una persona aparece en el diario de todo el grupo.
- Entran con el diario los cuatro primeros acertijos: el casillero de Dunn, la gasolinera, la escuela de Cinder Gap y las fichas de Vandermark. También la búsqueda del gato.
- No es prioridad ahora. No se junta a la rama de la 26.12.8.0.

## Tableta y diario

| | Tableta | Diario |
|---|---|---|
| Pregunta que contesta | ¿Qué hago ahora? | ¿Qué pasó y qué encontré? |
| Story | Los capítulos, con sus cuentas | Lo leído, visto y escuchado, por acto |
| Paso de uno a otro | Un capítulo abre su parte del diario | — |

## Cómo funciona

- **Abrir:** botón junto al de estadísticas, o una tecla. No es un objeto, así que no se pierde al morir ni ocupa casilla.
- **Encontrar un papel:** se ve grande unos segundos, pasa al diario y queda un aviso chico.
- **Leer:** agrandar, acercar y dar vuelta.
- **Lo que falta:** una línea cortada o una marca de cinta, con la zona y nada más.
- **Sin terminar:** qué se sabe, qué falta y dónde seguir. Sale de los pasos que ya guardan la historia y las misiones secundarias.
- **Guardado:** en el servidor, por jugador, igual que la historia.

## En grupo

Decidido: lo que encuentra uno lo reciben todos los del grupo. Lo que sigue es cómo propongo hacerlo.

Cada cosa lleva el nombre de quien la encontró. El aviso grande lo ve solo esa persona; los demás reciben el chico. Al salir del grupo, cada uno se queda con todo lo que ya tenía. Quien entra tarde recibe lo que el grupo ya juntó.

## Mundos que ya existen

Un papel de la historia o un casete que esté en el inventario se copia al diario. Recién cuando quedó guardado se saca de la mochila. Los que están en un cofre se suman al agarrarlos. Si algo falla, el papel se queda donde está.

## Qué hay para mostrar

| Qué | Cuánto | De quién |
|---|---|---|
| Papeles de la historia | 23, con texto en tres idiomas | historia-juego |
| Notas de lugares | 58, con texto. Varios de esos lugares todavía no están construidos | arte-edificios los ubica |
| Casetes | 6 | historia-juego |
| Imágenes | 16 encargadas. Las cinco del boceto son de muestra | arte-objetos y arte-edificios |
| Pistas de los acertijos | Las que el grupo ya vio: `global.acerPistas(jugador)`, lista de `{ k, n }`. Está escrita en `acertijos.js`, sin probar en servidor. Si la función no existe, la sección Pistas sale sin ellas | misiones-secundarias |
| Notas con reverso | **1 de las 58 de lugares**: Birch Hollow | lore-historia, si se quieren más |

## Lo que falta resolver antes de programar

1. **historia-juego:** que al dar un papel o un casete avise al diario en vez de poner el objeto en la mochila.
2. **lore-historia:** decidir qué papeles tienen algo en el reverso.
3. **La clave 7102** está escrita en una nota. No comprobé que exista una puerta que la use.
4. **Tecla:** la J ya es del mapa. La K no aparece en las teclas que fija el pack; falta mirar las de fábrica de cada mod.

## Los acertijos y el gato

El texto de cada uno lo escribe misiones-secundarias. Esto es lo que el diario necesita de ellos.

| Qué | Estado | Qué muestra el diario |
|---|---|---|
| Casillero de Dunn, Larkin | Escrito. Pasó sin el juego; faltan el servidor y el juego | El aviso del sargento y el número de la placa |
| Gasolinera | Idea de una línea | Los precios tachados de la pizarra |
| Escuela de Cinder Gap | Idea de una línea | Los tres dibujos y el cuarto, que da el orden |
| Fichas de Vandermark | Idea de una línea | Las dos tarjetas con sus horas |
| Búsqueda del gato | Idea de una línea | Los tres pedazos del cartel, en el lugar que ocupan, y los huecos de los que faltan |

- La pista se ve igual en el diario que en su lugar. El diario no da la respuesta.
- La pista es del grupo; el premio sigue siendo de cada jugador.
- Los pedazos del cartel son dibujos nuevos: hay que encargarlos.
