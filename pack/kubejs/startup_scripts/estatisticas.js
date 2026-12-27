// Apocalypse Survival - Estatísticas do jogador (26.12.6.0): lista das estatísticas e o botão no inventário.
// Pedido do dono: um botão no inventário com todas as estatísticas do jogador; cada linha é
//   [!] Nome da estatística  Valor   (com % quando for porcentagem), e o [!] explica para que ela serve.
//
// Três partes:
//   - este arquivo: a lista (nomes, tipos e explicações, em inglês) e os eventos de tela do Forge, que só existem no
//     startup. O botão chama global.estatAbrir, do client script.
//   - server_scripts/estatisticas.js: calcula todos os valores (o cliente não conhece dano, repulsão, dano da bala...).
//   - client_scripts/estatisticas.js: desenha a tela (LDLib) e pede os valores ao servidor pelo canal apoc_stats.
// O botão de atributos do Apothic Attributes (10x10, só atributos) fica desligado em config/attributeslib.cfg, porque
// esta tela mostra tudo o que ele mostrava. Texturas: scripts/gen_estatisticas_art.py (mesmas medidas de GUI abaixo).
//
// Para acrescentar uma estatística de atributo basta uma linha aqui: [id, nome, tipo, explicação, atributo, multiplicador].
// Sem atributo, o valor sai de EST_CALC em server_scripts/estatisticas.js.
// Tipos: 'n' número, 'p' porcentagem, 'pi' porcentagem em que menos é melhor, 't' texto pronto do servidor,
//        'a' porcentagem do Mob Senses lida no cliente (só com o Amuleto de Alerta).

