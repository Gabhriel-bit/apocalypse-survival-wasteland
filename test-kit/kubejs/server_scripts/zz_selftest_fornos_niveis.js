// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Os 9 fornos do Iron Furnaces fundindo de verdade (26.12.7.0).
//   /kubejs custom_command apoc_selftest_fornos_niveis     (o driver carrega antes -96..95)
// Cada minério (bruto, moído, pó e bloco) do vanilla, Create, IE, Mekanism e TFMG é fundido em cada nível de forno, e o
// lingote é comparado com o do forno comum e entre os mods (Almost Unified). No mesmo tempo mede quantos ticks cada nível
// leva por item, com e sem o augment Speed. Leva ~13 s. Saída: "SELFTEST OK n/n (fornos_niveis)".

const SN_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const SN_Caixa = Java.loadClass('net.minecraft.world.SimpleContainer')
const SN_NIVEIS = ['copper', 'iron', 'silver', 'gold', 'diamond', 'emerald', 'crystal', 'obsidian', 'netherite']
const SN_MODS = ['minecraft', 'create', 'immersiveengineering', 'mekanism', 'tfmg']
// têm de estar na lista achada pelo registro: bruto e pó de cada mod
const SN_MINIMO = ['minecraft:raw_iron', 'minecraft:raw_gold', 'minecraft:raw_copper', 'minecraft:iron_ore', 'create:raw_zinc', 'create:crushed_raw_iron',
  'create:crushed_raw_zinc', 'immersiveengineering:raw_silver', 'immersiveengineering:raw_aluminum', 'immersiveengineering:raw_nickel', 'immersiveengineering:dust_iron',
  'immersiveengineering:dust_silver', 'mekanism:raw_osmium', 'mekanism:raw_tin', 'mekanism:raw_lead', 'mekanism:raw_uranium', 'mekanism:dust_iron', 'mekanism:dust_osmium',
  'mekanism:dust_steel', 'tfmg:raw_lead', 'tfmg:raw_nickel', 'tfmg:raw_lithium', 'tfmg:crushed_raw_lithium']
const SN_X = -80, SN_Z = -80, SN_Y = 230, SN_LARG = 48 // fornos dos minérios: SN_LARG por fileira, uma fileira sim e uma não

function snBe(level, x, z) { return level.getBlockEntity(new SN_Pos(x, SN_Y, z)) }
function snPoe(level, x, z, nivel) {
  level.getBlock(x, SN_Y, z).set('ironfurnaces:' + nivel + '_furnace')
  return snBe(level, x, z)
}
function snItem(be, slot) {
  var st = be.getItem(slot)
  return st.isEmpty() ? 'vazio' : Number(st.getCount()) + ' ' + String(st.getId())
}
function snMetal(id) {
  return id.split(':')[1].replace(/^(deepslate_ore_|ore_|crushed_raw_|raw_|dust_)/, '').replace(/^(deepslate_|nether_)/, '').replace(/_(ore|dust)$/, '')
}
function snReceita(server, level, id) {
  var c = new SN_Caixa(1)
  c.setItem(0, Item.of(id))
  var o = server.getRecipeManager().getRecipeFor(ST_RecipeType.SMELTING, c, level)
  return o.isPresent() ? o.get() : null
}

