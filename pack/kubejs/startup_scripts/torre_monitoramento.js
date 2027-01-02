// Apocalypse Survival - Torre de Monitoramento (26.12.6.0): itens, peças do modelo, GUI e travas de segurança.
// A máquina (bloco, slots, FE, GUI fixa) está em ldlib/assets/mbd2/machine/torre_monitoramento.sm, gerado por
// scripts/gen_torre_sm.py; texturas e modelos por scripts/gen_torre_art.py. Varredura, mira, disparo e receitas:
// server_scripts/torre_monitoramento.js. Desenho das armas: client_scripts/torre_monitoramento.js.
// Documentação: docs/TORRE.md.
//
// Startup porque a GUI é montada nos dois lados (o MBD2 sincroniza os widgets pela ordem) e porque
// ForgeEvents.onEvent só existe aqui. Tudo que é chamado várias vezes usa var (ver kubejs-rhino-armadilhas).

// ---------- Constantes compartilhadas (servidor, cliente e GUI) ----------
global.TORRE = {
  ID: 'kubejs:torre_monitoramento',
  // 0 = N, 1 = L, 2 = S, 3 = O. yaw do Minecraft para o cano apontar para fora da face.
  FACES: [
    { letra: 'N', chave: 'apocalypse.torre.letter_north', nome: 'North', dx: 0, dz: -1, yaw: 180 },
    { letra: 'E', chave: 'apocalypse.torre.letter_east', nome: 'East', dx: 1, dz: 0, yaw: -90 },
    { letra: 'S', chave: 'apocalypse.torre.letter_south', nome: 'South', dx: 0, dz: 1, yaw: 0 },
    { letra: 'W', chave: 'apocalypse.torre.letter_west', nome: 'West', dx: -1, dz: 0, yaw: 90 }
  ],
  PIVO: 0.5625,        // distância do centro do bloco até o pivô do garfo (blocos)
  PIVO_Y: 0.5,         // altura do pivô
  CANO: 0.55,          // do pivô até onde a bala nasce (o clarão sai da ponta do cano, medida no cliente)
  // ± graus na horizontal a partir da face. Mais que 45: os setores vizinhos se sobrepõem e a diagonal exata
  // entre duas faces fica coberta pelas duas (com 45 ela ficava de fora: os pivôs ficam fora do centro do bloco).
  ARCO: 60,
  PITCH_MIN: -60,      // até 60° para cima
  PITCH_MAX: 90,       // até reto para baixo, a qualquer distância
  BAIXO: 35,           // mais inclinado que isto para baixo só conta a linha até o peito do alvo, que é onde a bala vai
  // Alvo perto da torre: até RAIO blocos na horizontal, do centro do bloco até o mob, a arma inclina até a vertical também
  // para cima, e o lado do alvo é medido do centro do bloco.
  // FOLGA e GRAUS: o alvo já travado só sai da regra a RAIO + FOLGA blocos, ou GRAUS aquém da inclinação em que ela começa,
  // para quem anda em cima de uma dessas linhas não travar e soltar.
  // TOPO: a até TOPO blocos do centro o lado não conta e qualquer face pega o alvo (em cima do centro ele fica atrás das quatro).
  // PRUMO: alvo a menos disto da vertical da arma: ela aponta reto e não gira (o giro mudaria a cada passo do mob).
  PERTO: { RAIO: 5, PITCH_MIN: -90, FOLGA: 0.5, GRAUS: 5, TOPO: 1, PRUMO: 0.15 },
  GIRO: 9,             // graus por tick (180°/s)
  ALINHADO: 3,         // só atira com a mira a até 3° do alvo
  ALCANCE_BASE: 16,
  VARREDURA: 10,       // ticks entre varreduras
  REVALIDA: 5,         // ticks entre checagens de linha de visão do alvo travado
  RAYCASTS: 8,         // raycasts por face em cada varredura
  FE: { espera: 10, porAlcance: 5, combate: 40, tiro: 100 },
  ECONOMIA_MAX: 0.75,
  // Upgrades: um slot por tipo. Um upgrade novo parecido = item + entrada aqui (+ slot no .sm se for outro tipo).
  UPGRADES: {
    'kubejs:upgrade_torre_ia': { tipo: 'ia', nivel: 1 },
    'kubejs:upgrade_torre_alcance_1': { tipo: 'alcance', nivel: 1, alcance: 8 },
    'kubejs:upgrade_torre_alcance_2': { tipo: 'alcance', nivel: 2, alcance: 16 },
    'kubejs:upgrade_torre_alcance_3': { tipo: 'alcance', nivel: 3, alcance: 24 },
    'kubejs:upgrade_torre_eficiencia_1': { tipo: 'eficiencia', nivel: 1, economia: 0.15 },
    'kubejs:upgrade_torre_eficiencia_2': { tipo: 'eficiencia', nivel: 2, economia: 0.30 },
    'kubejs:upgrade_torre_eficiencia_3': { tipo: 'eficiencia', nivel: 3, economia: 0.45 },
    'kubejs:upgrade_torre_reparo': { tipo: 'reparo', nivel: 1 }
  },
  SLOTS_UPGRADE: ['upgrade_ia', 'upgrade_alcance', 'upgrade_eficiencia', 'upgrade_reparo'],
  // Auto Repair: 1 ponto de durabilidade a cada `intervalo` ticks por arma (4 pontos/s), `fe` FE por ponto, e só
  // enquanto sobra `reserva` FE para atirar. Repara só o desgaste ganho na torre (NBT da arma: DESGASTE).
  // volta: pontos que uma arma gasta recupera antes de atirar de novo (5 s).
  REPARO: { fe: 100, intervalo: 5, reserva: 2000, volta: 20 },
  DESGASTE: 'TorreDesgaste',
  // Munição: 4 slots visíveis (trait municao) e 8 escondidos (municao_extra), 3 pilhas por slot visível
  // (ex.: 192 balas soltas). O slot visível guarda até `manter` e o resto vai para os escondidos do mesmo grupo,
  // assim funil/pipe/AE2 sempre acham espaço no slot visível até o grupo encher.
  MUNICAO: { grupos: 4, manter: 32 },
  // Aqui fica o inglês, que é a base; a tela traduz com global.TS (cliente) e global.TL (etiquetas que o servidor escreve)
  PRIORIDADES: ['Nearest', 'Strongest', 'Fastest', 'Armored'],   // mais próximo / mais vida / mais rápido / mais armadura
  PRIORIDADES_DESC: ['closest target first', 'highest health first', 'fastest mob first', 'highest armor first'],
  REDSTONE: ['Any', 'High', 'Low'],   // liga sempre / só com sinal / só sem sinal
  REDSTONE_DESC: ['ignores redstone', 'works only with a signal', 'works only without a signal'],
  // filtro (bits): 1 zumbis, 2 mutantes, 4 outros hostis, 8 atirar em mobs com etiqueta de nome
  FILTRO_PADRAO: 15,
  // estado de cada face: [texto, cor, LED]
  ESTADOS: [
    ['No weapon', '§8', null],
    ['Ready', '§a', 'verde'],
    ['Firing', '§c', 'verde'],
    ['Reloading', '§b', 'azul'],
    ['No ammo', '§e', 'amarelo'],
    ['Obstructed', '§c', 'vermelho'],
    ['Face off', '§8', null],
    ['No power', '§8', null],
    ['Not accepted', '§c', 'vermelho'],
    ['Tower off', '§8', null],
    ['Preparing', '§b', 'azul'],
    ['Aiming', '§e', 'verde'],
    ['Gun jammed', '§c', 'vermelho'],
    ['Clearing jam', '§e', 'amarelo'],
    ['Broken', '§c', 'vermelho'],
    ['Repairing', '§6', 'amarelo']
  ],
  E: {
    SEM_ARMA: 0, LIVRE: 1, ATIRANDO: 2, RECARREGANDO: 3, SEM_MUNICAO: 4, OBSTRUIDA: 5, FACE_OFF: 6,
    SEM_ENERGIA: 7, NAO_ACEITA: 8, TORRE_OFF: 9, PREPARANDO: 10, MIRANDO: 11, TRAVADA: 12, DESTRAVANDO: 13,
    QUEBRADA: 14, REPARANDO: 15
  },
  CANAL_TIRO: 'apoc_torre_tiro',   // servidor -> cliente, um por bala que saiu: bloco (x, y, z) e face (f)
  FAKE_NOME: '[Torre]'
}

