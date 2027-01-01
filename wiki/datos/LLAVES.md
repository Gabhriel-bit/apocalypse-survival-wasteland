# Llaves para los textos

Generado por `wiki/extraer/extraer.mjs`; no editar. Se escribe `{llave}` y sale el valor en el formato del idioma. La unidad (minutos, bloques) se escribe en el texto.

| Llave | Hoy vale | Es | Qué es |
|---|---|---|---|
| `{pack.version}` | 26.12.8.0 | texto | Versión del pack |
| `{pack.minecraft}` | 1.20.1 | texto | Versión de Minecraft |
| `{pack.forge}` | 47.4.32 | texto | Versión de Forge |
| `{pack.mods}` | 132 | número | Cantidad de mods |
| `{pack.misiones}` | 483 | número | Misiones del libro |
| `{pack.capitulos}` | 15 | número | Capítulos del libro |
| `{dia.minutos}` | 20 | minutos | Minutos reales que dura un día del juego |
| `{horda.cada_dias}` | 7 | número | Días entre hordas |
| `{horda.primer_dia}` | 7 | número | Día de la primera horda |
| `{horda.segundo_dia}` | 14 | número | Día de la segunda horda |
| `{horda.hora}` | 00:00 | hora | Hora del juego en que empieza |
| `{horda.minutos}` | 5 | minutos | Minutos reales que dura |
| `{horda.oleadas}` | 6 | número | Oleadas por horda |
| `{horda.entre_oleadas}` | 50 | segundos | Segundos entre oleadas |
| `{horda.primera.por_oleada}` | 28 | número | Zombis por oleada en la primera horda, a solas |
| `{horda.primera.total}` | 168 | número | Zombis en toda la primera horda, a solas |
| `{horda.segunda.por_oleada}` | 36 | número | Zombis por oleada en la segunda horda |
| `{horda.tope.por_oleada}` | 300 | número | Zombis por oleada como máximo |
| `{horda.tope.dia}` | 371 | número | Día en que se llega a ese máximo |
| `{horda.maximo_vivos}` | 250 | número | Zombis de horda vivos a la vez, por jugador |
| `{horda.menos_por_companero}` | 25 % | porcentaje, ya con su signo | Cuánto encoge cada oleada por cada jugador cercano |
| `{horda.distancia}` | 75 | número | Bloques a los que aparece la horda |
| `{horda.cambio_1}` | 21 | número | Día en que cambia por 1.ª vez la mezcla de zombis de la horda |
| `{horda.cambio_2}` | 42 | número | Día en que cambia por 2.ª vez la mezcla de zombis de la horda |
| `{horda.cambio_3}` | 70 | número | Día en que cambia por 3.ª vez la mezcla de zombis de la horda |
| `{horda.cambio_4}` | 200 | número | Día en que cambia por 4.ª vez la mezcla de zombis de la horda |
| `{horda.cambio_5}` | 300 | número | Día en que cambia por 5.ª vez la mezcla de zombis de la horda |
| `{dificultad.paso_dias}` | 10 | número | Cada cuántos días nacen más fuertes |
| `{dificultad.techo_dia}` | 400 | número | Día en que dejan de crecer |
| `{dificultad.paso_vida}` | 10 % | porcentaje, ya con su signo | Vida extra por paso |
| `{dificultad.paso_dano}` | 5 % | porcentaje, ya con su signo | Daño extra por paso |
| `{dificultad.paso_armadura}` | 0,5 | número | Armadura extra por paso |
| `{dificultad.dia_30.vida}` | 30 % | porcentaje, ya con su signo | Vida extra el día 30 |
| `{dificultad.dia_30.dano}` | 15 % | porcentaje, ya con su signo | Daño extra el día 30 |
| `{dificultad.dia_30.armadura}` | 1,5 | número | Armadura extra el día 30 |
| `{dificultad.dia_60.vida}` | 60 % | porcentaje, ya con su signo | Vida extra el día 60 |
| `{dificultad.dia_60.dano}` | 30 % | porcentaje, ya con su signo | Daño extra el día 60 |
| `{dificultad.dia_60.armadura}` | 3 | número | Armadura extra el día 60 |
| `{dificultad.dia_100.vida}` | 100 % | porcentaje, ya con su signo | Vida extra el día 100 |
| `{dificultad.dia_100.dano}` | 50 % | porcentaje, ya con su signo | Daño extra el día 100 |
| `{dificultad.dia_100.armadura}` | 5 | número | Armadura extra el día 100 |
| `{dificultad.dia_150.vida}` | 150 % | porcentaje, ya con su signo | Vida extra el día 150 |
| `{dificultad.dia_150.dano}` | 75 % | porcentaje, ya con su signo | Daño extra el día 150 |
| `{dificultad.dia_150.armadura}` | 7,5 | número | Armadura extra el día 150 |
| `{dificultad.dia_400.vida}` | 250 % | porcentaje, ya con su signo | Vida extra el día 400 |
| `{dificultad.dia_400.dano}` | 125 % | porcentaje, ya con su signo | Daño extra el día 400 |
| `{dificultad.dia_400.armadura}` | 12 | número | Armadura extra el día 400 |
| `{elite.primer_dia}` | 1 % | porcentaje, ya con su signo | Chance de élite al empezar |
| `{elite.maxima}` | 30 % | porcentaje, ya con su signo | Chance de élite máxima |
| `{elite.maxima_dia}` | 300 | número | Día de la chance de élite máxima |
| `{zona.z0.hasta}` | 400 | número | Zona z0: hasta cuántos bloques del centro |
| `{zona.z0.vida}` | 20 % | porcentaje, ya con su signo | Zona z0: vida de menos |
| `{zona.z0.dano}` | 20 % | porcentaje, ya con su signo | Zona z0: daño de menos |
| `{zona.z1.hasta}` | 1.200 | número | Zona z1: hasta cuántos bloques del centro |
| `{zona.z1.desde}` | 400 | número | Zona z1: desde cuántos bloques |
| `{zona.z2.hasta}` | 2.500 | número | Zona z2: hasta cuántos bloques del centro |
| `{zona.z2.desde}` | 1.200 | número | Zona z2: desde cuántos bloques |
| `{zona.z2.vida}` | 15 % | porcentaje, ya con su signo | Zona z2: vida de más |
| `{zona.z2.dano}` | 10 % | porcentaje, ya con su signo | Zona z2: daño de más |
| `{zona.z2.elite}` | 5 % | porcentaje, ya con su signo | Zona z2: chance de élite que se suma |
| `{zona.z3.desde}` | 2.500 | número | Zona z3: desde cuántos bloques |
| `{zona.z3.vida}` | 35 % | porcentaje, ya con su signo | Zona z3: vida de más |
| `{zona.z3.dano}` | 20 % | porcentaje, ya con su signo | Zona z3: daño de más |
| `{zona.z3.elite}` | 10 % | porcentaje, ya con su signo | Zona z3: chance de élite que se suma |
| `{zona.z0.aparicion_negada}` | 50 % | porcentaje, ya con su signo | Zona z0: parte de los zombis que no llega a aparecer |
| `{noche.refuerzo_1}` | 30 | número | Día desde el que aparecen más zombis de noche (1) |
| `{noche.refuerzo_2}` | 60 | número | Día desde el que aparecen más zombis de noche (2) |
| `{noche.refuerzo_3}` | 120 | número | Día desde el que aparecen más zombis de noche (3) |
| `{noche.refuerzo_4}` | 200 | número | Día desde el que aparecen más zombis de noche (4) |
| `{mutantes.desde_dia}` | 20 | número | Día desde el que aparecen los mutantes grandes |
| `{bruto.desde_dia}` | 21 | número | Día desde el que aparece el Zombie Brute |
| `{barba.desde_dia}` | 20 | número | Día desde el que Dead Beard puede estar en una playa |
| `{mutados.horda_dia}` | 21 | número | Primera horda en que viene los mutados |
| `{infectado.horda_dia}` | 21 | número | Primera horda en que viene el jugador infectado |
| `{zap.horda_dia}` | 21 | número | Primera horda en que viene el Zap |
| `{minero.horda_dia}` | 21 | número | Primera horda en que viene el minero |
| `{nucleo.horda}` | 3 % | porcentaje, ya con su signo | Chance de Mutant Core de un zombi común en noche de horda |
| `{infeccion.etapas}` | 4 | número | Etapas de la infección |
| `{infeccion.etapa}` | 5 | minutos | Minutos por etapa |
| `{infeccion.total}` | 20 | minutos | Minutos desde el contagio hasta el final |
| `{infeccion.resistencia}` | 25 % | porcentaje, ya con su signo | Resistencia base del jugador al contagio |
| `{infeccion.chance.minecraft:zombie}` | 75 % | porcentaje, ya con su signo | Chance de contagio de minecraft:zombie |
| `{infeccion.chance.minecraft:zombie_villager}` | 75 % | porcentaje, ya con su signo | Chance de contagio de minecraft:zombie_villager |
| `{infeccion.chance.minecraft:husk}` | 80 % | porcentaje, ya con su signo | Chance de contagio de minecraft:husk |
| `{infeccion.chance.minecraft:drowned}` | 70 % | porcentaje, ya con su signo | Chance de contagio de minecraft:drowned |
| `{infeccion.chance.minecraft:zombie_horse}` | 70 % | porcentaje, ya con su signo | Chance de contagio de minecraft:zombie_horse |
| `{infeccion.chance.minecraft:zombified_piglin}` | 70 % | porcentaje, ya con su signo | Chance de contagio de minecraft:zombified_piglin |
| `{infeccion.chance.minecraft:zoglin}` | 50 % | porcentaje, ya con su signo | Chance de contagio de minecraft:zoglin |
| `{infeccion.chance.hordes:zombie_player}` | 75 % | porcentaje, ya con su signo | Chance de contagio de hordes:zombie_player |
| `{infeccion.chance.hordes:drowned_player}` | 70 % | porcentaje, ya con su signo | Chance de contagio de hordes:drowned_player |
| `{infeccion.menos_por_cura}` | 5 % | porcentaje, ya con su signo | Cuánto se acorta la próxima infección por cada cura con manzana dorada común |
| `{inmunidad.minecraft:enchanted_golden_apple}` | 2,5 | minutos | Minutos de inmunidad de minecraft:enchanted_golden_apple |
| `{inmunidad.kubejs:vacina_prototipo}` | 20 | minutos | Minutos de inmunidad de kubejs:vacina_prototipo |
| `{inmunidad.kubejs:cura_definitiva}` | 40 | minutos | Minutos de inmunidad de kubejs:cura_definitiva |
| `{ruido.disparo}` | 64 | número | Bloques a los que se oye un disparo |
| `{ruido.silenciado}` | 16 | número | Bloques a los que se oye un disparo con silenciador |
| `{ruido.romper}` | 18 | número | Bloques a los que se oye romper un bloque |
| `{ruido.puerta}` | 14 | número | Bloques a los que se oye una puerta |
| `{ruido.pasos}` | 8 | número | Bloques a los que se oyen los pasos |
| `{ruido.agachado}` | 75 % | porcentaje, ya con su signo | Cuánto menos ruido se hace agachado |
| `{ruido.motor}` | 24 | número | Bloques a los que se oye un motor |
| `{ruido.explosion}` | 48 | número | Bloques a los que se oye una explosión |
| `{vista.alcance}` | 16 | número | Bloques a los que ve un zombi |
| `{vista.agachado}` | 40 % | porcentaje, ya con su signo | Cuánto menos lejos te ven agachado |
| `{olor.vida}` | 50 % | porcentaje, ya con su signo | Vida por debajo de la que te huelen |
| `{olor.alcance}` | 14 | número | Bloques a los que huelen la sangre |
| `{temperatura.inmune_inicio}` | 90 | segundos | Segundos sin frío ni calor al empezar |
| `{cantimplora.usos}` | 10 | número | Capacidad de la cantimplora |
| `{cantimplora.grande}` | 20 | número | Capacidad de la cantimplora grande |
| `{lazaro.desde}` | 3.500 | número | Laboratory Zero: distancia mínima al inicio |
| `{lazaro.hasta}` | 4.000 | número | Laboratory Zero: distancia máxima al inicio |
| `{paciente.vida}` | 12.000 | número | Vida de Patient Zero |
| `{paciente.dano}` | 22 | número | Daño de Patient Zero |
| `{paciente.tope_golpe}` | 60 | número | Daño máximo que recibe por golpe |
| `{paciente.tope_segundo}` | 150 | número | Daño máximo que recibe por segundo |
| `{dron.tope_segundo}` | 15 | número | Daño máximo por segundo que recibe el dron |
| `{dron.arranque}` | 11 | segundos | Segundos que tarda en arrancar el dron |
| `{armas.total}` | 102 | número | Armas de fuego del pack |
| `{armas.nivel_1}` | 19 | número | Armas de nivel 1 |
| `{armas.nivel_2}` | 40 | número | Armas de nivel 2 |
| `{armas.nivel_3}` | 32 | número | Armas de nivel 3 |
| `{armas.nivel_4}` | 11 | número | Armas de nivel 4 |
| `{airdrop.espera}` | 40 | minutos | Minutos entre airdrops pedidos por radio |
| `{airdrop.espera_pedido}` | 60 | minutos | Minutos entre pedidos del catálogo de la torre de radio |
| `{inicio.premio.minecraft:bread}` | 6 | número | Cuántos da la primera misión del libro: minecraft:bread |
| `{inicio.premio.minecraft:torch}` | 16 | número | Cuántos da la primera misión del libro: minecraft:torch |
| `{inicio.premio.patchouli:guide_book}` | 1 | número | Cuántos da la primera misión del libro: patchouli:guide_book |
| `{inicio.pide.minecraft:iron_ingot}` | 12 | número | Cuántos pide el capítulo 0: minecraft:iron_ingot |
| `{inicio.pide.legendarysurvivaloverhaul:purified_water_bottle}` | 4 | número | Cuántos pide el capítulo 0: legendarysurvivaloverhaul:purified_water_bottle |
| `{inicio.pide.minecraft:bread}` | 8 | número | Cuántos pide el capítulo 0: minecraft:bread |
| `{inicio.pide.legendarysurvivaloverhaul:bandage}` | 4 | número | Cuántos pide el capítulo 0: legendarysurvivaloverhaul:bandage |
| `{inicio.pide.legendarysurvivaloverhaul:plaster}` | 2 | número | Cuántos pide el capítulo 0: legendarysurvivaloverhaul:plaster |
| `{inicio.pide.minecraft:iron_bars}` | 16 | número | Cuántos pide el capítulo 0: minecraft:iron_bars |
| `{agua.cruda.agua}` | 3 | número | Agua que da una botella sin tratar |
| `{agua.cruda.chance}` | 75 % | porcentaje, ya con su signo | Chance de que el agua sin tratar dé más sed |
| `{agua.pura.agua}` | 6 | número | Agua que da una botella purificada |
| `{temperatura.inmune_muerte}` | 90 | segundos | Segundos sin frío ni calor después de morir |
| `{estacion.dias}` | 21 | número | Días que dura cada estación |
| `{ruido.cofre}` | 12 | número | Bloques a los que se oye abrir un cofre |
| `{ruido.voz}` | 16 | número | Bloques a los que se oye la voz |
| `{ruido.comer}` | 8 | número | Bloques a los que se oye comer |
| `{ruido.corriendo}` | 75 % | porcentaje, ya con su signo | Cuánto más ruido hacen los pasos al correr |
| `{vista.linterna}` | 24 | número | Bloques a los que se ve la luz de una linterna |
| `{barricada.capas}` | 3 | número | Capas de una barricada entera |
| `{ultimine.bloques}` | 64 | número | Bloques que se rompen de una vez, como máximo |
| `{pocion.balas}` | 12 | número | Tiros que dura una poción puesta en un arma |
| `{caja.hierro}` | 3 | número | Pilas de munición que guarda la Ammo Box de hierro |
| `{caja.oro}` | 6 | número | Pilas de munición que guarda la Ammo Box de oro |
| `{caja.diamante}` | 9 | número | Pilas de munición que guarda la Ammo Box de diamante |
| `{torre.armas}` | 4 | número | Armas que lleva la Monitoring Tower |
| `{torre.radio}` | 16 | número | Alcance de la torre, en bloques |
| `{torre.radio_max}` | 40 | número | Alcance de la torre con la mejor mejora |
| `{torre.arriba}` | 60 | número | Grados que la torre se inclina hacia arriba |
| `{torre.cerca}` | 5 | número | Distancia hacia el costado, en bloques, a la que la torre apunta derecho hacia arriba |
| `{proyecto.edificio}` | 30 % | porcentaje, ya con su signo | Chance de Blueprint al limpiar un edificio |
| `{proyecto.minijefe}` | 35 % | porcentaje, ya con su signo | Chance de Blueprint de un minijefe |
| `{elite.nivel_2}` | 30 | número | Día en que empiezan los élites de nivel 2 |
| `{mundo.nivel_2}` | 30 | número | Día en que el mundo sube solo al nivel 2 |
| `{elite.nivel_3}` | 60 | número | Día en que empiezan los élites de nivel 3 |
| `{mundo.nivel_3}` | 90 | número | Día en que el mundo sube solo al nivel 3 |
| `{elite.nivel_4}` | 90 | número | Día en que empiezan los élites de nivel 4 |
| `{mundo.nivel_4}` | 180 | número | Día en que el mundo sube solo al nivel 4 |
| `{elite.nivel_5}` | 120 | número | Día en que empiezan los élites de nivel 5 |
| `{mundo.nivel_5}` | 300 | número | Día en que el mundo sube solo al nivel 5 |
| `{botin.nivel_3_dia}` | 180 | número | Día desde el que hay armas y munición de nivel 3 en cofres |
| `{amanecer.noches}` | 3 | número | Noches del Last Dawn |
| `{amanecer.radio}` | 128 | número | Bloques de la base de los que no hay que salir |
| `{amanecer.oleadas}` | 10 | número | Oleadas por noche |
| `{amanecer.por_oleada}` | 30 | número | Zombis por oleada |
| `{paciente.pustulas}` | 4 | número | Pústulas de Patient Zero |
| `{ngplus.vida}` | 40 % | porcentaje, ya con su signo | Vida extra en NG+ |
| `{ngplus.dano}` | 20 % | porcentaje, ya con su signo | Daño extra en NG+ |
| `{ngplus.elite}` | 40 % | porcentaje, ya con su signo | Chance de élite en NG+ |
| `{radio.puntos_maximos}` | 100 | número | Puntos que puede costar un pedido de la torre de radio |
| `{radio.puntos_minimos}` | 10 | número | Puntos que tiene que costar por lo menos un pedido de la torre de radio |
| `{radio.pedido.10}` | 10 | número | Zombis que trae un pedido de 10 puntos |
| `{radio.pedido.50}` | 150 | número | Zombis que trae un pedido de 50 puntos |
| `{radio.pedido.100}` | 275 | número | Zombis que trae un pedido de 100 puntos |
| `{corazon.pieza.tope}` | 5 | número | Corazones que se pueden sumar con Heart Piece |
| `{corazon.eterno.da}` | 5 | número | Corazones que da un Eternal Heart |
| `{corazon.eterno.chance}` | 10 % | porcentaje, ya con su signo | Chance de Eternal Heart en el cofre de una cabaña abandonada |
| `{corazon.contenedor.tope}` | 10 | número | Corazones que se pueden sumar con Heart Container |
| `{radio.torres}` | 3 | número | Torres de radio que pide la triangulación |
| `{estacion.hordas}` | 3 | número | Hordas que caben en una estación |
| `{anio.dias}` | 84 | número | Días que dura un año |
| `{lluvia.apaga}` | 25 % | porcentaje, ya con su signo | Cuánto apaga la lluvia el ruido que oyen los zombis |
| `{lluvia.tormenta}` | 45 % | porcentaje, ya con su signo | Lo mismo con tormenta |
| `{fogata.segundos}` | 30 | segundos | Segundos que tarda una fogata en hervir una botella |
| `{cinta.arregla}` | 30 % | porcentaje, ya con su signo | Desgaste que quita la cinta adhesiva |
| `{cinta.veces}` | 3 | número | Veces que se puede encintar la misma herramienta |
| `{desarme.suave}` | 8 | número | Bloques a los que se oye desmontar con herramienta silenciosa |
| `{desarme.medio}` | 12 | número | Bloques a los que se oye desmontar con palanca, martillo o hacha |
| `{desarme.golpe}` | 18 | número | Bloques a los que se oye romper un mueble a golpes |
| `{cinturon.trabajo}` | 2 | número | Lugares que suma el cinturón de trabajo |
| `{cinturon.militar}` | 4 | número | Lugares que suma el cinturón militar |
| `{dron_vigia.minutos}` | 4 | minutos | Minutos de vuelo del dron de reconocimiento |
| `{dron_vigia.alcance}` | 96 | número | Bloques a los que llega el dron de reconocimiento |
| `{armas.retiradas}` | 26 | número | Armas que ya no se fabrican |
| `{agarre.desde_dia}` | 2 | número | Día desde el que un zombi común puede agarrar |
| `{agarre.segundos}` | 3 | número | Segundos para soltarse de un agarre |
| `{zombi.armado_dia}` | 2 | número | Día desde el que los zombis pueden llevar un arma en la mano |
| `{infestado.comun}` | 2 | número | Zombis que despierta un cofre común de un edificio infestado |
| `{infestado.fuerte}` | 4 | número | Lo mismo con el cofre de una comisaría, un lugar militar, un laboratorio, una caja fuerte o un escondite |
| `{parada.minutos}` | 3 | número | Minutos sin zombis cerca y sin daño por clima al despertar en Larkin |
| `{parada.bloques}` | 40 | número | Bloques sin zombis alrededor de la parada en esos minutos |
| `{pack.ram}` | 8 | número | GB de memoria recomendados |
| `{clases.total}` | 9 | número | Clases que se pueden elegir |
| `{clases.extras}` | 15 | número | Extras de la pantalla de clases |
| `{clases.puntos}` | 3 | número | Puntos para extras al elegir la clase |
| `{clases.compras}` | 16 | número | Puntos que se pueden comprar |
| `{clases.espera}` | 3 | número | Días del juego entre dos cambios de clase |
| `{carne.recetas}` | 13 | número | Recetas del pack para aprovechar la carne podrida |

