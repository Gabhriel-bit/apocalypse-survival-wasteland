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
    { letra: 'N', nome: 'Norte', dx: 0, dz: -1, yaw: 180 },
    { letra: 'L', nome: 'Leste', dx: 1, dz: 0, yaw: -90 },
    { letra: 'S', nome: 'Sul', dx: 0, dz: 1, yaw: 0 },
    { letra: 'O', nome: 'Oeste', dx: -1, dz: 0, yaw: 90 }
  ],
  PIVO: 0.5625,        // distância do centro do bloco até o pivô do garfo (blocos)
  PIVO_Y: 0.5,         // altura do pivô
  CANO: 0.55,          // do pivô até a boca do cano
  ARCO: 45,            // ± graus na horizontal a partir da face
  PITCH_MIN: -60,      // até 60° para cima
  PITCH_MAX: 35,       // até 35° para baixo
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
    'kubejs:upgrade_torre_eficiencia_3': { tipo: 'eficiencia', nivel: 3, economia: 0.45 }
  },
  SLOTS_UPGRADE: ['upgrade_ia', 'upgrade_alcance', 'upgrade_eficiencia'],
  PRIORIDADES: ['Mais próximo', 'Mais vida', 'Mais rápido', 'Mais armadura'],
  REDSTONE: ['Ignora', 'Com sinal', 'Sem sinal'],   // liga sempre / só com sinal / só sem sinal
  // filtro (bits): 1 zumbis, 2 mutantes, 4 outros hostis, 8 atirar em mobs com etiqueta de nome
  FILTRO_PADRAO: 15,
  // estado de cada face: [texto, cor, LED]
  ESTADOS: [
    ['Sem arma', '§8', null],
    ['Livre', '§a', 'verde'],
    ['Atirando', '§c', 'verde'],
    ['Recarregando', '§b', 'azul'],
    ['Sem munição', '§e', 'amarelo'],
    ['Obstruída', '§c', 'vermelho'],
    ['Face OFF', '§8', null],
    ['Sem energia', '§8', null],
    ['Não aceita', '§c', 'vermelho'],
    ['Torre OFF', '§8', null],
    ['Preparando', '§b', 'azul'],
    ['Mirando', '§e', 'verde'],
    ['Arma travada', '§c', 'vermelho']
  ],
  E: {
    SEM_ARMA: 0, LIVRE: 1, ATIRANDO: 2, RECARREGANDO: 3, SEM_MUNICAO: 4, OBSTRUIDA: 5, FACE_OFF: 6,
    SEM_ENERGIA: 7, NAO_ACEITA: 8, TORRE_OFF: 9, PREPARANDO: 10, MIRANDO: 11, TRAVADA: 12
  },
  FAKE_NOME: '[Torre]'
}

// ---------- Classificação de alvos (servidor; usada também pelas travas abaixo) ----------
const TM_Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
const TM_Player = Java.loadClass('net.minecraft.world.entity.player.Player')
const TM_LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
const TM_OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
const TM_Zombie = Java.loadClass('net.minecraft.world.entity.monster.Zombie')
const TM_FakePlayer = Java.loadClass('net.minecraftforge.common.util.FakePlayer')
const TM_ForgeRegistries = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')

// Mutantes do pack: Mutant Monsters, Mutants & Zombies e qualquer entidade com "mutant" no id
const TM_MUTANTES = ['mutantmonsters', 'mutantsandzombies', 'mutants_zombies']

global.torreEhFake = function (e) {
  return e instanceof TM_FakePlayer && String(e.getGameProfile().getName()) == global.TORRE.FAKE_NOME
}