// ---------- Classificação de alvos (servidor; usada também pelas travas abaixo) ----------
const TM_Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
const TM_Player = Java.loadClass('net.minecraft.world.entity.player.Player')
const TM_LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
const TM_OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
const TM_Zombie = Java.loadClass('net.minecraft.world.entity.monster.Zombie')
const TM_FakePlayer = Java.loadClass('net.minecraftforge.common.util.FakePlayer')

// Mutantes do pack: Mutant Monsters, Mutants & Zombies e qualquer entidade com "mutant" no id
const TM_MUTANTES = ['mutantmonsters', 'mutantszombies']   // namespaces dos dois mods

global.torreEhFake = function (e) {
  return e instanceof TM_FakePlayer && String(e.getGameProfile().getName()) == global.TORRE.FAKE_NOME
}

// O que a torre mata não dá coração nem Núcleo Mutante (nem Blueprint ou etapas, que já não dava); o resto cai igual. Quatro
// Rotten Heart Piece fazem um Rotten Heart, por isso saem também. O Núcleo não vem de tabela: drops.js e loot_armas.js perguntam por torreEhFake.
global.TORRE_NAO_DA = ['simple_hearts:rotten_heart', 'simple_hearts:rotten_heart_piece', 'kubejs:nucleo_mutante']
global.torreTiraDrops = function (event) {
  if (!global.torreEhFake(event.getSource().getActual())) return
  var it = event.getDrops().iterator()
  while (it.hasNext()) if (global.TORRE_NAO_DA.indexOf(String(it.next().getItem().getId())) >= 0) it.remove()
}
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingDropsEvent', event => global.torreTiraDrops(event))

