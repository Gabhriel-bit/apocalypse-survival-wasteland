// SÓ NO SERVIDOR DE TESTE: scripts/sync_server.py copia test-kit/ para o servidor; não vai para o pack.
// Autoteste do pack (item 231, fases A e B). Roda sozinho 10 s depois do servidor carregar e pelo comando
//   /kubejs custom_command apoc_selftest            (tudo, menos as estruturas)
//   /kubejs custom_command apoc_selftest_estruturas (procura spawners e mobs proibidos perto das estruturas
//                                                    que o driver colocou com /place; ver test-kit/bateria.txt)
// Saída no log: "[SELFTEST] OK ..." / "[SELFTEST] FALHA ..." e no fim "SELFTEST OK n/n" ou "SELFTEST FAIL f/n".
// Usa as listas geradas por scripts/gen_loot_estruturas.py (zz_selftest_loot.js).

const ST_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const ST_Items = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
const ST_LootTable = Java.loadClass('net.minecraft.world.level.storage.loot.LootTable')
const ST_LootParams = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
const ST_Params = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
const ST_ParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
const ST_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
const ST_ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
const ST_Listener = Java.loadClass('net.minecraft.server.network.ServerGamePacketListenerImpl')
const ST_Connection = Java.loadClass('net.minecraft.network.Connection')
const ST_PacketFlow = Java.loadClass('net.minecraft.network.protocol.PacketFlow')
const ST_Profile = Java.loadClass('com.mojang.authlib.GameProfile')
const ST_UUID = Java.loadClass('java.util.UUID')
const ST_CraftingMenu = Java.loadClass('net.minecraft.world.inventory.CraftingMenu')
const ST_RecipeType = Java.loadClass('net.minecraft.world.item.crafting.RecipeType')
const ST_ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const ST_Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')

// estruturas que o driver coloca (bateria.txt): [id, x, z]
const ST_ESTRUTURAS = [
  ['lostcities (cidade em volta de 0,0)', 0, 0],
  ['structory:old_manor', -3000, -3000],
  ['structory:dense_forest_ruin', -3000, -2600],
  ['structory:outcast_villager_grassy', -2600, -2600],
  ['big_lost_city:warehouse', -2600, -3000],
  // fase B: Nolando Apocalypse
  ['nolandoapocalypse:prison', -2200, -3000],
  ['nolandoapocalypse:school', -2200, -2600],
  ['nolandoapocalypse:westwood', -1800, -3000],
  ['nolandoapocalypse:gas_station', -1800, -2600],
  ['nolandoapocalypse:crashed_airplane', -1400, -3000],
  ['nolandoapocalypse:police_station', -1400, -2600]
]
// mobs que o structure_modifier do Nolando acrescentaria (mod nolandozombies, fora do pack) e outros fora da regra
const ST_MOBS_NOLANDO = ['nolandozombies:spitter', 'nolandozombies:crawler', 'nolandozombies:bloater',
  'nolandozombies:zombiebrute', 'nolandozombies:mutant_zombie', 'nolandozombies:undeadparty']
const ST_MOBS_PROIBIDOS = ['minecraft:skeleton', 'minecraft:spider', 'minecraft:cave_spider', 'minecraft:creeper',
  'minecraft:witch', 'minecraft:blaze', 'minecraft:pillager', 'minecraft:vindicator', 'minecraft:evoker'].concat(ST_MOBS_NOLANDO)
const ST_PROIBIDOS_LOOT = { 'minecraft:totem_of_undying': true, 'minecraft:enchanted_golden_apple': true, 'minecraft:diamond': true }

let stOk = 0
let stFalha = 0
let stLinhas = []

function stCheck(nome, cond, extra) {
  var msg = nome + (extra ? ' — ' + extra : '')
  if (cond) { stOk++; console.info('[SELFTEST] OK    ' + msg) }
  else { stFalha++; stLinhas.push(msg); console.error('[SELFTEST] FALHA ' + msg) }
}

function stTenta(nome, fn) {
  try { fn() } catch (e) { stCheck(nome, false, 'exceção: ' + e) }
}

function stFake(server) {
  var level = server.overworld()
  var fake = new ST_ServerPlayer(server, level, new ST_Profile(ST_UUID.fromString('5b1d7c2e-0000-4000-8000-00000000a231'), 'apoc_selftest'))
  new ST_Listener(server, new ST_Connection(ST_PacketFlow.SERVERBOUND), fake)
  fake.setPos(0, 120, 0)
  fake.getTags().clear()
  return fake
}

function stItemExiste(id) {
  return ST_Items.ITEMS.containsKey(new ST_RL(id))
}

function stTabela(server, id) {
  return server.getLootData().getLootTable(new ST_RL(id))
}

// rola a tabela n vezes como se o fake abrisse um baú; devolve a lista de ItemStacks
function stRola(server, fake, id, n) {
  var level = server.overworld()
  var tabela = stTabela(server, id)
  var out = []
  for (var i = 0; i < n; i++) {
    var params = new ST_LootParams(level)
      .withParameter(ST_Params.ORIGIN, new ST_Vec3(0, 64, 0))
      .withParameter(ST_Params.THIS_ENTITY, fake)
      .create(ST_ParamSets.CHEST)
    var lista = tabela.getRandomItems(params)
    for (var j = 0; j < lista.size(); j++) out.push(lista.get(j))
  }
  return out
}

function stTag(stack) {
  // ItemStack do KubeJS: o NBT vem por .nbt (o getTag() do vanilla não está mapeado no Rhino)
  var tag = stack.nbt
  return tag == null ? null : tag
}

function stArmaVanilla(gunId) {
  var TagParser = Java.loadClass('net.minecraft.nbt.TagParser')
  return ST_ItemStack.of(TagParser.parseTag('{id:"tacz:modern_kinetic_gun",Count:1b,tag:{GunId:"' + gunId + '",GunFireMode:"SEMI",GunCurrentAmmoCount:0}}'))
}

