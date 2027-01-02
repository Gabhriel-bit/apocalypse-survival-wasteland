// Apocalypse Survival - idiomas: um só arquivo de espanhol para todos os países.
// O Minecraft carrega en_us e o idioma escolhido, nada mais: com "Español (Argentina)" um texto que só existe em es_es
// aparece em inglês. Não há espanhol do Paraguai na lista. Este script completa o idioma escolhido, na memória, com o que
// falta nele e existe em outro espanhol (do pack e dos mods). Nada é copiado para o pack. O mesmo vale para pt_pt -> pt_br.
// Só trabalha para o idioma em uso; trocar de idioma recarrega os recursos e roda de novo.
// O FTB Quests guarda título e descrição já traduzidos: sem limpar isso, o livro continua no idioma antigo até reconectar.
const IDI = {
  erro: false,
  emUso: null,        // idioma em que o livro de quests foi lido
  livroVelho: false,  // a janela do livro pode ter rótulos do idioma anterior
  // de onde completar, na ordem de preferência
  FAMILIA: {
    es_es: ['es_mx', 'es_ar', 'es_cl', 'es_uy', 'es_ec', 'es_ve'],
    es_mx: ['es_es', 'es_ar', 'es_cl', 'es_uy', 'es_ec', 'es_ve'],
    es_ar: ['es_uy', 'es_mx', 'es_es', 'es_cl', 'es_ec', 'es_ve'],
    es_uy: ['es_ar', 'es_mx', 'es_es', 'es_cl', 'es_ec', 'es_ve'],
    es_cl: ['es_mx', 'es_ar', 'es_es', 'es_uy', 'es_ec', 'es_ve'],
    es_ec: ['es_mx', 'es_es', 'es_ar', 'es_cl', 'es_uy', 'es_ve'],
    es_ve: ['es_mx', 'es_es', 'es_ar', 'es_cl', 'es_uy', 'es_ec'],
    pt_pt: ['pt_br']
  },
  // espaços do próprio pack: o repositório de pacotes não os mostra. testes/py/test_idiomas.py reprova se faltar algum
  PACK: ['apocalypse', 'kubejs', 'apocalypse_botin', 'apocalypse_breaking', 'apocalypse_cine', 'apocalypse_death', 'apocalypse_defense', 'apocalypse_guia', 'apocalypse_historia', 'apocalypse_patio_de_trens',
    'apocalypse_farol', 'apocalypse_jei', 'apocalypse_livro', 'apocalypse_lugares', 'apocalypse_mapa', 'apocalypse_mochila', 'apocalypse_moveis', 'apocalypse_nombres', 'apocalypse_objetos_de_rua', 'apocalypse_recon', 'apocalypse_ruina', 'apocalypse_salvage', 'apocalypse_side',
    'apocalypse_salao', 'apocalypse_signs', 'apocalypse_sons', 'apocalypse_story', 'apocalypse_sujeira', 'apocalypse_tablet', 'apocalypse_tiros', 'apocalypse_tools', 'apocalypse_trem_de_carga', 'apocalypse_turrets', 'apocalypse_vehiculos',
    // mods cujos nomes o pack completa
    'ae2', 'apotheosis', 'appmek', 'attributeslib', 'car', 'champions', 'chaseisframework', 'chloride', 'civilian_aviation', 'create', 'createbigcannons', 'createtaczauto', 'doomsday_decoration', 'dummmmmmy', 'expatternprovider', 'ftblibrary',
    'ftbquests', 'ftbultimine', 'guideme', 'gunsmithlib', 'healingsoup', 'hordes', 'immersive_aircraft', 'immersiveengineering', 'improvedmobs', 'ironfurnaces', 'jade', 'jei', 'just_barricades', 'legendarysurvivaloverhaul', 'lrtactical',
    'manure', 'mekanism', 'mekanismtools', 'minecraft', 'mutantmonsters', 'mutantszombies', 'nolandoapocalypse', 'playertrackingcompass', 'radiotowers', 'rationcraft', 'rottencreatures', 'securitycraft', 'shadowmounts', 'simple_hearts',
    'snad', 'sophisticatedbackpacks', 'sophisticatedcore', 'sophisticatedstorage', 'spiritcompanions', 'spookyjams', 'tacz', 'tfmg', 'voidlessframework', 'voidvanguards',
    'weather2',
    // do próprio pack: o agarrão
    'apocalypse_agarre']
}

// o KubeJS recusa texto vazio com exceção, e alguns mods têm (ModernFix): esses ficam como estão
function idiPoe(event, espaco, chave, texto) {
  if (chave == '' || texto == null || String(texto) == '') return 0
  event.add(espaco, chave, String(texto))
  return 1
}