// Categoria do hostil: 1 zumbi, 2 mutante, 4 outro; 0 = nunca é alvo (jogador, pet, passivo, aldeão, golem...)
global.torreCategoria = function (e) {
  if (!(e instanceof TM_LivingEntity) || !e.isAlive() || e instanceof TM_Player) return 0
  if (!(e instanceof TM_Enemy)) return 0
  if (e instanceof TM_OwnableEntity && e.getOwnerUUID() != null) return 0
  // no KubeJS getType() já devolve o id em texto; procurar no registro com ele dá vazio e nenhum mutante é reconhecido
  var id = String(e.getType()).split(':'), ns = id[0], path = id[1] || ''
  if (TM_MUTANTES.indexOf(ns) >= 0 || path.indexOf('mutant') >= 0) return 2
  if (e instanceof TM_Zombie || path.indexOf('zombie') >= 0 || path.indexOf('husk') >= 0 || path.indexOf('drowned') >= 0) return 1
  return 4
}

global.torreAlvoValido = function (e, filtro) {
  var c = global.torreCategoria(e)
  if (c == 0 || (filtro & c) == 0) return false
  if ((filtro & 8) == 0 && e.hasCustomName()) return false
  return true
}

// ---------- Itens ----------
StartupEvents.registry('item', event => {
  const U = (id, nome, raridade, linhas) => {
    const b = event.create(id)
      .displayName(nome)
      .texture('kubejs:item/' + id)
      .maxStackSize(16)
      .rarity(raridade)
      .tag('kubejs:upgrades_torre')
    linhas.forEach(l => b.tooltip(l))
  }
  U('placa_upgrade_torre', 'Tower Upgrade Board', 'common',
    [Text.translate('apocalypse.torre.blank_circuit_board_for_monitoring_tower').gray()])
  U('upgrade_torre_ia', 'Tower Upgrade: AI Targeting', 'rare',
    [Text.translate('apocalypse.torre.unlocks_the_target_priority_in_the').gray(), Text.translate('apocalypse.torre.nearest_strongest_fastest_or_armored').white()])
  const ALC = { 1: 24, 2: 32, 3: 40 }
  const EFI = { 1: 15, 2: 30, 3: 45 }
  const MK = { 1: 'I', 2: 'II', 3: 'III' }
  const RAR = { 1: 'common', 2: 'uncommon', 3: 'rare' }
  ;[1, 2, 3].forEach(n => {
    U('upgrade_torre_alcance_' + n, 'Tower Upgrade: Range ' + MK[n], RAR[n],
      [Text.translate('apocalypse.torre.detection_and_firing_radius_blocks_base', String('§f' + ALC[n])).gray(), Text.translate('apocalypse.torre.fe_t_while_idle', String(5 * n)).darkGray()])
    U('upgrade_torre_eficiencia_' + n, 'Tower Upgrade: Efficiency ' + MK[n], RAR[n],
      [Text.translate('apocalypse.torre.saves_of_the_bullets_when_reloading', String('§f' + EFI[n])).gray(), Text.translate('apocalypse.torre.stacks_with_the_bullet_saver_affix').darkGray()])
  })
  U('upgrade_torre_reparo', 'Tower Upgrade: Auto Repair', 'uncommon',
    [Text.translate('apocalypse.torre.repairs_the_mounted_guns_with_power').gray(), Text.translate('apocalypse.torre.but_only_the_durability_they_lost').gray(),
      Text.translate('apocalypse.torre.100_fe_per_point_4_points').gray(), Text.translate('apocalypse.torre.keeps_2_000_fe_in_reserve').darkGray()])
})