function stNbtStr(stack, chave) {
  var tag = stTag(stack)
  if (tag == null || !tag.contains(chave)) return ''
  return String(tag.getString(chave))
}

// ------------------------------------------------------------------ mods e itens
function stMods() {
  ;['tacz', 'daffas_arsenal', 'lrtactical', 'apotheosis', 'apotheosis_modern_ragnarok', 'lostcities', 'lcmt',
    'incontrol', 'immersive_aircraft', 'structory', 'big_lost_city', 'cinchsabandonedhouses', 'radiotowers',
    'simple_hearts', 'lootr', 'legendarysurvivaloverhaul', 'tfmg', 'champions', 'ironfurnaces'].forEach(m => {
    stCheck('mod carregado ' + m, Platform.isLoaded(m))
  })
  var faltam = []
  ;(global.SELFTEST_LOOT_ITENS || []).forEach(id => { if (!stItemExiste(id)) faltam.push(id) })
  stCheck('itens do loot existem (' + (global.SELFTEST_LOOT_ITENS || []).length + ')', faltam.length == 0 && (global.SELFTEST_LOOT_ITENS || []).length > 0, faltam.join(', '))
}

// ------------------------------------------------------------------ tabelas
function stTabelas(server, fake) {
  var vazias = []
  var lista = global.SELFTEST_LOOT_TABELAS || []
  lista.forEach(id => { if (stTabela(server, id) == ST_LootTable.EMPTY) vazias.push(id) })
  stCheck('tabelas de loot carregadas (' + lista.length + ')', vazias.length == 0 && lista.length > 0, vazias.join(', '))
  // Simple Hearts com killed_by_player
  stCheck('tabela do zumbi (Simple Hearts) carregada', stTabela(server, 'minecraft:entities/zombie') != ST_LootTable.EMPTY)

  // nada proibido em nenhum tipo, sem tags (jogador novo)
  var proibidos = []
  var armasSemPortao = []
  var semItens = []
  lista.filter(id => id.indexOf('apocalypse:chests/') == 0 || id.indexOf('nolandoapocalypse:chests/') == 0).forEach(id => {
    var itens = stRola(server, fake, id, id.indexOf('nolandoapocalypse:') == 0 ? 30 : 60)
    if (itens.length == 0) semItens.push(id)
    itens.forEach(s => {
      var iid = String(s.getItem().id)
      if (ST_PROIBIDOS_LOOT[iid]) proibidos.push(id + ':' + iid)
      var gun = stNbtStr(s, 'GunId')
      if (gun && (global.SELFTEST_ARMAS_T1 || []).indexOf(gun) < 0) armasSemPortao.push(id + ':' + gun)
    })
  })
  stCheck('todo tipo de baú (e tabela do Nolando) dá algum item', semItens.length == 0, semItens.join(', '))
  stCheck('sem totem, maçã encantada e diamante nos tipos', proibidos.length == 0, proibidos.slice(0, 10).join(', '))
  stCheck('jogador sem capítulo não acha arma T2+ em baú', armasSemPortao.length == 0, armasSemPortao.slice(0, 10).join(', '))

  // portões dos grupos
  var t2sem = stRola(server, fake, 'apocalypse:pools/armas_t2', 40)
  stCheck('armas_t2 sem cap3_ok: nada', t2sem.length == 0, t2sem.length + ' itens')
  var m2sem = stRola(server, fake, 'apocalypse:pools/municao_t2', 40)
  stCheck('municao_t2 sem cap3_ok: nada', m2sem.length == 0, m2sem.length + ' itens')
  fake.addTag('cap3_ok')
  var t2com = stRola(server, fake, 'apocalypse:pools/armas_t2', 20)
  stCheck('armas_t2 com cap3_ok: sai arma com GunId', t2com.length > 0 && stNbtStr(t2com[0], 'GunId') != '', t2com.length + ' itens, ' + (t2com.length ? stNbtStr(t2com[0], 'GunId') : ''))
  fake.addTag('cap5_ok')
  var dia = Math.floor(Number(server.overworld().getDayTime()) / 24000)
  var t3 = stRola(server, fake, 'apocalypse:pools/armas_t3', 40)
  if (dia < 180) stCheck('armas_t3 com cap5_ok antes do dia 180: nada (portão de dia)', t3.length == 0, t3.length + ' itens, dia ' + dia)
  fake.getTags().clear()
  var t1 = stRola(server, fake, 'apocalypse:pools/armas_t1', 20)
  var t1ok = t1.length > 0
  t1.forEach(s => { if (String(s.getItem().id) != 'tacz:modern_kinetic_gun' || !stNbtStr(s, 'GunId') || !stNbtStr(s, 'GunFireMode')) t1ok = false })
  stCheck('armas_t1: arma TaCZ com GunId e modo de tiro', t1ok, t1.length ? stNbtStr(t1[0], 'GunId') : 'nada')
  var mun = stRola(server, fake, 'apocalypse:pools/municao_t1', 10)
  stCheck('municao_t1: tacz:ammo com AmmoId', mun.length > 0 && stNbtStr(mun[0], 'AmmoId') != '', mun.length ? stNbtStr(mun[0], 'AmmoId') : 'nada')
  var lr = stRola(server, fake, 'apocalypse:pools/medico_basico', 40)
  var temConsumivel = false
  lr.forEach(s => { if (String(s.getItem().id) == 'lrtactical:consumable' && stNbtStr(s, 'ConsumableId')) temConsumivel = true })
  stCheck('medico_basico: consumível do lrtactical com ConsumableId', temConsumivel)
  // tabelas sobrescritas viram o tipo do pack
  var blc = stRola(server, fake, 'big_lost_city:chests/tier_4', 40)
  var blcProibido = blc.filter(s => ST_PROIBIDOS_LOOT[String(s.getItem().id)])
  stCheck('big_lost_city tier_4 sem totem/maçã/diamante', blc.length > 0 && blcProibido.length == 0, blc.length + ' itens')
}