global.ESTATISTICAS = {
  CANAL: 'apoc_stats',
  TITULO: 'Player Statistics',
  // medidas em pixels de GUI; as mesmas em scripts/gen_estatisticas_art.py
  GUI: { w: 290, h: 212, navX: 8, navY: 22, navW: 72, navH: 14, navPasso: 16, listaX: 86, listaY: 21, listaW: 194, listaH: 182,
    linha: 13, barra: 4, voltarX: 272, voltarY: 5 },
  GRUPOS: [
    { nome: 'Combat', itens: [
      ['dano', 'Attack Damage', 'n', 'Damage of a fully charged melee hit with the item in your hand.', 'minecraft:generic.attack_damage', 1],
      ['vel_ataque', 'Attack Speed', 'n', 'How many fully charged melee hits you can land per second.', 'minecraft:generic.attack_speed', 1],
      ['repulsao', 'Attack Knockback', 'n', 'Extra distance your melee hits push enemies back.', 'minecraft:generic.attack_knockback', 1],
      ['alcance_ataque', 'Attack Reach', 'n', 'How far away you can hit an enemy with melee, in blocks.', 'forge:entity_reach', 1],
      ['critico', 'Crit Chance', 'p', 'Chance for any hit, melee or bullet, to be a critical hit. Above 100% a hit can crit more than once.', 'attributeslib:crit_chance', 100],
      ['dano_critico', 'Crit Damage', 'p', 'How much of the normal damage a critical hit deals. 150% means one and a half times the damage.', 'attributeslib:crit_damage', 100],
      ['perfura', 'Armor Pierce', 'n', 'Armor points ignored on every target you hit.', 'attributeslib:armor_pierce', 1],
      ['rasga', 'Armor Shred', 'p', 'Share of the target\'s armor ignored by your hits.', 'attributeslib:armor_shred', 100],
      ['perfura_prot', 'Protection Pierce', 'n', 'Points of Protection enchantments ignored on every target you hit.', 'attributeslib:prot_pierce', 1],
      ['rasga_prot', 'Protection Shred', 'p', 'Share of the target\'s Protection enchantments ignored by your hits.', 'attributeslib:prot_shred', 100],
      ['fogo', 'Fire Damage', 'n', 'Extra fire damage on every hit. It also sets the target on fire.', 'attributeslib:fire_damage', 1],
      ['gelo', 'Cold Damage', 'n', 'Extra cold damage on every hit. It also slows or freezes the target.', 'attributeslib:cold_damage', 1],
      ['vida_atual', 'Current HP Damage', 'p', 'Extra melee damage equal to this share of the target\'s current health.', 'attributeslib:current_hp_damage', 100],
      ['roubo_vida', 'Life Steal', 'p', 'Share of the physical damage you deal that comes back to you as health.', 'attributeslib:life_steal', 100],
      ['sobrecura', 'Overheal', 'p', 'Share of the physical damage you deal that becomes absorption hearts, up to half of your max health.', 'attributeslib:overheal', 100]
    ] },
    { nome: 'Ranged', itens: [
      ['bala', 'Bullet Damage', 't', 'Damage of each bullet from the gun in your hand, with attachments and bonuses, before the target\'s armor.', 'gunsmithlib:bullet_damage', 1],
      ['cabeca', 'Headshot Damage', 't', 'How much of the normal damage a headshot deals with the gun in your hand.', 'gunsmithlib:headshot_multiplier', 100],
      ['bala_perfura', 'Bullet Piercing', 't', 'Share of the bullet damage that ignores armor.', 'gunsmithlib:armor_piercing_ratio', 100],
      ['rpm', 'Fire Rate', 't', 'Rounds per minute (RPM) of the gun in your hand.', 'gunsmithlib:rpm', 1],
      ['recarga', 'Reload Speed', 'p', 'How fast you reload guns. Higher is faster.', 'gunsmithlib:reload_speed', 100],
      ['recuo_v', 'Vertical Recoil', 'pi', 'How much guns kick upward when you shoot. Lower is better.', 'gunsmithlib:vert_recoil', 100],
      ['recuo_h', 'Horizontal Recoil', 'pi', 'How much guns kick sideways when you shoot. Lower is better.', 'gunsmithlib:horz_recoil', 100],
      ['flecha', 'Arrow Damage', 'p', 'Damage of your arrows, crossbow bolts and thrown tridents.', 'attributeslib:arrow_damage', 100],
      ['flecha_vel', 'Arrow Velocity', 'p', 'Speed of your arrows. Faster arrows fly farther and hit harder.', 'attributeslib:arrow_velocity', 100],
      ['puxada', 'Draw Speed', 'p', 'How fast you draw bows, crossbows and tridents.', 'attributeslib:draw_speed', 100]
    ] },
    { nome: 'Defense', itens: [
      ['vida', 'Health', 't', 'Your current and maximum health. Two points are one heart. At zero you die.', 'minecraft:generic.max_health', 1],
      ['absorcao', 'Absorption', 'n', 'Extra yellow hearts. They are lost before your real health and do not regenerate.'],
      ['armadura', 'Armor', 'n', 'Reduces the physical damage you take. Every point helps a little less than the one before.', 'minecraft:generic.armor', 1],
      ['reducao', 'Damage Reduction', 'p', 'How much of a 10 damage physical hit your armor blocks right now, not counting enchantments.'],
      ['resist_arm', 'Armor Toughness', 'n', 'Weakens enemy effects that pierce or shred your armor.', 'minecraft:generic.armor_toughness', 1],
      ['resist_rep', 'Knockback Resistance', 'p', 'How much of the push from hits and explosions you ignore.', 'minecraft:generic.knockback_resistance', 100],
      ['esquiva', 'Dodge Chance', 'p', 'Chance to completely avoid a melee hit or a projectile.', 'attributeslib:dodge_chance', 100],
      ['cura', 'Healing Received', 'p', 'How strong all healing is on you: food, bandages, potions and life steal.', 'attributeslib:healing_received', 100]
    ] },
    // %r% = resistência do membro, posta pelo cliente
    { nome: 'Body', itens: [
      ['m_head', 'Head', 'p', 'Condition of your head. Badly hurt, it gives you a headache. Bandages and medkits heal it.'],
      ['m_chest', 'Chest', 'p', 'Condition of your chest. Badly hurt, you take more damage. Bandages and medkits heal it.'],
      ['m_right_arm', 'Right Arm', 'p', 'Condition of your right arm. Badly hurt, you mine slower. With both arms hurt you also hit weaker.'],
      ['m_left_arm', 'Left Arm', 'p', 'Condition of your left arm. Badly hurt, you mine slower. With both arms hurt you also hit weaker.'],
      ['m_right_leg', 'Right Leg', 'p', 'Condition of your right leg. Badly hurt, falls deal more damage to you.'],
      ['m_left_leg', 'Left Leg', 'p', 'Condition of your left leg. Badly hurt, falls deal more damage to you.'],
      ['m_right_foot', 'Right Foot', 'p', 'Condition of your right foot. Badly hurt, you walk slower.'],
      ['m_left_foot', 'Left Foot', 'p', 'Condition of your left foot. Badly hurt, you walk slower.']
    ] },
    { nome: 'Survival', itens: [
      ['fome', 'Hunger', 't', 'Food bar, up to 20. When it is high you regenerate health; when it is empty you starve.'],
      ['saturacao', 'Saturation', 'n', 'Hidden food reserve. It is spent before your hunger bar starts to drop.'],
      ['sede', 'Hydration', 't', 'Water bar, up to 20. Drink clean water before it gets empty or you take damage.'],
      ['sede_sat', 'Hydration Reserve', 'n', 'Hidden water reserve. It is spent before your hydration bar starts to drop.'],
      ['temp', 'Temperature', 't', 'Your body temperature. Around 20 is safe. Below 7.5 you freeze and above 32.5 you get heat stroke.'],
      ['temp_alvo', 'Heading To', 't', 'The temperature your body is slowly moving to, from the biome, weather, clothes and nearby heat or cold.'],
      ['molhado', 'Wetness', 'pi', 'How wet you are. Being wet makes you colder.'],
      ['calor', 'Heat Resistance', 'n', 'Degrees of heat your equipment cancels.', 'legendarysurvivaloverhaul:heat_resistance', 1],
      ['frio', 'Cold Resistance', 'n', 'Degrees of cold your equipment cancels.', 'legendarysurvivaloverhaul:cold_resistance', 1],
      ['termica', 'Thermal Resistance', 'n', 'Degrees of heat or cold your equipment cancels, whichever you need.', 'legendarysurvivaloverhaul:thermal_resistance', 1],
      ['caution', 'Caution', 'a', 'How exposed you are to zombies right now, from your noise and light. Needs the Caution Charm equipped.'],
      ['noise', 'Noise', 'a', 'How loud you are right now. Sneaking is quieter; running and shooting are louder. Needs the Caution Charm equipped.'],
      ['light', 'Light', 'a', 'How well lit you are. Zombies see you from farther away in the light. Needs the Caution Charm equipped.']
    ] },
    { nome: 'Utility', itens: [
      ['velocidade', 'Movement Speed', 'p', 'How fast you walk compared to normal.', 'minecraft:generic.movement_speed', 1000],
      ['nado', 'Swim Speed', 'p', 'How fast you swim compared to normal.', 'forge:swim_speed', 100],
      ['degrau', 'Step Height', 'n', 'How many blocks you can step up without jumping.', 'forge:step_height_addition', 1],
      ['alcance_bloco', 'Block Reach', 'n', 'How far away you can break, place and use blocks, in blocks.', 'forge:block_reach', 1],
      ['mineracao', 'Mining Speed', 'p', 'How fast you break blocks compared to normal.', 'attributeslib:mining_speed', 100],
      ['sorte', 'Luck', 'n', 'Improves the rarity of Apotheosis gear and gems and the loot of some chests. The world tier also gives luck.', 'minecraft:generic.luck', 1],
      ['xp', 'Experience Gained', 'p', 'How much experience you get from kills and from breaking blocks.', 'attributeslib:experience_gained', 100]
    ] },
    { nome: 'Progress', itens: [
      ['dias_vivo', 'Days Survived', 'n', 'Days you have survived since your last death.'],
      ['dia', 'World Day', 'n', 'Current day of the world. Zombies get stronger over time and a horde comes every 7 days.'],
      ['zumbis', 'Zombies Killed', 'n', 'Zombies of every kind you have killed, including mutants.'],
      ['mobs', 'Mobs Killed', 'n', 'All creatures you have killed, including zombies and animals.'],
      ['mortes', 'Deaths', 'n', 'How many times you have died in this world.'],
      ['dano_causado', 'Damage Dealt', 'n', 'Total damage you have dealt, in health points. Two points are one heart.'],
      ['dano_sofrido', 'Damage Taken', 'n', 'Total damage you have taken, in health points. Two points are one heart.'],
      ['distancia', 'Distance Traveled', 't', 'Total distance on foot, swimming, climbing, falling, riding and flying.'],
      ['tempo', 'Time Played', 't', 'Real time you have played in this world.'],
      ['nivel', 'Experience Level', 'n', 'Your current level. Spend levels on enchanting and Apotheosis tables.'],
      ['tier', 'World Tier', 't', 'Tier of the world, from 1 to 6. Higher tiers give more luck and rarer loot.'],
      ['z_vida', 'Zombie Health Bonus', 'pi', 'Extra health of newly spawned zombies. It grows with the days and with your progress.'],
      ['z_dano', 'Zombie Damage Bonus', 'pi', 'Extra damage of newly spawned zombies. It grows with the days and with your progress.']
    ] }
  ]
}