## Teclas

Solo las que el pack cambia. `{tecla:key...}`

| Llave | Tecla | Acción |
|---|---|---|
| `{tecla:iris.keybind.reload}` | F6 | Recargar Shaders |
| `{tecla:iris.keybind.shaderPackSelection}` | F7 | Pantalla de Selección de Shaders |
| `{tecla:key.immersive_aircraft.dismount}` | X | Desmonta |
| `{tecla:key.immersive_aircraft.boost}` | Caps Lock | Impulso de cohete |
| `{tecla:gui.xaero_new_waypoint}` | J | Crear Waypoint |
| `{tecla:gui.xaero_enlarge_map}` | Ctrl + Z | Aumentar minimapa |
| `{tecla:key.corpse.death_history}` | Alt + U | Abrir historial de muertes de jugadores |
| `{tecla:key.curios.open.desc}` | Alt + G | Abrir/cerrar inventario de Curios |
| `{tecla:key.legendarysurvivaloverhaul.body_health}` | Alt + H | Show Body Health |
| `{tecla:key.sophisticatedbackpacks.inventory_interaction}` | Alt + C | Ejecutar mejoras de interacción de inventario |
| `{tecla:key.createbigcannons.pitch_mode}` | Alt + V | Cambiar el modo de transporte |
| `{tecla:tfmg.keyinfo.transmission_shift_up}` | Up | Subir la marcha |
| `{tecla:tfmg.keyinfo.transmission_shift_down}` | Down | Bajar la marcha |
| `{tecla:tfmg.keyinfo.custom_button}` | Right | Botón libre del controlador de motor |
| `{tecla:key.mekanism.head_mode}` | Ctrl + V | Interruptor de Modo de Cabeza |
| `{tecla:key.mekanism.chest_mode}` | Ctrl + G | Interruptor de Modo Cofre |
| `{tecla:key.mekanism.legs_mode}` | Ctrl + J | Interruptor de Modo Piernas |
| `{tecla:key.mekanism.feet_mode}` | Ctrl + B | Interruptor de Modo Botas |
| `{tecla:key.mekanism.key_hud}` | Ctrl + H | Mostrar HUD |
| `{tecla:key.car_start}` | Alt + R | Arrancar el motor |
| `{tecla:key.car_horn}` | Alt + B | Bocina |
| `{tecla:key.car_gui}` | Alt + I | Abrir interfaz |