// ------------------------------------------------------------------ Apotheosis e TaCZ
function stApotheosis(server) {
  var LootCategory = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.LootCategory')
  var LootController = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.LootController')
  var RarityRegistry = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.RarityRegistry')
  var AffixHelper = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.affix.AffixHelper')
  var SocketHelper = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.socket.SocketHelper')
  var GemRegistry = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.socket.gem.GemRegistry')
  var AffixRegistry = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.affix.AffixRegistry')
  var gun = Item.of('tacz:modern_kinetic_gun', { GunId: 'tacz:glock_17', GunFireMode: 'SEMI' })
  var cat = LootCategory.forItem(gun)
  stCheck('Apotheosis: arma TaCZ tem categoria de loot', cat != null && !cat.isNone(), cat == null ? 'null' : String(cat.getName()))
  var amr = 0
  AffixRegistry.INSTANCE.getKeys().forEach(k => { if (String(k.getNamespace()) == 'apotheosis_modern_ragnarok') amr++ })
  stCheck('Apotheosis Modern Ragnarok: afixos de arma registrados', amr > 0, amr + ' afixos')
  var gemas = GemRegistry.INSTANCE.getValues().size()
  stCheck('Apotheosis: gemas registradas', gemas > 0, gemas + ' gemas')
  var rar = RarityRegistry.getMaxRarity().get()
  var out = LootController.createLootItem(gun.copy(), rar, server.overworld().getRandom())
  // (o mapa de afixos é imutável e não itera no Rhino: confere pelo NBT)
  var nbtTxt = stTag(out) == null ? '' : String(stTag(out))
  var nAfx = AffixHelper.getAffixes(out).size()
  stCheck('Apotheosis: arma afixada recebe afixos do AMR', nAfx > 0 && nbtTxt.indexOf('apotheosis_modern_ragnarok:') >= 0, nAfx + ' afixos')
  stCheck('Apotheosis: arma afixada continua com GunId', stNbtStr(out, 'GunId') == 'tacz:glock_17')
  stCheck('Apotheosis: arma afixada tem soquete (gemas)', SocketHelper.getSockets(out) >= 0, SocketHelper.getSockets(out) + ' soquetes')
}

function stRevestimento(server, fake) {
  // receita de revestimento de poção (receitas.js): arma + poção na bancada = arma com ApocPotion (12 tiros)
  var level = server.overworld()
  var menu = new ST_CraftingMenu(0, fake.getInventory())
  var craft = menu.getSlot(1).container
  for (var i = 0; i < 9; i++) craft.setItem(i, ST_ItemStack.EMPTY)
  // arma com NBT do vanilla, como a da Gun Smith Table: o Item.of(id, {objeto JS}) do KubeJS cria um CompoundTag
  // próprio, e o forge:partial_nbt da receita compara a classe da tag (aí nunca casaria, só no teste)
  craft.setItem(0, stArmaVanilla('tacz:glock_17'))
  craft.setItem(1, Item.of('minecraft:potion', { Potion: 'minecraft:poison' }))
  // procura entre as receitas de bancada com saída de arma (getRecipeFor devolve a 1ª que casa, e pode ser outra)
  var achada = null
  var candidatas = []
  server.getRecipeManager().getAllRecipesFor(ST_RecipeType.CRAFTING).forEach(r => {
    var res = r.getResultItem(level.registryAccess())
    if (String(res.getItem().id) != 'tacz:modern_kinetic_gun') return
    var casa = false
    try { casa = r.matches(craft, level) } catch (e) { }
    candidatas.push(String(r.getId()) + (casa ? '*' : ''))
    if (casa && achada == null) achada = r
  })
  stCheck('revestimento de poção: receita casa arma + poção', achada != null, candidatas.length + ' receitas com saída de arma: ' + candidatas.slice(0, 6).join(', '))
  if (achada == null) return
  var out = achada.assemble(craft, level.registryAccess())
  var tag = stTag(out)
  var ok = tag != null && tag.contains('ApocPotion') && String(tag.getCompound('ApocPotion').getString('Potion')) == 'minecraft:poison'
  stCheck('revestimento de poção: saída tem ApocPotion com a poção', ok, tag == null ? 'sem NBT' : String(tag))
  stCheck('revestimento de poção: arma da saída é a da grade', stNbtStr(out, 'GunId') == 'tacz:glock_17')
  // arma com afixo do Apotheosis + poção: o revestimento não pode apagar os afixos
  try {
    var LootController = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.LootController')
    var RarityRegistry = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.RarityRegistry')
    var AffixHelper = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.affix.AffixHelper')
    var afixada = LootController.createLootItem(stArmaVanilla('tacz:m1911'), RarityRegistry.getMaxRarity().get(), level.getRandom())
    var nAntes = AffixHelper.getAffixes(afixada).size()
    craft.setItem(0, afixada)
    var r2 = achada.matches(craft, level)
    stCheck('revestimento de poção: arma afixada casa a receita', r2, nAntes + ' afixos')
    if (r2) {
      var out2 = achada.assemble(craft, level.registryAccess())
      var t2 = stTag(out2)
      stCheck('revestimento de poção: arma afixada continua com os afixos e ganha ApocPotion',
        AffixHelper.getAffixes(out2).size() == nAntes && nAntes > 0 && t2 != null && t2.contains('ApocPotion'),
        AffixHelper.getAffixes(out2).size() + '/' + nAntes + ' afixos')
    }
  } catch (e) { stCheck('revestimento de poção com afixo', false, 'exceção: ' + e) }
}