// ---------- botão no inventário (só no cliente) ----------
// Estado num objeto do topo e funções de topo: const/let dentro do if (Platform.isClientEnvironment()) quebra no Rhino.
const EST_BOTAO = { tela: null, botao: null, livro: null, J: null, avisou: false }
const EST_BOTAO_LIVRO = 104 // x do botão do livro de receitas do vanilla (20x18, na mesma altura)

function estBotaoErro(onde, e) {
  if (EST_BOTAO.avisou) return
  EST_BOTAO.avisou = true
  console.error('Estatísticas: ' + onde + ': ' + e)
}

function estBotaoInit(event) {
  var tela = event.getScreen()
  var classe = String(tela.getClass().getName())
  if (classe != 'net.minecraft.client.gui.screens.inventory.InventoryScreen' && !/^top\.theillusivec4\.curios\..*CuriosScreen(V2)?$/.test(classe)) return
  try {
    if (EST_BOTAO.J == null) {
      EST_BOTAO.J = {
        ImageButton: Java.loadClass('net.minecraft.client.gui.components.ImageButton'),
        Tooltip: Java.loadClass('net.minecraft.client.gui.components.Tooltip'),
        RL: Java.loadClass('net.minecraft.resources.ResourceLocation')
      }
    }
    var J = EST_BOTAO.J
    var livro = null
    var lista = event.getListenersList()
    for (var i = 0; i < lista.size(); i++) {
      var w = lista.get(i)
      if (w instanceof J.ImageButton && w.getX() == tela.getGuiLeft() + EST_BOTAO_LIVRO && w.getWidth() == 20) livro = w
    }
    var b = new J.ImageButton(tela.getGuiLeft() + EST_BOTAO_LIVRO, tela.getGuiTop() + 61, 20, 18, 0, 0, 18,
      new J.RL('kubejs:textures/gui/estatisticas_icones.png'), 128, 64, () => { if (global.estatAbrir) global.estatAbrir() })
    b.setTooltip(J.Tooltip.create(Text.of(global.ESTATISTICAS.TITULO)))
    event.addListener(b)
    EST_BOTAO.tela = tela
    EST_BOTAO.botao = b
    EST_BOTAO.livro = livro
  } catch (e) {
    estBotaoErro('botão do inventário', e)
  }
}

// O botão fica no lugar do livro de receitas, que o pack esconde depois de montar a tela. Se um dia o livro voltar a
// aparecer, o botão vai para a direita dele e acompanha o inventário quando ele anda para o lado.
function estBotaoPosicao(event) {
  if (EST_BOTAO.botao == null || event.getScreen() != EST_BOTAO.tela) return
  try {
    var livro = EST_BOTAO.livro
    var temLivro = livro != null && livro.visible && EST_BOTAO.tela.children().contains(livro)
    EST_BOTAO.botao.setX(EST_BOTAO.tela.getGuiLeft() + EST_BOTAO_LIVRO + (temLivro ? 22 : 0))
  } catch (e) { estBotaoErro('posição do botão', e) }
}

// a tela aponta para o jogador e o mundo: guardada depois de fechar, segurava o mundo inteiro na memória ao sair dele
function estBotaoFecha(event) {
  if (EST_BOTAO.tela == null || event.getScreen() != EST_BOTAO.tela) return
  EST_BOTAO.tela = null
  EST_BOTAO.botao = null
  EST_BOTAO.livro = null
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Init$Post', event => estBotaoInit(event))
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Pre', event => estBotaoPosicao(event))
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Closing', event => estBotaoFecha(event))
}