## Criaturas

`{mob:id}`

| Id | Inglés | Español | Portugués |
|---|---|---|---|
| `hordes:drowned_player` | Drowned Infected Player | Jugador infectado ahogado | Jogador Infectado Afogado |
| `hordes:zombie_player` | Infected Player | Jugador infectado | Jogador Infectado |
| `minecraft:drowned` | Drowned | Ahogado | Afogado |
| `minecraft:husk` | Husk | Disecado | Cascoso |
| `minecraft:zoglin` | Zoglin | Zoglin | Zoglin |
| `minecraft:zombie` | Zombie | Zombi | Zumbi |
| `minecraft:zombie_horse` | Zombie Horse | Caballo zombi | Cavalo-Zumbi |
| `minecraft:zombie_villager` | Zombie Villager | Aldeano zombi | Aldeão Zumbi |
| `minecraft:zombified_piglin` | Zombified Piglin | Piglin zombificado | Piglin-Zumbificado |
| `mutantmonsters:mutant_zombie` | Mutant Zombie | Zombi Mutante | Zumbi Mutante |
| `mutantszombies:blister_zombie` | Blister Zombie | Ampollado | Bolhoso |
| `mutantszombies:crawler` | Crawler | Reptador | Rastejante |
| `mutantszombies:mutant_brute` | Mutant Brute | Bruto Mutante | Brutamontes Mutante |
| `mutantszombies:mutant_zombie` | Mutant Zombie | Zombi Mutante | Zumbi Mutante |
| `mutantszombies:rotten_mutant` | Rotten Mutant | Mutante Podrido | Mutante Podre |
| `mutantszombies:spitter` | Spitter | Escupidor | Cuspidor |
| `mutantszombies:split_head_zombie` | Split Head Zombie | Cabeza Partida | Cabeça Partida |
| `mutantszombies:zombie_brute` | Zombie Brute | Bruto | Brutamontes |
| `rottencreatures:burned` | Burned | Quemado | Queimado |
| `rottencreatures:dead_beard` | Dead Beard | Barbamuerta | BarbaMorta |
| `rottencreatures:frostbitten` | Frostbitten | Congelado | Congelado |
| `rottencreatures:immortal` | Immortal | Inmortal | Imortal |
| `rottencreatures:mummy` | Mummy | Momia | Múmia |
| `rottencreatures:swampy` | Swampy | Pantanoso | Pantanoso |
| `rottencreatures:undead_miner` | Undead Miner | Minero no muerto | Minerador Morto-vivo |
| `rottencreatures:zap` | Zap | Electrocutado | Eletrocutado |
| `rottencreatures:zombie_lackey` | Zombie Lackey | Lacayo zombi | Lacaio Zumbi |

## Objetos

`{item:id}` con cualquier id del juego. Los nombres están en `nombres.json`; si falta uno, se agrega solo al volver a generar.
