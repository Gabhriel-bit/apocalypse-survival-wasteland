// Apocalypse Survival - Field Tablet: os dados. Descrito em docs/PROGRESSAO.md, "Field Tablet".
//
// O FTB Quests continua sendo o motor: nada é gravado aqui além de "já ganhei o tablet" e "já vi o resumo". Tudo o que a
// tela mostra sai do livro da equipe, na hora, em tabDados(player). Por isso não existe progresso próprio para perder.
//
// O objetivo é UM: a quest que o jogador fixou no livro ou, sem isso, a primeira que dá para fazer no caminho até a quest
// que fecha o capítulo atual (a que dá a etapa capN_ok). Usa eqp* (equipe_progresso.js).

const TAB_MOTIVO = { erros: {} }
const TAB_NOVATO_MS = 3 * 24 * 3600 * 1000      // quem entrou no grupo há menos que isso vê o resumo primeiro
const TAB_RUMOS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']

function tabErro(onde, e) {
  if (TAB_MOTIVO.erros[onde]) return
  TAB_MOTIVO.erros[onde] = true
  console.error('[Apocalypse] tablet: ' + onde + ': ' + e)
}

// título do livro para LER o número do capítulo: se for uma chave ({apocalypse.quest...}), o texto dela em inglês
const TAB_LANG = { en: null }
function tabCru(s) {
  var m = String(s).match(/^\{([\w.]+)\}$/)
  if (!m) return String(s)
  if (TAB_LANG.en == null) TAB_LANG.en = JSON.parse(String(JsonIO.readString('kubejs/assets/apocalypse/lang/en_us.json')))
  return String(TAB_LANG.en[m[1]] || s)
}

// capítulos numerados do livro, em ordem: { n, nome, sub, qs, fim, cap }; qs são as obrigatórias. nome pode ir como chave: quem traduz é o cliente
function tabCapitulos() {
  var l = [], fins = {}
  eqpPremios().forEach(p => { if (/^cap\d+_ok$/.test(p[1])) fins[String(p[0].getCodeString())] = true })
  $EqpQuests.INSTANCE.forAllChapters(c => {
    var cru = String(c.getRawTitle()), m = tabCru(cru).match(/^(\d+) · (.+)$/)
    if (!m) return
    var qs = [], fim = null
    c.getQuests().forEach(q => { if (!q.isOptional()) qs.push(q); if (fins[String(q.getCodeString())]) fim = q })
    var sub = c.getRawSubtitle()
    l.push({ n: Number(m[1]), nome: cru.charAt(0) == '{' ? cru : m[2], sub: sub.size() > 0 ? String(sub.get(0)) : '', qs: qs, fim: fim, cap: c })
  })
  if (l.length == 0) tabErro('capitulos', 'no numbered chapter title in the quest book')
  return l.sort((a, b) => a.n - b.n)
}

// primeira quest que dá para fazer agora no caminho até `q`
function tabCaminho(d, q, visto) {
  var id = String(q.getCodeString())
  if (visto[id] || d.isCompleted(q)) return null
  visto[id] = true
  if (d.canStartTasks(q)) return q
  // o Rhino não alcança os métodos de um Stream de Java: as dependências saem do que a quest grava no arquivo
  var t = NBT.compoundTag(), achou = null
  q.writeData(t)
  var ds = t.getList('dependencies', 8)
  for (var i = 0; i < ds.size() && achou == null; i++) { var o = EQP.quests[String(ds.getString(i))]; if (o) achou = tabCaminho(d, o, visto) }
  return achou
}

// nome de reserva: no servidor a tarefa não tem título (getTitle é só do cliente, que troca pelo dele, no idioma do jogador)
function tabNome(t) {
  var n = String(t.getRawTitle())
  if (n == '' && String(t.getType().getTypeId()) == 'ftbquests:item') n = String(t.getItemStack().getHoverName().getString())
  return n
}

function tabQuest(d, q, cap) {
  var ts = []
  q.getTasks().forEach(t => {
    var max = Number(t.getMaxProgress())
    ts.push({ id: String(t.getCodeString()), t: tabNome(t), tem: Math.min(max, Number(d.getProgress(t))), max: max, marca: String(t.getType().getTypeId()) == 'ftbquests:checkmark' ? 1 : 0 })      // marca: a que o próprio jogador assinala
  })
  var desc = q.getRawDescription()
  return { id: String(q.getCodeString()), t: String(q.getRawTitle()), desc: desc.size() > 0 ? String(desc.get(0)).replace(/[&§][0-9a-fk-or]/g, '') : '', cap: cap, tarefas: ts.slice(0, 4), mais: Math.max(0, ts.length - 4) }
}

function tabObjetivo(player, d, caps) {
  var escolhida = null
  caps.forEach(c => { c.qs.forEach(q => { if (escolhida == null && d.isQuestPinned(player, q.id) && !d.isCompleted(q)) escolhida = tabQuest(d, q, c.n) }) })
  if (escolhida != null) { escolhida.fixa = 1; return escolhida }
  for (var i = 0; i < caps.length; i++) {
    if (caps[i].fim == null || d.isCompleted(caps[i].fim)) continue
    var q = tabCaminho(d, caps[i].fim, {})
    if (q != null) return tabQuest(d, q, caps[i].n)
  }
  return null
}