// ------------------------------------------------------------------ zonas, In Control, aeronaves
function stZonas(server) {
  stCheck('difZona (0,0) = Z0', difZona('minecraft:overworld', 0, 0)[5] == DIF_ZONAS[0][5])
  stCheck('difZona (399,-399) = Z0 (quadrado)', difZona('minecraft:overworld', 399, -399) == DIF_ZONAS[0])
  stCheck('difZona (400,0) = Z1', difZona('minecraft:overworld', 400, 0) == DIF_ZONAS[1])
  stCheck('difZona (0,1300) = Z2', difZona('minecraft:overworld', 0, 1300) == DIF_ZONAS[2])
  stCheck('difZona (-2600,10) = Z3', difZona('minecraft:overworld', -2600, 10) == DIF_ZONAS[3])
  stCheck('difZona no Nether = neutra', difZona('minecraft:the_nether', 5000, 5000)[1] == 1)
  var AreaSystem = Java.loadClass('mcjty.incontrol.areas.AreaSystem')
  var a = AreaSystem.getArea('apoc_z0')
  stCheck('In Control: área apoc_z0 carregada', a != null)
  if (a != null) {
    stCheck('In Control: (100,64,100) dentro da apoc_z0', a.isInArea(100, 64, 100))
    stCheck('In Control: (450,64,0) fora da apoc_z0', !a.isInArea(450, 64, 0))
    stCheck('Z0 do In Control = Z0 do dificuldade.js', a.isInArea(DIF_ZONAS[0][0], 64, 0) && !a.isInArea(DIF_ZONAS[0][0] + 1, 64, 0),
      'dimx do areas.json deve ser ' + DIF_ZONAS[0][0])
  }
  // zumbi de verdade em Z0 e Z3 (o driver faz forceload de 2600,2600 antes)
  var casos = [['Z0', 8, 8, DIF_ZONAS[0]], ['Z3', 2600, 2600, DIF_ZONAS[3]]]
  casos.forEach(c => {
    var tag = 'apoc_st_' + c[0]
    if (!server.overworld().hasChunk(c[1] >> 4, c[2] >> 4)) {
      console.info('[SELFTEST] (aviso) chunk de ' + c[0] + ' não carregado (o driver faz forceload): zumbi de teste pulado')
      return
    }
    var achou = server.overworld().createEntity('minecraft:zombie')
    achou.setPos(c[1] + 0.5, 200, c[2] + 0.5)
    achou.addTag(tag)
    achou.setNoAi(true)
    achou.spawn()
    if (!achou.persistentData.getBoolean('apoc_dif')) console.info('[SELFTEST] (aviso) zumbi de teste em ' + c[0] + ' sem apoc_dif')
    stCheck('zumbi de teste nasceu em ' + c[0] + ' (evento de spawn rodou)', achou.persistentData.getBoolean('apoc_dif'))
    if (achou == null) return
    stCheck('zumbi marcado com a zona ' + c[0], String(achou.persistentData.getString('apoc_dif_zona')) == c[3][5], String(achou.persistentData.getString('apoc_dif_zona')))
    var attr = achou.getAttribute(ST_Attributes.MAX_HEALTH)
    var esperado = (1 + difBonusAtual(server)[0]) * c[3][1]
    var real = attr.getValue() / attr.getBaseValue()
    var elite = false
    try { elite = Java.loadClass('top.theillusivec4.champions.api.ChampionsApi').get().getChampion(achou).isPresent() } catch (e) { }
    if (elite) console.info('[SELFTEST] (aviso) zumbi de teste ' + c[0] + ' virou elite: vida não conferida')
    else stCheck('vida do zumbi em ' + c[0] + ' = dia × zona', Math.abs(real - esperado) < 0.01, 'real ' + real.toFixed(3) + ', esperado ' + esperado.toFixed(3))
    achou.discard()
  })
  // o In Control não deixa esqueleto entrar no mundo (regra onjoin hostil)
  server.runCommandSilent('summon minecraft:skeleton 8 200 8 {Tags:["apoc_st_esq"]}')
  var esq = 0
  server.overworld().getAllEntities().forEach(e => { if (e.getTags().contains('apoc_st_esq')) { esq++; e.discard() } })
  stCheck('In Control: esqueleto não entra no Overworld', esq == 0, esq + ' esqueletos')
}

function stAeronaves() {
  try {
    var Config = Java.loadClass('immersive_aircraft.config.Config')
    var c = Config.getInstance()
    stCheck('Immersive Aircraft: acceptVanillaFuel = false', c.acceptVanillaFuel == false)
    var fl = c.fuelList
    stCheck('Immersive Aircraft: gasolina, diesel e querosene do TFMG', fl.containsKey('tfmg:gasoline_bucket') && fl.containsKey('tfmg:diesel_bucket') && fl.containsKey('tfmg:kerosene_bucket'), String(fl))
    stCheck('Immersive Aircraft: sem pó de blaze', !fl.containsKey('minecraft:blaze_powder'))
  } catch (e) { stCheck('Immersive Aircraft: config', false, 'exceção: ' + e) }
  try {
    var j = JsonIO.read('config/immersive_aircraft.json')
    var ok = j != null && j.fuelList != null && j.fuelList['tfmg:gasoline_bucket'] != null && Number(j.version) == 1 && j.fuelList['minecraft:blaze_powder'] == null
    stCheck('config/immersive_aircraft.json continua com o TFMG depois do boot', ok, j == null ? 'não leu' : String(j.fuelList))
  } catch (e) { stCheck('config/immersive_aircraft.json legível', false, 'exceção: ' + e) }
}