// ---------- Peças do modelo (blocos escondidos, sem item; o render da torre desenha cada uma) ----------
StartupEvents.registry('block', event => {
  const peca = (id, modelo) => event.create(id)
    .displayName('Tower part ' + id)
    .model('kubejs:block/' + modelo)
    .noItem()
    .noDrops()
    .notSolid()
    .noCollision()
    .defaultCutout()
  peca('torre_peca_base', 'torre_base')
  peca('torre_peca_cupula', 'torre_cupula')
  peca('torre_peca_suporte', 'torre_suporte')
  peca('torre_peca_haste', 'torre_haste')
  ;['verde', 'vermelho', 'amarelo', 'azul'].forEach(c => peca('torre_peca_led_' + c, 'torre_led_' + c))
})

// ---------- GUI: estado das faces, botões e informações ----------
const TM_LabelWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.LabelWidget')
const TM_ButtonWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ButtonWidget')
const TM_TextTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture')
const TM_ColorRectTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ColorRectTexture')
const TM_ResourceTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ResourceTexture')
const TM_ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
// Posições: as mesmas de GUI em scripts/gen_torre_art.py. Larguras pensadas para letras de 7 px (a fonte do
// pack hoje é a vanilla, de 6 px, e sobra folga): textos de botão com folga de pelo menos 4 px de cada lado.
const TM_GUI = {
  power: [264, 4, 16, 16], rowsY: 24, rowH: 21, letraX: 23, textoX: 53, botao: [144, 2, 16, 16],
  // colunas de munição e de upgrades: 4 slots um embaixo do outro, com o número/estado à direita do slot
  colY: 37, colH: 18, municaoTxt: 190, upgradeTxt: 244,
  cfg1: 112, ia: [8, 150], rs: [162, 118], cfg2: 129, filtroX: [8, 77, 146, 215], filtroW: 65, info: 145
}
// Ícones em 2x (32 px de textura para 16 px de GUI): base do botão, base com o mouse em cima, ligado (check
// verde), desligado (símbolo de proibido) e as versões pequenas dos filtros. Ver ICONES_TEX no gerador.
const TM_ICONES = 'kubejs:textures/gui/torre_icones.png'
const TM_ICONE = {
  botao: [0, 0, 32, 32], botaoHover: [32, 0, 32, 32], on: [64, 0, 32, 32], off: [96, 0, 32, 32],
  miniOn: [128, 0, 16, 16], miniOff: [144, 0, 16, 16]
}

function tmCfg(machine) {
  var cd = machine.getCustomData()
  return cd.contains('cfg') ? cd.getCompound('cfg') : null
}

function tmCfgInt(machine, chave, padrao) {
  var c = tmCfg(machine)
  return c && c.contains(chave) ? c.getInt(chave) : padrao
}

// ResourceTexture(String) é ambíguo no Rhino (String | ResourceLocation): construtor de 5 argumentos com o
// ResourceLocation já pronto
function tmIcone(nome) {
  var r = TM_ICONE[nome]
  return new TM_ResourceTexture(new TM_ResourceLocation(TM_ICONES), r[0] / 256, r[1] / 256, r[2] / 256, r[3] / 256)
}

var TM_RET = {}
function tmRet(g, x, y, w, h, cor) {
  var t = TM_RET[cor]
  if (!t) { t = new TM_ColorRectTexture(cor | 0); TM_RET[cor] = t }
  t.draw(g, 0, 0, x, y, w, h)
}

