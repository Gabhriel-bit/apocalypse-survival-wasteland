// Avisa ao cliente que a chuva está para começar, para o vento e o trovão distante chegarem antes dela (client_scripts/clima_vivo.js).
// Não muda o clima: só lê quanto falta. Com o tempo já fechado, ou longe da próxima chuva, não manda nada.
var CAV = { n: 0, dito: false }
const CAV_ANTES = 1600      // 80 s antes
// -> null ou { s: segundos até a chuva, t: vem com trovoada }
function cavAviso(chove, faltaChuva, trovoa, faltaTrovao) {
  if (chove || faltaChuva <= 0 || faltaChuva > CAV_ANTES) return null
  // o relógio do trovão corre sozinho: ligado antes da chuva, só se nota quando ela chega
  var t = trovoa ? faltaTrovao > faltaChuva : faltaTrovao < faltaChuva + 1200
  return { s: Math.round(faltaChuva / 20), t: t }
}

ServerEvents.tick(event => {
  if (++CAV.n % 100) return
  var d = event.server.getWorldData().overworldData(), a = cavAviso(!!d.isRaining(), Number(d.getRainTime()), !!d.isThundering(), Number(d.getThunderTime()))
  if (!a) { CAV.dito = false; return }
  if (CAV.dito) return
  CAV.dito = true
  event.server.players.forEach(p => { p.sendData('apoc_clima', { s: a.s, t: a.t ? 1 : 0 }) })
})