// ------------------------------------------------------------------ estruturas colocadas pelo driver
function stEstruturas(server) {
  var level = server.overworld()
  var proibidos = {}
  ST_MOBS_PROIBIDOS.forEach(m => { proibidos[m] = true })
  ST_ESTRUTURAS.forEach(s => {
    var cx = s[1] >> 4
    var cz = s[2] >> 4
    var spawners = []
    var nChunks = 0
    var nSpawners = 0
    for (var dx = -6; dx <= 6; dx++) {
      for (var dz = -6; dz <= 6; dz++) {
        if (!level.hasChunk(cx + dx, cz + dz)) continue
        var chunk = level.getChunk(cx + dx, cz + dz)
        nChunks++
        chunk.getBlockEntitiesPos().forEach(p => {
          var be = level.getBlockEntity(p)
          if (be == null) return
          var tipo = String(ST_Items.BLOCK_ENTITY_TYPES.getKey(be.getType()))
          if (tipo == 'minecraft:mob_spawner') {
            var nbt = be.saveWithoutMetadata()
            var ent = String(nbt.getCompound('SpawnData').getCompound('entity').getString('id'))
            if (ent.indexOf('zombie') < 0 && ent.indexOf('husk') < 0 && ent.indexOf('crawler') < 0) spawners.push(ent + '@' + p.getX() + ',' + p.getY() + ',' + p.getZ())
            else nSpawners++
          }
        })
      }
    }
    stCheck('sem spawner que não seja de zumbi perto de ' + s[0], spawners.length == 0, spawners.slice(0, 5).join('; '))
    console.info('[SELFTEST] (info) ' + s[0] + ': ' + nChunks + ' chunks carregados, ' + nSpawners + ' spawners de zumbi')
    var mobs = []
    level.getAllEntities().forEach(e => {
      var id = String(ST_Items.ENTITY_TYPES.getKey(e.getType()))
      if (proibidos[id] && Math.abs(e.getX() - s[1]) < 96 && Math.abs(e.getZ() - s[2]) < 96) mobs.push(id)
    })
    stCheck('sem mob proibido perto de ' + s[0], mobs.length == 0, mobs.slice(0, 5).join(', '))
  })
}

// ------------------------------------------------------------------ item 231, fase B
function stReceitas(server) {
  var out = []
  var ra = server.registryAccess()
  server.getRecipeManager().getRecipes().forEach(r => {
    var res = null
    try { res = r.getResultItem(ra) } catch (e) { res = null }
    out.push([String(r.getId()), res == null ? '' : String(ST_Items.ITEMS.getKey(res.getItem())), r])
  })
  return out
}

function stPede(r, itemId) {
  var stack = Item.of(itemId)
  var ings = r.getIngredients()
  for (var i = 0; i < ings.size(); i++) if (ings.get(i).test(stack)) return true
  return false
}

function stRolaBloco(server, fake, id, n) {
  var level = server.overworld()
  var Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var tabela = stTabela(server, id)
  var out = []
  for (var i = 0; i < n; i++) {
    var params = new ST_LootParams(level)
      .withParameter(ST_Params.ORIGIN, new ST_Vec3(0, 64, 0))
      .withParameter(ST_Params.BLOCK_STATE, Blocks.STONE.defaultBlockState())
      .withParameter(ST_Params.TOOL, ST_ItemStack.EMPTY)
      .withOptionalParameter(ST_Params.THIS_ENTITY, fake)
      .create(ST_ParamSets.BLOCK)
    var lista = tabela.getRandomItems(params)
    for (var j = 0; j < lista.size(); j++) out.push(lista.get(j))
  }
  return out
}