// Fundo dos botões de texto: borda (amarela com o mouse em cima), corpo, brilho em cima e sombra embaixo
function tmFundo(g, x, y, w, h, hover) {
  tmRet(g, x, y, w, h, hover ? 0xFFF2C21B : 0xFF0C0C0D)
  tmRet(g, x + 1, y + 1, w - 2, h - 2, hover ? 0xFF3C3C43 : 0xFF2B2B30)
  tmRet(g, x + 1, y + 1, w - 2, 1, hover ? 0xFF64646C : 0xFF4A4A52)
  tmRet(g, x + 1, y + h - 2, w - 2, 1, 0xFF151517)
}

function tmTexto(fn) {
  // setSupplier, não o construtor: o Rhino escolheria TextTexture(String) para uma função. String(): o texto
  // montado com + é ConsString no Rhino, e o LDLib espera java.lang.String.
  return new TM_TextTexture('').setSupplier(() => global.TS(fn())).setColor(0xFFF2C21B | 0).setDropShadow(false)
}

// Botão com desenho próprio e tooltip que muda com o estado. desenho(g, mx, my, x, y, w, h, hover);
// linhas() devolve as linhas do tooltip (texto com §); só refaz a lista quando o texto muda.
function tmBotao(x, y, w, h, desenho, linhas, aoClicar) {
  var b = null
  var ultimo = null
  var tex = (g, mx, my, px, py, pw, ph) => {
    var hover = mx >= px && my >= py && mx < px + pw && my < py + ph
    desenho(g, mx, my, px, py, pw, ph, hover)
    if (!b) return
    var l = linhas()
    var chave = l.join('\n')
    if (chave == ultimo) return
    ultimo = chave
    // a lista do próprio widget: setHoverTooltips(List) cai na sobrecarga de Component... do KubeJS, que junta
    // tudo numa linha só
    var lista = b.getTooltipTexts()
    lista.clear()
    l.forEach(t => lista.add(Text.of(global.TS(t))))
  }
  b = new TM_ButtonWidget(x, y, w, h, tex, cd => {
    if (cd.isRemote) return
    try { aoClicar() } catch (err) { console.error('[Torre] botão: ' + err) }
  })
  return b
}

// Liga/desliga quadrado (como o do Ammo Refill Card): ícone de check verde ou de proibido, tooltip com
// "On"/"Off" colorido, uma linha de descrição e "Click: turn on/off"
function tmBotaoLiga(x, y, ligado, desc, aoClicar) {
  var base = tmIcone('botao')
  var baseH = tmIcone('botaoHover')
  var on = tmIcone('on')
  var off = tmIcone('off')
  return tmBotao(x, y, 16, 16,
    (g, mx, my, px, py, pw, ph, hover) => {
      ;(hover ? baseH : base).draw(g, mx, my, px, py, pw, ph)
      ;(ligado() ? on : off).draw(g, mx, my, px, py, pw, ph)
    },
    () => ligado() ? ['§aOn', '§7' + desc, '§8Click: turn off'] : ['§cOff', '§7' + desc, '§8Click: turn on'],
    aoClicar)
}

// Filtro de alvo: mini ícone + nome
function tmBotaoFiltro(x, y, w, nome, desc, ligado, aoClicar) {
  var on = tmIcone('miniOn')
  var off = tmIcone('miniOff')
  var txt = tmTexto(() => (ligado() ? '§a' : '§8') + nome)
  return tmBotao(x, y, w, 14,
    (g, mx, my, px, py, pw, ph, hover) => {
      tmFundo(g, px, py, pw, ph, hover)
      ;(ligado() ? on : off).draw(g, mx, my, px + 4, py + 3, 8, 8)
      txt.draw(g, mx, my, px + 13, py, pw - 15, ph)
    },
    () => ligado() ? ['§a' + nome + ': On', '§7' + desc, '§8Click: turn off'] : ['§c' + nome + ': Off', '§7' + desc, '§8Click: turn on'],
    aoClicar)
}

// Botão de opção (IA, redstone): texto centralizado
function tmBotaoOpcao(x, y, w, texto, linhas, aoClicar) {
  var txt = tmTexto(texto)
  return tmBotao(x, y, w, 14,
    (g, mx, my, px, py, pw, ph, hover) => {
      tmFundo(g, px, py, pw, ph, hover)
      txt.draw(g, mx, my, px, py, pw, ph)
    }, linhas, aoClicar)
}

