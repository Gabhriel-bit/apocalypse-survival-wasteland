// priority: 45
// Qué nota la gente en el jugador: condiciones para `si` y `vale` de lo que dice. Las que salen de su memoria y de lo que está haciendo van en personas_cuerpo.js.
function pvMano(p) { return String(p.getMainHandItem().getId()) }
// tiene un arma de fuego en la mano
PS.sabe.arma = (server, p) => pvMano(p) == 'tacz:modern_kinetic_gun'
// tiene en la mano algo cuyo nombre contiene ese texto
PS.sabe.mano = (server, p, id, v) => pvMano(p).indexOf(v) >= 0
// la fiebre de The Hordes. La fase la cuenta infeccao.js
PS.sabe.infectado = (server, p) => typeof infsFase == 'function' && infsFase(p) > 0
// hace tantos días que no se hablan. La primera vez no cuenta
PS.sabe.ausente = (server, p, id, v) => { var yo = (PS.dato(server, id).p || {})[String(p.uuid)]; return !!yo && yo.u !== undefined && Number(server.overworld().getDayTime()) - yo.u >= v * 24000 }
// llegó con alguien más
PS.sabe.acompanado = (server, p) => { var n = 0; server.players.forEach(o => { if (!o.isSpectator() && o.level == p.level && Number(o.distanceToEntitySqr(p)) < 100) n++ }); return n > 1 }
PS.sabe.truena = server => !!server.overworld().isThundering()
PS.sabe.semana = (server, p, id, v) => PS.dia(server) % 7 == v