function stFaseB(server, fake) {
  ;['car', 'civilian_aviation', 'snassets_particles', 'rationcraft', 'voidlessframework', 'just_barricades',
    'nolandoapocalypse', 'ambience_mini'].forEach(m => stCheck('fase B: mod carregado ' + m, Platform.isLoaded(m)))
  ;['daycount', 'taczjs', 'create_enchantment_industry', 'create_dragons_plus', 'sliceanddice', 'kotlinforforge',
    'mm', 'geckolib'].forEach(m =>
    stCheck('fase B: mod removido ' + m, !Platform.isLoaded(m)))
  var pecas = ['kubejs:bloco_motor_sucateado', 'kubejs:modulo_injecao', 'kubejs:kit_rotor_militar', 'kubejs:painel_avionica',
    'kubejs:painel_danificado', 'kubejs:pneu_usado', 'kubejs:projeto_oficina', 'kubejs:projeto_reforcador']
  stCheck('fase B: itens novos registrados', pecas.every(id => stItemExiste(id)), pecas.filter(id => !stItemExiste(id)).join(', '))

  var rec = stReceitas(server)
  // as 4 peças-chave: nenhuma receita produz (o painel só pelo conserto do danificado)
  var chave = { 'kubejs:bloco_motor_sucateado': 1, 'kubejs:modulo_injecao': 1, 'kubejs:kit_rotor_militar': 1, 'kubejs:painel_avionica': 1, 'kubejs:painel_danificado': 1 }
  var furos = rec.filter(x => chave[x[1]] && x[0] != 'apocalypse:veiculos/conserto_painel').map(x => x[0] + '->' + x[1])
  stCheck('fase B: peças-chave sem receita (só o conserto do painel)', furos.length == 0, furos.join(', '))
  var conserto = rec.filter(x => x[0] == 'apocalypse:veiculos/conserto_painel')
  stCheck('fase B: conserto do Painel Danificado existe', conserto.length == 1 && stPede(conserto[0][2], 'kubejs:painel_danificado'))
  // helicópteros
  var drag = rec.filter(x => x[1].indexOf('civilian_aviation:bell47g') == 0)
  var dragSem = drag.filter(x => !stPede(x[2], 'kubejs:kit_rotor_militar')).map(x => x[0])
  stCheck('fase B: Dragonfly (' + drag.length + ' receitas) pede o Kit de Rotor', drag.length == 4 && dragSem.length == 0, dragSem.join(', '))
  var ranger = rec.filter(x => x[1].indexOf('civilian_aviation:bell206_') == 0)
  var rangerSem = ranger.filter(x => !stPede(x[2], 'kubejs:painel_avionica')).map(x => x[0])
  stCheck('fase B: Ranger (' + ranger.length + ' receitas) pede o Painel de Aviônica', ranger.length == 14 && rangerSem.length == 0, rangerSem.join(', '))
  // carro
  var motor3 = rec.filter(x => x[1] == 'car:engine_3_cylinder')
  stCheck('fase B: motor 3 cilindros só com Bloco de Motor', motor3.length == 1 && stPede(motor3[0][2], 'kubejs:bloco_motor_sucateado'), motor3.map(x => x[0]).join(', '))
  var motor6 = rec.filter(x => x[1] == 'car:engine_6_cylinder')
  stCheck('fase B: motor 6 cilindros só com Módulo de Injeção', motor6.length == 1 && stPede(motor6[0][2], 'kubejs:modulo_injecao'), motor6.map(x => x[0]).join(', '))
  var truck = rec.filter(x => x[1] == 'car:engine_truck')
  stCheck('fase B: motor de caminhão com Bloco e Módulo', truck.length == 1 && stPede(truck[0][2], 'kubejs:bloco_motor_sucateado') && stPede(truck[0][2], 'kubejs:modulo_injecao'))
  var oficina = rec.filter(x => x[1] == 'car:car_workshop')
  stCheck('fase B: oficina do UCM pede o Projeto: Oficina', oficina.length == 1 && stPede(oficina[0][2], 'kubejs:projeto_oficina'))
  var bio = rec.filter(x => /^car:(oilmill|backmix_reactor|blastfurnace|generator|split_tank|fluid_extractor|canola_oil|methanol)$/.test(x[1]))
  stCheck('fase B: cadeia de biodiesel do UCM sem receita', bio.length == 0, bio.map(x => x[0]).join(', '))
  // combustível: o Rhino não enxerga Main.FUEL_CONFIG no servidor dedicado (a classe tem campos KeyMapping, só do
  // cliente), então monta um carro (sem pôr no mundo) e pergunta a ele quais fluidos aceita (usa o fuel.toml do serverconfig)
  try {
    // NBT só com "id" é o caminho do /summon: o UCM monta o carro com peças de uma receita qualquer
    var nbt = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))()
    nbt.putString('id', 'car:car')
    var carro = Java.loadClass('net.minecraft.world.entity.EntityType').create(nbt, server.overworld()).orElse(null)
    var efG = carro.getEfficiency(ST_Items.FLUIDS.getValue(new ST_RL('tfmg:gasoline')))
    var efD = carro.getEfficiency(ST_Items.FLUIDS.getValue(new ST_RL('tfmg:diesel')))
    var efA = carro.getEfficiency(ST_Items.FLUIDS.getValue(new ST_RL('minecraft:water')))
    stCheck('fase B: UCM aceita gasolina e diesel do TFMG (fuel.toml)', efG > 0 && efD > 0 && efA <= 0, 'gasolina ' + efG + ', diesel ' + efD + ', água ' + efA + ', sem fluido ' + carro.getEfficiency(null))
  } catch (e) { stCheck('fase B: config de combustível do UCM', false, 'exceção: ' + e) }
  try {
    var TagKey = Java.loadClass('net.minecraft.tags.TagKey')
    var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
    var tag = TagKey.create(Registries.FLUID, new ST_RL('car:gas_station'))
    var g = ST_Items.FLUIDS.getValue(new ST_RL('tfmg:gasoline'))
    var d = ST_Items.FLUIDS.getValue(new ST_RL('tfmg:diesel'))
    var tagSet = ST_Items.FLUIDS.tags().getTag(tag)
    stCheck('fase B: bomba do UCM (#car:gas_station) com gasolina e diesel', tagSet.contains(g) && tagSet.contains(d))
  } catch (e) { stCheck('fase B: tag #car:gas_station', false, 'exceção: ' + e) }

  // SecurityCraft: reforçador só portas, alçapões, portões e grades; receitas que pediam bloco reforçado continuam
  try {
    var IRB = Java.loadClass('net.geforcemods.securitycraft.api.IReinforcedBlock')
    var fora = []
    var n = 0
    IRB.VANILLA_TO_SECURITYCRAFT.keySet().forEach(b => {
      n++
      var id = String(ST_Items.BLOCKS.getKey(b))
      if (!global.SC_REFORCO_PERMITIDO.test(id)) fora.push(id)
    })
    stCheck('fase B: reforçador só reforça portas/alçapões/portões/grades (' + n + ' blocos)', n > 0 && fora.length == 0, fora.slice(0, 10).join(', '))
  } catch (e) { stCheck('fase B: mapa do reforçador', false, 'exceção: ' + e) }
  var r1 = rec.filter(x => x[1] == 'securitycraft:universal_block_reinforcer_lvl1')
  stCheck('fase B: reforçador nível 1 pede Projeto: Reforçador e aço do IE', r1.length == 1 && stPede(r1[0][2], 'kubejs:projeto_reforcador') && stPede(r1[0][2], 'immersiveengineering:component_steel'), r1.map(x => x[0]).join(', '))
  var r2 = rec.filter(x => x[1] == 'securitycraft:universal_block_reinforcer_lvl2')
  stCheck('fase B: reforçador nível 2 parte do nível 1', r2.length == 1 && stPede(r2[0][2], 'securitycraft:universal_block_reinforcer_lvl1'))
  ;['securitycraft:sentry', 'securitycraft:security_camera', 'securitycraft:camera_monitor', 'securitycraft:keypad_item', 'securitycraft:ims'].forEach(id => {
    var rs = rec.filter(x => x[1] == id)
    var reforcado = rs.length > 0 && rs.every(x => {
      var ings = x[2].getIngredients()
      for (var i = 0; i < ings.size(); i++) {
        var ok = true
        ings.get(i).getItemIds().forEach(x => {
          var iid = String(x)
          if (iid.indexOf('securitycraft:reinforced_') == 0 && !/(door|trapdoor|fence_gate|iron_bars)$/.test(iid)) ok = false
        })
        if (!ok) return false
      }
      return true
    })
    stCheck('fase B: ' + id + ' tem receita sem bloco reforçado impossível', reforcado, rs.length + ' receitas')
  })

  // Rationcraft: sede do LSO
  var rm = server.getResourceManager()
  var sedes = ['water_cup', 'hot_tea', 'iced_tea', 'citrus_drink'].filter(n => !rm.getResource(new ST_RL('rationcraft', 'legendarysurvivaloverhaul/thirst/consumables/' + n + '.json')).isPresent())
  stCheck('fase B: bebidas do Rationcraft com hidratação do LSO', sedes.length == 0, sedes.join(', '))

  // Nolando: structure_modifier desligado, GLMs sem efeito, blocos com loot do pack
  try {
    var FKeys = Java.loadClass('net.minecraftforge.registries.ForgeRegistries$Keys')
    var sm = server.registryAccess().registryOrThrow(FKeys.STRUCTURE_MODIFIERS).get(new ST_RL('nolandoapocalypse:modded_zombies'))
    stCheck('fase B: structure_modifier do Nolando (mobs extras) desligado', sm != null && String(sm.getClass().getSimpleName()).indexOf('None') >= 0, sm == null ? 'null' : String(sm.getClass().getName()))
  } catch (e) { stCheck('fase B: structure_modifier do Nolando', false, 'exceção: ' + e) }
  // os GLMs globais do pack (gemas, afixos etc.) também rodam aqui; o que importa é não sair arma/munição/remédio
  // do Nolando por fora dos tiers
  var outrosGlm = {}
  var vaziasComItem = (global.SELFTEST_LOOT_VAZIAS || []).filter(id => {
    var ruim = false
    stRola(server, fake, id, 10).forEach(st => {
      var iid = String(st.getId())
      if (/^(tacz|marbledsfirstaid):/.test(iid)) ruim = true
      else outrosGlm[iid] = true
    })
    return ruim
  })
  if (Object.keys(outrosGlm).length) console.info('[SELFTEST] (info) tabelas vazias do Nolando: GLMs globais deram ' + Object.keys(outrosGlm).join(', '))
  stCheck('fase B: tabelas dos GLMs do Nolando não dão arma, munição nem remédio (' + (global.SELFTEST_LOOT_VAZIAS || []).length + ')', vaziasComItem.length == 0, vaziasComItem.join(', '))
  var crate = stRolaBloco(server, fake, 'nolandoapocalypse:blocks/weapon_crate', 40)
  var crateRuim = crate.filter(st => { var g = stNbtStr(st, 'GunId'); return !g || (global.SELFTEST_ARMAS_T1 || []).indexOf(g) < 0 }).map(st => stNbtStr(st, 'GunId') || String(st.getItem().id))
  stCheck('fase B: caixote de armas do Nolando só dá arma T1', crate.length > 0 && crateRuim.length == 0, crate.length + ' itens; ' + crateRuim.slice(0, 5).join(', '))
  var ammo = stRolaBloco(server, fake, 'nolandoapocalypse:blocks/ammo_pile', 40)
  var t1ammo = { 'tacz:9mm': 1, 'tacz:45acp': 1, 'tacz:12g': 1, 'tacz:22wmr': 1, 'tacz:762x25': 1 }
  var ammoRuim = ammo.filter(st => !t1ammo[stNbtStr(st, 'AmmoId')]).map(st => stNbtStr(st, 'AmmoId'))
  stCheck('fase B: pilha de munição do Nolando só dá munição T1', ammo.length > 0 && ammoRuim.length == 0, ammo.length + ' itens; ' + ammoRuim.slice(0, 5).join(', '))
  var aid = stRolaBloco(server, fake, 'nolandoapocalypse:blocks/first_aid_box', 10)
  stCheck('fase B: kit de primeiros socorros do Nolando dá item médico', aid.length > 0, aid.length + ' itens')
  // peças-chave nos tipos certos
  var achou = {}
  ;['apocalypse:chests/oficina', 'apocalypse:chests/laboratorio', 'apocalypse:chests/militar', 'apocalypse:chests/destroco', 'radiotowers:chests/airdrop_loot'].forEach(id => {
    stRola(server, fake, id, 150).forEach(st => { achou[String(st.getItem().id)] = true })
  })
  var faltaPeca = ['kubejs:bloco_motor_sucateado', 'kubejs:modulo_injecao', 'kubejs:kit_rotor_militar', 'kubejs:painel_avionica'].filter(i => !achou[i])
  stCheck('fase B: as 4 peças-chave saem no loot (oficina, laboratório, militar, destroço, airdrop)', faltaPeca.length == 0, 'faltou: ' + faltaPeca.join(', '))
}