// O LabelWidget manda o texto pronto do servidor para o cliente: tem de sair no idioma de quem abriu a tela
function tmDoJogador(jogador, chave, texto) {
  if (texto == '') return ''
  if (chave == 'u0') { var on = global.TK(jogador, 'apocalypse.torre.ai_on'); if (on != null) return '§d' + on }      // coluna estreita: o "On" dos botões não cabe traduzido
  var t = String(global.TL(jogador, texto))
  if (chave == 'alvo') global.TORRE.FACES.forEach(f => { var l = global.TK(jogador, f.chave); if (l != null && t.endsWith(' §8· ' + f.letra)) t = t.substring(0, t.length - 1) + l })
  return t
}

function tmLabel(x, y, machine, chave, jogador) {
  var l = new TM_LabelWidget()
  l.setSelfPosition(x, y)
  l.setTextSupplier(() => {
    // %% porque o LDLib passa o texto do LabelWidget por String.format ("Format error" com um % sozinho)
    try { return global.torreTexto ? String(String(tmDoJogador(jogador, chave, global.torreTexto(machine, chave))).replace(/%/g, '%%')) : '' } catch (err) { return '§c?' }
  })
  l.setDropShadow(false)
  return l
}

function tmLabelLetra(x, y, face, jogador) {
  var l = new TM_LabelWidget()
  l.setSelfPosition(x, y)
  l.setTextSupplier(() => String('§6' + (global.TK(jogador, face.chave) || face.letra)))      // String(): montado com + é ConsString no Rhino
  l.setDropShadow(false)
  return l
}

// Muda a configuração no servidor (o customData é sincronizado com o cliente pelo MBD2)
function tmMudaCfg(machine, fn) {
  if (global.torreMudaCfg) global.torreMudaCfg(machine, fn)
}

function tmOpcoes(nomes, descs, atual) {
  return nomes.map((n, i) => (i == atual ? '§e» §f' : '§8  ') + global.TS(n) + (i == atual ? '§7' : '§8') + ': ' + global.TS(descs[i]))
}