ServerEvents.customCommand('apoc_selftest_fornos_niveis', event => {
  var server = event.server, level = server.overworld(), ra = server.registryAccess()
  var C = Java.loadClass('ironfurnaces.Config')
  stOk = 0; stFalha = 0; stLinhas = []
  var limpa = () => {
    server.runCommandSilent('fill -80 230 -80 -33 230 -17 minecraft:air')
    server.runCommandSilent('fill 0 230 0 31 230 7 minecraft:air')
    server.runCommandSilent('kill @e[type=item,x=-96,y=200,z=-96,dx=192,dy=60,dz=192]')
  }
  limpa()

  // ---- minérios: tudo o que o forno comum funde
  var minerios = [], semReceita = []
  ST_Items.ITEMS.getKeys().forEach(k => {
    var ns = String(k.getNamespace()), p = String(k.getPath()), id = ns + ':' + p
    if (SN_MODS.indexOf(ns) < 0 || !(/^(raw_|crushed_raw_|dust_|ore_|deepslate_ore_)|_(ore|dust)$/.test(p)) || /_block$/.test(p)) return
    var r = snReceita(server, level, id)
    if (r == null) { semReceita.push(id); return }
    var res = r.getResultItem(ra)
    minerios.push({ id: id, sai: Number(res.getCount()) + ' ' + String(ST_Items.ITEMS.getKey(res.getItem())) })
  })
  var ids = minerios.map(m => m.id)
  var faltou = SN_MINIMO.filter(i => ids.indexOf(i) < 0)
  stCheck('níveis: a lista tem bruto e pó do vanilla, Create, IE, Mekanism e TFMG (' + ids.length + ' itens)', faltou.length == 0, faltou.length ? 'faltou: ' + faltou.join(', ') : '')
  console.info('[SELFTEST] níveis: sem receita de fornalha: ' + semReceita.join(', '))
  var porMetal = {}
  minerios.forEach(m => { var t = snMetal(m.id), s = m.sai.split(' ')[1]; if (porMetal[t] == null) porMetal[t] = []; if (porMetal[t].indexOf(s) < 0) porMetal[t].push(s) })
  var metais = Object.keys(porMetal), misturados = metais.filter(t => porMetal[t].length > 1)
  stCheck('níveis: cada metal dá um lingote só, venha de que mod vier (' + metais.length + ' materiais)', misturados.length == 0, misturados.map(t => t + ' = ' + porMetal[t].join(' e ')).join('; '))
  console.info('[SELFTEST] níveis: ' + metais.map(t => t + '=' + porMetal[t].join('+')).join(', '))

  var fornos = []
  stTenta('níveis: montar os fornos', () => {
    SN_NIVEIS.forEach(n => minerios.forEach(m => {
      var i = fornos.length, x = SN_X + i % SN_LARG, z = SN_Z + Math.floor(i / SN_LARG) * 2
      var be = snPoe(level, x, z, n)
      be.setItem(0, Item.of(m.id)); be.setItem(1, Item.of('minecraft:coal'))
      fornos.push({ n: n, m: m, x: x, z: z })
    }))
    // velocidade: z=1 sem augment, z=3 com Speed
    SN_NIVEIS.forEach((n, i) => [1, 3].forEach(z => {
      var be = snPoe(level, 1 + i * 3, z, n)
      if (z == 3) be.setItem(4, Item.of('ironfurnaces:augment_speed'))
      be.setItem(0, Item.of('minecraft:raw_iron', 64)); be.setItem(1, Item.of('minecraft:coal', 64))
    }))
  })

  // foto de cada forno: itens prontos + ticks do item em andamento. Prontos x velocidade + andamento = tempo passado
  var foto = () => {
    var f = { t: Number(server.getTickCount()) }
    ;[1, 3].forEach(z => { f[z] = SN_NIVEIS.map((n, i) => {
      var be = snBe(level, 1 + i * 3, z), s = be.getItem(2)
      return { feitos: s.isEmpty() ? 0 : Number(s.getCount()), ticks: Number(be.saveWithoutMetadata().getInt('CookTime')) }
    }) })
    return f
  }
  var ini = null, meio = null
  server.scheduleInTicks(10, () => { ini = foto() })
  server.scheduleInTicks(110, () => { meio = foto() }) // o netherite com Speed acaba os 64 itens em ~130 ticks
  server.scheduleInTicks(240, () => {
    var fim = foto()
    SN_NIVEIS.forEach((n, i) => [1, 3].forEach(z => {
      var padrao = Number(C[n + 'FurnaceSpeed'].getDefault())
      var v = z == 3 ? Math.floor(padrao / 2) : padrao
      var b = v * 60 < 230 ? meio : fim
      var dt = b.t - ini.t, feitos = b[z][i].feitos - ini[z][i].feitos
      var andou = feitos * v + b[z][i].ticks - ini[z][i].ticks
      stCheck('níveis: ' + n + (z == 3 ? ' com Speed' : '') + ' funde em ' + v + ' ticks', feitos > 0 && Math.abs(andou - dt) <= 1, feitos + ' itens, ' + andou + ' ticks de fundição em ' + dt)
    }))
    SN_NIVEIS.forEach(n => {
      var meus = fornos.filter(f => f.n == n)
      var ruins = meus.filter(f => snItem(snBe(level, f.x, f.z), 2) != f.m.sai)
      stCheck('níveis: ' + n + ' funde os ' + meus.length + ' minérios, com o mesmo lingote do forno comum', meus.length > 0 && meus.length == minerios.length && ruins.length == 0,
        ruins.slice(0, 8).map(f => f.m.id + ' deu ' + snItem(snBe(level, f.x, f.z), 2) + ' (esperado ' + f.m.sai + ')').join('; '))
    })
    limpa()
    stResumo('fornos_niveis')
  })
})