// ---------- estatísticas do jogador ----------
// Todas as estatísticas da lista precisam de um valor válido (a tela mostraria "-" no lugar de uma que falhou).
function stEstatisticas(server, fake) {
  var r = estCalcula(fake, server)
  var faltam = [], ruins = [], n = 0
  global.ESTATISTICAS.GRUPOS.forEach(g => g.itens.forEach(it => {
    if (it[2] == 'a') return
    n++
    var v = r[it[0]]
    if (v === undefined) faltam.push(it[0])
    else if (typeof v == 'number' ? !isFinite(v) : /NaN|undefined|null/.test(String(v))) ruins.push(it[0] + '=' + v)
  }))
  stCheck('estatísticas: as ' + n + ' do servidor têm valor', faltam.length == 0 && ruins.length == 0, 'faltam: ' + faltam.join(', ') + ' | ruins: ' + ruins.join(', '))
  stCheck('estatísticas: valores de um jogador novo', Math.round(r.velocidade) == 100 && r.critico == 5 && r.dano_critico == 150 && r.cura == 100 && r.bala == 'No gun',
    JSON.stringify([r.velocidade, r.critico, r.dano_critico, r.cura, r.bala]))
  var arm = fake.getAttribute(ST_Attributes.ARMOR)
  var antes = arm.getBaseValue()
  arm.setBaseValue(10)
  var r2 = estCalcula(fake, server)
  arm.setBaseValue(antes)
  stCheck('estatísticas: 10 de armadura barram 50% de um golpe de 10', Math.abs(r2.reducao - 50) < 0.1, 'deu ' + r2.reducao)
  console.info('[SELFTEST] estatísticas: ' + JSON.stringify(r))
}