function idiLe(pacotes, espaco, idioma, poe) {
  const RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  const TIPO = Java.loadClass('net.minecraft.server.packs.PackType').CLIENT_RESOURCES
  const Lingua = Java.loadClass('net.minecraft.locale.Language')
  let rl = new RL(espaco, 'lang/' + idioma + '.json')
  pacotes.forEach(p => {
    let abre = p.getResource(TIPO, rl)
    if (abre == null) return
    let fluxo = abre.get()
    try { Lingua.loadFromJson(fluxo, (k, v) => poe(String(k), String(v))) } finally { fluxo.close() }
  })
}

function idiCompleta(event, idioma) {
  if (String(Client.options.languageCode) != idioma) return
  let t0 = Date.now(), total = 0, mods = 0
  const TIPO = Java.loadClass('net.minecraft.server.packs.PackType').CLIENT_RESOURCES
  let pacotes = []
  Client.getResourcePackRepository().getSelectedPacks().forEach(p => { pacotes.push(p.open()) })
  let espacos = {}
  pacotes.forEach(p => p.getNamespaces(TIPO).forEach(n => { espacos[String(n)] = true }))
  Object.keys(espacos).forEach(n => {
    let tem = {}, novos = 0
    idiLe(pacotes, n, idioma, (k, v) => { tem[k] = true })
    IDI.FAMILIA[idioma].forEach(outro => {
      let deste = {}
      idiLe(pacotes, n, outro, (k, v) => { if (!tem[k]) deste[k] = v })
      Object.keys(deste).forEach(k => { tem[k] = true; novos += idiPoe(event, n, k, deste[k]) })
    })
    if (novos > 0) { mods++; total += novos }
  })
  IDI.PACK.forEach(n => {
    let tem = JsonIO.read('kubejs/assets/' + n + '/lang/' + idioma + '.json') || {}
    IDI.FAMILIA[idioma].forEach(outro => {
      let de = JsonIO.read('kubejs/assets/' + n + '/lang/' + outro + '.json')
      if (de == null) return
      Object.keys(de).forEach(k => { if (tem[k] == null) { tem[k] = de[k]; total += idiPoe(event, n, k, de[k]) } })
    })
  })
  console.info('[Apocalypse] idioma ' + idioma + ': ' + total + ' textos completados (' + mods + ' mods) em ' + (Date.now() - t0) + ' ms')
}

Object.keys(IDI.FAMILIA).forEach(idioma => {
  ClientEvents.lang(idioma, event => {
    try { idiCompleta(event, idioma) } catch (e) {
      if (!IDI.erro) console.error('[Apocalypse] idiomas: ' + e)
      IDI.erro = true
    }
  })
})

// A janela do livro também é reaproveitada, com os rótulos antigos, quando abre por link do chat ou /ftbquests open_book.
// Ela é privada no mod: a primeira vez que aparecer depois da troca, refreshGui() monta outra no mesmo lugar.
function idiJanelaDoLivro() {
  var t = Client.screen
  return t != null && t.getClass().getName() == 'dev.ftb.mods.ftblibrary.ui.ScreenWrapper' &&
    t.getGui().getClass().getName() == 'dev.ftb.mods.ftbquests.client.gui.quests.QuestScreen'
}

ClientEvents.tick(event => {
  var agora = String(Client.options.languageCode)
  if (agora == IDI.emUso && !IDI.livroVelho) return
  if (Client.getOverlay() != null) return // com a tela de carregamento, os textos novos ainda não entraram
  try {
    var Livro = Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile')
    if (agora != IDI.emUso) {
      var primeiro = IDI.emUso == null
      IDI.emUso = agora
      if (primeiro || !Livro.exists()) return
      Livro.INSTANCE.clearCachedData()
      IDI.livroVelho = true
    }
    if (!Livro.exists()) IDI.livroVelho = false // saiu do mundo: o próximo livro já nasce no idioma certo
    else if (idiJanelaDoLivro()) {
      IDI.livroVelho = false
      var aberta = Client.screen.getGui().getViewedQuest()
      Livro.INSTANCE.refreshGui()   // volta ao mapa: open() reabre a quest e descarta o capítulo pendente, que a fecharia no tick seguinte
      if (aberta != null && idiJanelaDoLivro()) Client.screen.getGui().open(aberta, true)
    }
  } catch (e) { IDI.livroVelho = false; console.error('[Apocalypse] idiomas: o livro de quests não foi renovado: ' + e) }
})