ForgeEvents.onEvent('com.lowdragmc.mbd2.common.machine.definition.config.event.MachineUIEvent', event => {
  if (String(event.machine.getDefinition().id()) != global.TORRE.ID || !event.root) return
  var m = event.machine
  var root = event.root
  var quem = event.player
  var T = global.TORRE
  try {
    // símbolos dos slots vazios: somem quando há item (como os slots de armadura)
    var ids = ['ui:arma_0', 'ui:arma_1', 'ui:arma_2', 'ui:arma_3']
    T.SLOTS_UPGRADE.forEach(n => ids.push('ui:' + n + '_0'))
    for (var k = 0; k < T.MUNICAO.grupos; k++) ids.push('ui:municao_' + k)
    ids.forEach(id => {
      var slot = root.getFirstWidgetById('^' + id + '$')
      if (!slot) return
      var simbolo = slot.getBackgroundTexture()
      if (!simbolo) return
      slot.setBackgroundTexture((graphics, mouseX, mouseY, x, y, width, height) => {
        if (slot.getItem().isEmpty()) simbolo.draw(graphics, mouseX, mouseY, x, y, width, height)
      })
    })
    // munição: o slot mostra só o ícone (sem o número do Minecraft por cima das balas); o total do grupo
    // (até 3 pilhas) aparece ao lado. O gancho só muda o desenho, não a pilha.
    for (var g = 0; g < T.MUNICAO.grupos; g++) {
      var sm = root.getFirstWidgetById('^ui:municao_' + g + '$')
      if (sm) sm.setItemHook(s => s.isEmpty() ? s : s.copyWithCount(1))
    }
    var P = TM_GUI
    root.addWidget(tmBotaoLiga(P.power[0], P.power[1], () => tmCfgInt(m, 'on', 1) != 0,
      'Monitoring Tower: scans, aims and fires on its own.',
      () => tmMudaCfg(m, c => c.putInt('on', c.getInt('on') ? 0 : 1))))
    for (var f = 0; f < 4; f++) {
      var y = P.rowsY + P.rowH * f
      var face = T.FACES[f]
      // LabelWidget(x, y, texto) é ambíguo no Rhino (String | Component): construtor vazio + texto fixo
      root.addWidget(tmLabelLetra(P.letraX, y + 7, face, quem))
      root.addWidget(tmLabel(P.textoX, y + 2, m, 'f' + f + 'a', quem))
      root.addWidget(tmLabel(P.textoX, y + 11, m, 'f' + f + 'b', quem))
      ;(function (bit, nome) {
        root.addWidget(tmBotaoLiga(P.botao[0], y + P.botao[1], () => (tmCfgInt(m, 'faces', 15) & bit) != 0,
          nome + ' face: the gun in this row fires to the ' + nome.toLowerCase() + '.',
          () => tmMudaCfg(m, c => c.putInt('faces', c.getInt('faces') ^ bit))))
      })(1 << f, face.nome)
    }
    root.addWidget(tmBotaoOpcao(P.ia[0], P.cfg1, P.ia[1],
      () => tmCfgInt(m, 'ia', 0) ? 'AI: §f' + T.PRIORIDADES[tmCfgInt(m, 'prio', 0)] : 'AI: §8locked',
      () => tmCfgInt(m, 'ia', 0)
        ? ['§eTarget priority (AI)'].concat(tmOpcoes(T.PRIORIDADES, T.PRIORIDADES_DESC, tmCfgInt(m, 'prio', 0)), ['§8Click: next option'])
        : ['§eTarget priority (AI)', '§cLocked: §7put an AI Targeting upgrade', '§7in the upgrade slot (chapter 7, Mekanism).'],
      () => tmMudaCfg(m, c => c.putInt('prio', c.getInt('ia') ? (c.getInt('prio') + 1) % 4 : 0))))
    root.addWidget(tmBotaoOpcao(P.rs[0], P.cfg1, P.rs[1],
      () => 'RS: §f' + T.REDSTONE[tmCfgInt(m, 'rs', 0)],
      () => ['§eRedstone control'].concat(tmOpcoes(T.REDSTONE, T.REDSTONE_DESC, tmCfgInt(m, 'rs', 0)), ['§8Click: next option']),
      () => tmMudaCfg(m, c => c.putInt('rs', (c.getInt('rs') + 1) % 3))))
    var filtros = [
      [1, 'Zombie', 'Shoots zombies (zombie, husk, drowned...).'],
      [2, 'Mutant', 'Shoots mutants (Mutant Monsters, Mutants & Zombies).'],
      [4, 'Other', 'Shoots other hostile mobs (skeletons, spiders...).'],
      [8, 'Named', 'Also shoots hostile mobs that have a name tag.']
    ]
    filtros.forEach((fl, i) => {
      root.addWidget(tmBotaoFiltro(P.filtroX[i], P.cfg2, P.filtroW, fl[1], fl[2],
        () => (tmCfgInt(m, 'filtro', 15) & fl[0]) != 0,
        () => tmMudaCfg(m, c => c.putInt('filtro', c.getInt('filtro') ^ fl[0]))))
    })
    for (var c = 0; c < 4; c++) {
      root.addWidget(tmLabel(P.municaoTxt, P.colY + P.colH * c + 5, m, 'm' + c, quem))
      root.addWidget(tmLabel(P.upgradeTxt, P.colY + P.colH * c + 5, m, 'u' + c, quem))
    }
    root.addWidget(tmLabel(11, P.info + 3, m, 'estado', quem))
    root.addWidget(tmLabel(11, P.info + 12, m, 'alvo', quem))
    root.addWidget(tmLabel(11, P.info + 21, m, 'energia', quem))
  } catch (err) {
    console.error('[Torre] erro montando a GUI: ' + err)
  }
})

// ---------- Travas de segurança ----------
// 1) Bala da torre só fere alvo válido: se um jogador, pet ou passivo entrar na frente, o dano é cancelado.
ForgeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Pre', event => {
  var atirador = event.getAttacker()
  if (!atirador || !global.torreEhFake(atirador)) return
  var alvo = event.getHurtEntity()
  if (!alvo || global.torreCategoria(alvo) == 0) event.setCanceled(true)
})

// 2) Mobs não "miram" no atirador falso da torre (ele não existe no mundo); seguem no alvo de antes.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingChangeTargetEvent', event => {
  var novo = event.getNewTarget()
  if (novo && global.torreEhFake(novo)) event.setCanceled(true)
})