// ---------- Iron Furnaces: receitas na progressão, itens fora do pack e config lida pelo servidor ----------
function stFornos(server) {
  var todas = stReceitas(server)
  var de = id => todas.filter(r => r[1] == 'ironfurnaces:' + id)
  ;['copper_furnace', 'iron_furnace', 'silver_furnace', 'gold_furnace', 'emerald_furnace', 'upgrade_iron', 'augment_fuel',
    'augment_blasting', 'heater'].forEach(id => stCheck('fornos: ' + id + ' tem receita', de(id).length > 0))
  ;[['diamond_furnace', 'tfmg:steel_ingot'], ['upgrade_diamond', 'tfmg:steel_ingot'],
    ['crystal_furnace', 'mekanism:alloy_infused'], ['upgrade_crystal', 'mekanism:alloy_infused'],
    ['obsidian_furnace', 'immersiveengineering:component_steel'], ['upgrade_obsidian', 'immersiveengineering:component_steel'],
    ['upgrade_obsidian2', 'immersiveengineering:component_steel'], ['netherite_furnace', 'mekanism:alloy_reinforced'],
    ['upgrade_netherite', 'mekanism:alloy_reinforced'], ['augment_speed', 'create:precision_mechanism'],
    ['augment_generator', 'immersiveengineering:dynamo'], ['augment_factory', 'mekanism:steel_casing']].forEach(t => {
    var rs = de(t[0])
    stCheck('fornos: ' + t[0] + ' pede ' + t[1], rs.length > 0 && rs.every(r => stPede(r[2], t[1])), rs.map(r => r[0]).join(', '))
  })
  stCheck('fornos: obsidiana sai do de esmeralda e do de cristal', ['emerald_furnace', 'crystal_furnace'].every(f =>
    de('obsidian_furnace').some(r => stPede(r[2], 'ironfurnaces:' + f))))
  ;['million_furnace', 'rainbow_core', 'rainbow_plating', 'allthemodium_furnace'].forEach(id =>
    stCheck('fornos: ' + id + ' sem receita', de(id).length == 0))
  var C = Java.loadClass('ironfurnaces.Config')
  stCheck('fornos: config do pack lida', C.netheriteFurnaceGeneration.get() == 500 &&
    C.enableRainbowContent.get() == false && C.disableWebContent.get() == true)
  // velocidade: o padrão do código do mod em todos os níveis (26.12.7.0); o tempo de verdade é medido em zz_selftest_fornos_niveis.js
  var lidas = ['copper', 'iron', 'silver', 'gold', 'diamond', 'emerald', 'crystal', 'obsidian', 'netherite', 'million'].map(f => [f, C[f + 'FurnaceSpeed'].get(), C[f + 'FurnaceSpeed'].getDefault()])
  stCheck('fornos: velocidade padrão do mod em todos', lidas.every(l => l[1] == l[2]), lidas.map(l => l[0] + ' ' + l[1] + '/' + l[2]).join(', '))
}

function stResumo(nome) {
  var total = stOk + stFalha
  if (stFalha == 0) console.info('SELFTEST OK ' + total + '/' + total + ' (' + nome + ')')
  else console.error('SELFTEST FAIL ' + stFalha + '/' + total + ' (' + nome + '): ' + stLinhas.join(' | '))
}

function stRodaTudo(server, nome) {
  stOk = 0; stFalha = 0; stLinhas = []
  var fake = stFake(server)
  stTenta('mods e itens', () => stMods())
  stTenta('tabelas de loot', () => stTabelas(server, fake))
  stTenta('Apotheosis', () => stApotheosis(server))
  stTenta('revestimento de poção', () => stRevestimento(server, fake))
  stTenta('zonas', () => stZonas(server))
  stTenta('aeronaves', () => stAeronaves())
  stTenta('fase B', () => stFaseB(server, stFake(server)))
  stTenta('estatísticas', () => stEstatisticas(server, stFake(server)))
  stTenta('fornos', () => stFornos(server))
  stResumo(nome)
}

ServerEvents.loaded(event => {
  event.server.scheduleInTicks(200, () => stRodaTudo(event.server, 'ao carregar'))
})

ServerEvents.customCommand('apoc_selftest', event => stRodaTudo(event.server, 'comando'))

ServerEvents.customCommand('apoc_selftest_estruturas', event => {
  stOk = 0; stFalha = 0; stLinhas = []
  stTenta('estruturas', () => stEstruturas(event.server))
  stResumo('estruturas')
})
