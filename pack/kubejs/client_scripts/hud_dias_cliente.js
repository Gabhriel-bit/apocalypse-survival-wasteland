// Apocalypse Survival - correção do fundo do painel de dias no cliente (o desenho é do server_scripts/hud_dias.js).
// O servidor calcula a largura do fundo com a fonte vanilla (a do pack Interface, ligado por padrão). Se o jogador usa
// outra fonte (desligou o pack, outro pack de fonte), o texto ficaria mais estreito ou mais largo que o fundo. O
// servidor manda as linhas pelo canal apoc_hud; aqui elas são medidas com a fonte em uso (Client.font.width, que já
// conta cores e negrito) e, se a maior linha não bater com a do servidor, só a largura dos dois retângulos de fundo é
// trocada aqui no cliente (Painter local). Confere de novo a cada 20 ticks (troca de resource pack no meio do jogo).
// Se algo falhar, fica o desenho do servidor, que já é o certo com a fonte padrão do pack.
// Dentro das funções é var, não const/let (Rhino: "redeclaration of var" em função chamada várias vezes).

const HUDC = { dados: null, aplicada: -1, tick: 0, painter: null, avisou: false }

function hudcPainter() {
  if (HUDC.painter == null) HUDC.painter = Java.loadClass('dev.latvian.mods.kubejs.client.painter.Painter').INSTANCE
  return HUDC.painter
}

function hudcConfere(forcar) {
  var d = HUDC.dados
  if (d == null || Client.font == null || global.CINTURON) return      // com o cinto não há fundo para corrigir
  try {
    var maior = 0
    for (var i = 0; i < d.linhas.length; i++) maior = Math.max(maior, Number(Client.font.width(d.linhas[i])))
    if (maior <= 0 || (!forcar && maior == HUDC.aplicada)) return
    HUDC.aplicada = maior
    if (forcar && maior == d.largura) return // a fonte é a do pack: o servidor acabou de desenhar o fundo certo
    var w = (maior - 1) * d.escala + 2 * d.margem
    hudcPainter().paint(NBT.toTagCompound({ apoc_hud_fundo: { w: w }, apoc_hud_titulo: { w: w } }))
  } catch (e) {
    if (!HUDC.avisou) { HUDC.avisou = true; console.error('HUD de dias: falha ao ajustar o fundo para a fonte do cliente: ' + e) }
  }
}

NetworkEvents.dataReceived('apoc_hud', event => {
  try {
    var t = event.data
    var lista = t.getList('linhas', 8) // 8 = StringTag
    var linhas = []
    for (var i = 0; i < lista.size(); i++) linhas.push(String(lista.getString(i)))
    HUDC.dados = { linhas: linhas, largura: Number(t.getInt('largura')), escala: Number(t.getDouble('escala')), margem: Number(t.getDouble('margem')) }
  } catch (e) {
    HUDC.dados = null
    if (!HUDC.avisou) { HUDC.avisou = true; console.error('HUD de dias: dados do servidor inválidos: ' + e) }
    return
  }
  hudcConfere(true) // o servidor acabou de redesenhar o fundo com a largura dele
})

ClientEvents.tick(event => {
  HUDC.tick++
  if (HUDC.tick % 20 == 0) hudcConfere(false)
})