// Categoria do hostil: 1 zumbi, 2 mutante, 4 outro; 0 = nunca é alvo (jogador, pet, passivo, aldeão, golem...)
global.torreCategoria = function (e) {
  if (!(e instanceof TM_LivingEntity) || !e.isAlive() || e instanceof TM_Player) return 0
  if (!(e instanceof TM_Enemy)) return 0
  if (e instanceof TM_OwnableEntity && e.getOwnerUUID() != null) return 0
  var key = TM_ForgeRegistries.ENTITY_TYPES.getKey(e.getType())
  var ns = key ? String(key.getNamespace()) : ''
  var path = key ? String(key.getPath()) : ''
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
  U('placa_upgrade_torre', 'Placa de Upgrade da Torre', 'common',
    ['§7Base dos upgrades da Torre de Monitoramento.'])
  U('upgrade_torre_ia', 'Upgrade da Torre: IA (Monitoramento)', 'rare',
    ['§7Libera a escolha da prioridade de alvo na torre:', '§fmais próximo, mais vida, mais rápido ou mais armadura.'])
  const ALC = { 1: 24, 2: 32, 3: 40 }
  const EFI = { 1: 15, 2: 30, 3: 45 }
  const MK = { 1: 'I', 2: 'II', 3: 'III' }
  const RAR = { 1: 'common', 2: 'uncommon', 3: 'rare' }
  ;[1, 2, 3].forEach(n => {
    U('upgrade_torre_alcance_' + n, 'Upgrade da Torre: Alcance Mk ' + MK[n], RAR[n],
      ['§7Raio de detecção e disparo: §f' + ALC[n] + ' blocos §7(base 16).', '§8+' + (5 * n) + ' FE/t em espera.'])
    U('upgrade_torre_eficiencia_' + n, 'Upgrade da Torre: Eficiência Mk ' + MK[n], RAR[n],
      ['§7Economiza §f' + EFI[n] + '% §7das balas ao recarregar.', '§8Soma com o afixo Bullet Saver (teto 75%).'])
  })
})

// ---------- Peças do modelo (blocos escondidos, sem item; o render da torre desenha cada uma) ----------
StartupEvents.registry('block', event => {
  const peca = (id, modelo) => event.create(id)
    .displayName('Torre: peça ' + id)
    .model('kubejs:block/' + modelo)
    .noItem()
    .noDrops()
    .notSolid()
    .noCollision()
    .defaultCutout()
  peca('torre_peca_base', 'torre_base')
  peca('torre_peca_cupula', 'torre_cupula')
  peca('torre_peca_suporte', 'torre_suporte')
  ;['verde', 'vermelho', 'amarelo', 'azul'].forEach(c => peca('torre_peca_led_' + c, 'torre_led_' + c))
})

// ---------- GUI: estado das faces, botões e informações ----------
const TM_LabelWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.LabelWidget')
const TM_ButtonWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ButtonWidget')
const TM_TextTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture')
const TM_GuiTextureGroup = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.GuiTextureGroup')
const TM_ColorRectTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ColorRectTexture')
const TM_ColorBorderTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ColorBorderTexture')
// Posições: as mesmas de GUI em scripts/gen_torre_art.py
const TM_GUI = { rowsY: 18, rowH: 22, letraX: 23, textoX: 54, botao: [142, 4, 26, 14], power: [194, 3, 32, 12], cfg1: 110, cfg2: 126, info: 142 }

function tmCfg(machine) {
  var cd = machine.getCustomData()
  return cd.contains('cfg') ? cd.getCompound('cfg') : null
}

function tmCfgInt(machine, chave, padrao) {
  var c = tmCfg(machine)
  return c && c.contains(chave) ? c.getInt(chave) : padrao
}

function tmBotao(x, y, w, h, texto, aoClicar) {
  var fundo = new TM_GuiTextureGroup(new TM_ColorRectTexture(0xFF1A1A1C | 0), new TM_ColorBorderTexture(1, 0xFF78580A | 0))
  var hover = new TM_GuiTextureGroup(new TM_ColorRectTexture(0xFF323236 | 0), new TM_ColorBorderTexture(1, 0xFFF2C21B | 0))
  // setSupplier, não o construtor: o Rhino escolheria TextTexture(String) para uma função. String(): o texto
  // montado com + é ConsString no Rhino, e o LDLib espera java.lang.String.
  var txt = new TM_TextTexture('').setSupplier(() => String(texto())).setColor(0xFFF2C21B | 0).setDropShadow(false)
  var b = new TM_ButtonWidget(x, y, w, h, new TM_GuiTextureGroup(fundo, txt), cd => {
    if (cd.isRemote) return
    try { aoClicar() } catch (err) { console.error('[Torre] botão: ' + err) }
  })
  b.setHoverTexture(new TM_GuiTextureGroup(hover, txt))
  return b
}

function tmLabel(x, y, machine, chave) {
  var l = new TM_LabelWidget()
  l.setSelfPosition(x, y)
  l.setTextSupplier(() => {
    try { return global.torreTexto ? String(global.torreTexto(machine, chave)) : '' } catch (err) { return '§c?' }
  })
  l.setDropShadow(false)
  return l
}

