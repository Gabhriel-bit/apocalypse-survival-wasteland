// Cinto: o painel de dias sai da tela e a ameaça vai para o rádio. Só cliente.
// O servidor manda os dados e, com o cinto, não desenha (hud_dias.js); aqui sai o que um servidor de versão anterior ainda desenhe. Sem global.CINTURON volta tudo.
const CINC_NOMES = ['apoc_dia', 'apoc_hud', 'apoc_hud_fundo', 'apoc_hud_titulo']
const CINC = { t: 0, avisou: false }

function cincLimpa() {
  if (!global.CINTURON) return
  try {
    var P = Java.loadClass('dev.latvian.mods.kubejs.client.painter.Painter').INSTANCE, r = {}, n = 0
    CINC_NOMES.forEach(k => { if (P.getObject(k) != null) { r[k] = { remove: true }; n++ } })     // pedir para tirar o que não existe vira "Unknown Painter type" no log
    if (n > 0) P.paint(NBT.toTagCompound(r))
  } catch (e) { if (!CINC.avisou) { CINC.avisou = true; console.error('[Apocalypse] cinturao: painel de dias: ' + e) } }
}

NetworkEvents.dataReceived('apoc_hud', event => {
  try {
    var l = event.data.getList('linhas', 8), a = []
    for (var i = 0; i < l.size(); i++) a.push(String(l.getString(i)))
    global.CINTURON_AMEACA = global.cintoAmeaca(a)
  } catch (e) { global.CINTURON_AMEACA = 1 }
  cincLimpa()
})

// dias até a próxima horda deste jogador, para o aviso da tela e o rádio (server_scripts/horda_aviso.js)
NetworkEvents.dataReceived('apoc_horda', event => { global.HORDA_DIAS = Number(event.data.getInt('d')) })

ClientEvents.tick(event => { if (++CINC.t % 10 == 0) cincLimpa() })