function tabTemRadio(player) {
  var inv = player.getInventory()
  for (var i = 0; i < inv.getContainerSize(); i++) if (inv.getItem(i).hasTag('kubejs:radios')) return true
  return false
}

// 0.785...: um oitavo de volta (Math.PI não existe no Rhino)
function tabRumo(dx, dz) { return TAB_RUMOS[((Math.round(Math.atan2(-dx, dz) / 0.7853981633974483) % 8) + 8) % 8] }

function tabGrupo(player) {
  var time = eqpTime(player), l = []
  if (time == null) return l
  var eu = String(player.getUuid()), tenho = tabTemRadio(player), mgr = $EqpTeams.api().getManager()
  time.getMembers().forEach(id => {
    if (String(id) == eu) return
    var p = player.server.getPlayer(id), r = { nome: '?', on: p != null ? 1 : 0, sinal: 0 }
    if (p != null) {
      r.nome = String(p.username)
      if (!tenho) r.motivo = 'me'
      else if (!tabTemRadio(p)) r.motivo = 'radio'
      else if (String(p.level.dimension) != String(player.level.dimension)) r.motivo = 'far'
      else {
        var dx = p.getX() - player.getX(), dz = p.getZ() - player.getZ()
        r.sinal = 1; r.dist = Math.round(Math.sqrt(dx * dx + dz * dz) / 10) * 10; r.rumo = tabRumo(dx, dz)
      }
    } else {
      var pt = mgr.getPlayerTeamForPlayerID(id).orElse(null)
      if (pt != null) r.nome = String(pt.getName().getString())
    }
    l.push(r)
  })
  return l.sort((a, b) => b.on - a.on)
}

function tabDados(player) {
  var d = $EqpQuests.INSTANCE['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](player), caps = tabCapitulos(), pd = player.persistentData
  var dt = Number(player.server.overworld().getDayTime()), dia = Math.floor(dt / 24000)
  var r = { dia: dia, horda: dia > 0 && dia % 7 == 0 ? 0 : 7 - dia % 7, atos: [], premios: 0, ultimas: [] }
  var uuid = player.getUuid(), datas = []
  caps.forEach(c => {
    var feitas = 0, total = 0
    // os mesmos números e o mesmo "feito" que o livro mostra: conta também as opcionais
    c.cap.getQuests().forEach(q => { total++; if (d.isCompleted(q)) feitas++ })
    r.atos.push({ n: c.n, nome: c.nome, sub: c.sub, feitas: feitas, total: total, ok: (c.fim != null ? d.isCompleted(c.fim) : c.qs.every(q => d.isCompleted(q))) ? 1 : 0, tudo: d.isCompleted(c.cap) ? 1 : 0 })
  })
  $EqpQuests.INSTANCE.forAllQuests(q => {
    if (!d.isCompleted(q)) return
    q.getRewards().forEach(rw => { if (!d.isRewardClaimed(uuid, rw)) r.premios++ })
    var quando = d.getCompletedTime(q.id).orElse(null)
    if (quando != null) datas.push([Number(quando.getTime()), String(q.getRawTitle())])
  })
  datas.sort((a, b) => b[0] - a[0])
  r.ultimas = datas.slice(0, 3).map(x => x[1])
  r.obj = tabObjetivo(player, d, caps)
  r.grupo = tabGrupo(player)
  var time = eqpTime(player)
  r.nomeGrupo = time != null && time.isPartyTeam() ? String(time.getName().getString()) : ''
  var desde = Number(pd.getDouble('apoc_equipe_desde'))
  r.novo = r.nomeGrupo != '' && desde > 0 && Date.now() - desde < TAB_NOVATO_MS && Number(pd.getDouble('apoc_resumo')) != desde && r.atos.some(a => a.ok) ? 1 : 0
  return r
}

function tabManda(player, abre) {
  var t = NBT.compoundTag()
  t.putString('j', JSON.stringify(tabDados(player)))
  t.putInt('abre', abre ? 1 : 0)
  player.sendData(global.TABLET.CANAL, t)
}

ItemEvents.rightClicked('kubejs:field_tablet', event => {
  try { tabManda(event.player, true) } catch (e) { tabErro('abrir', e) }
})

NetworkEvents.dataReceived(global.TABLET.ACAO, event => {
  var p = event.player
  try {
    // só responde a quem tem o tablet: a posição do grupo não pode sair por pacote forjado
    if (!tabTemRadio(p)) return
    if (String(event.data.getString('acao')) == 'resumo') p.persistentData.putDouble('apoc_resumo', Number(p.persistentData.getDouble('apoc_equipe_desde')))
    tabManda(p, false)
  } catch (e) { tabErro('pedido', e) }
})

PlayerEvents.loggedIn(event => {
  var pd = event.player.persistentData
  if (Number(pd.getInt('apoc_tablet'))) return
  pd.putInt('apoc_tablet', 1)
  event.player.give('kubejs:field_tablet')
})

ServerEvents.tags('item', event => { event.add('kubejs:radios', 'kubejs:field_tablet') })

ServerEvents.recipes(event => {
  event.shaped('kubejs:field_tablet', ['PCP', 'RGR', 'PPP'], { P: '#forge:plates/iron', C: '#forge:wires/copper', R: 'minecraft:redstone', G: 'minecraft:glass_pane' }).id('apocalypse:tablet/field_tablet')
})