function tmLabelFixo(x, y, texto) {
  var l = new TM_LabelWidget()
  l.setSelfPosition(x, y)
  var t = String(texto)
  l.setTextSupplier(() => t)
  l.setDropShadow(false)
  return l
}

// Muda a configuração no servidor (o customData é sincronizado com o cliente pelo MBD2)
function tmMudaCfg(machine, fn) {
  if (global.torreMudaCfg) global.torreMudaCfg(machine, fn)
}

ForgeEvents.onEvent('com.lowdragmc.mbd2.common.machine.definition.config.event.MachineUIEvent', event => {
  if (String(event.machine.getDefinition().id()) != global.TORRE.ID || !event.root) return
  var m = event.machine
  var root = event.root
  try {
    // símbolos dos slots vazios: somem quando há item (como os slots de armadura)
    var ids = ['ui:arma_0', 'ui:arma_1', 'ui:arma_2', 'ui:arma_3', 'ui:upgrade_ia_0', 'ui:upgrade_alcance_0', 'ui:upgrade_eficiencia_0']
    for (var k = 0; k < 9; k++) ids.push('ui:municao_' + k)
    ids.forEach(id => {
      var slot = root.getFirstWidgetById('^' + id + '$')
      if (!slot) return
      var simbolo = slot.getBackgroundTexture()
      if (!simbolo) return
      slot.setBackgroundTexture((graphics, mouseX, mouseY, x, y, width, height) => {
        if (slot.getItem().isEmpty()) simbolo.draw(graphics, mouseX, mouseY, x, y, width, height)
      })
    })
    var P = TM_GUI
    root.addWidget(tmBotao(P.power[0], P.power[1], P.power[2], P.power[3],
      () => tmCfgInt(m, 'on', 1) ? '§aLIGADA' : '§cDESLIGADA',
      () => tmMudaCfg(m, c => c.putInt('on', c.getInt('on') ? 0 : 1))))
    for (var f = 0; f < 4; f++) {
      var y = P.rowsY + P.rowH * f
      var face = global.TORRE.FACES[f]
      // LabelWidget(x, y, texto) é ambíguo no Rhino (String | Component): construtor vazio + texto fixo
      root.addWidget(tmLabelFixo(P.letraX, y + 6, '§6' + face.letra))
      root.addWidget(tmLabel(P.textoX, y + 2, m, 'f' + f + 'a'))
      root.addWidget(tmLabel(P.textoX, y + 11, m, 'f' + f + 'b'))
      ;(function (bit) {
        root.addWidget(tmBotao(P.botao[0], y + P.botao[1], P.botao[2], P.botao[3],
          () => (tmCfgInt(m, 'faces', 15) & bit) ? '§aON' : '§8OFF',
          () => tmMudaCfg(m, c => c.putInt('faces', c.getInt('faces') ^ bit))))
      })(1 << f)
    }
    root.addWidget(tmBotao(8, P.cfg1, 132, 14,
      () => tmCfgInt(m, 'ia', 0) ? 'IA: §f' + global.TORRE.PRIORIDADES[tmCfgInt(m, 'prio', 0)] : 'IA: §8sem upgrade',
      () => tmMudaCfg(m, c => c.putInt('prio', c.getInt('ia') ? (c.getInt('prio') + 1) % 4 : 0))))
    root.addWidget(tmBotao(144, P.cfg1, 82, 14,
      () => 'RS: §f' + global.TORRE.REDSTONE[tmCfgInt(m, 'rs', 0)],
      () => tmMudaCfg(m, c => c.putInt('rs', (c.getInt('rs') + 1) % 3))))
    var filtros = [[1, 'Zumbi', 8, 50], [2, 'Mutante', 60, 60], [4, 'Outros', 122, 48], [8, 'Nome', 172, 54]]
    filtros.forEach(fl => {
      root.addWidget(tmBotao(fl[2], P.cfg2, fl[3], 14,
        () => ((tmCfgInt(m, 'filtro', 15) & fl[0]) ? '§a✔ ' : '§8✘ ') + fl[1],
        () => tmMudaCfg(m, c => c.putInt('filtro', c.getInt('filtro') ^ fl[0]))))
    })
    root.addWidget(tmLabel(9, P.info + 1, m, 'estado'))
    root.addWidget(tmLabel(9, P.info + 10, m, 'alvo'))
    root.addWidget(tmLabel(9, P.info + 19, m, 'energia'))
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
