// Apocalypse Survival - recarga da Ammo Box do TaCZ na bancada (2x2 do inventário ou mesa 3x3), 26.12.5.0.
// Ammo Box (ferro, ouro ou diamante; criativa não) + 1 a 8 pilhas de tacz:ammo do mesmo calibre → a mesma box
// com o AmmoCount somado (Level, cor e o resto da NBT ficam). Box vazia recebe o calibre das balas.
// Capacidade = pilha do calibre × AmmoBoxStackSize (TaCZ, 3) × (nível + 1). O que passa da capacidade fica no slot:
// a ação "kubejs:ammo_box_recarga" ajusta as pilhas de bala antes de o vanilla tirar 1 de cada slot.
// Só funciona na mesa de trabalho e no 2x2 do inventário (outros menus de crafting: a receita não dá resultado).
// Documentação: docs/AMMO_REFILL.md. Testes: test/server/kubejs/server_scripts/zz_teste_ammo_refill.js.

const ABR_TimelessAPI = Java.loadClass('com.tacz.guns.api.TimelessAPI')
const ABR_SyncConfig = Java.loadClass('com.tacz.guns.config.sync.SyncConfig')
const ABR_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const ABR_CraftingMenu = Java.loadClass('net.minecraft.world.inventory.CraftingMenu')
const ABR_InventoryMenu = Java.loadClass('net.minecraft.world.inventory.InventoryMenu')
const ABR_ACAO = 'kubejs:ammo_box_recarga'
const ABR_MAX_PILHAS = 8
const ABR_VAZIO = 'tacz:empty'

// ---------- utilidades de munição do TaCZ (também usadas pelo Ammo Refill Card, ammo_refill.js) ----------

// Calibre de um item tacz:ammo ou tacz:ammo_box ('' = sem calibre / box vazia).
function abrCalibre(stack) {
  if (!stack || stack.isEmpty()) return ''
  let tag = stack.getNbt()
  if (!tag || !tag.contains('AmmoId')) return ''
  let id = String(tag.getString('AmmoId'))
  return id === '' || id === ABR_VAZIO ? '' : id
}

// Pilha do calibre (60 no 9 mm...) ou 0 se o calibre não existe.
function abrPilha(calibre) {
  if (!calibre) return 0
  try {
    let opt = ABR_TimelessAPI.getCommonAmmoIndex(new ABR_RL(calibre))
    return opt.isPresent() ? Number(opt.get().getStackSize()) : 0
  } catch (e) {
    return 0
  }
}

function abrBoxCriativa(box) {
  let tag = box.getNbt()
  return !!tag && (tag.getBoolean('Creative') || tag.getBoolean('AllTypeCreative'))
}

function abrNivel(box) {
  let tag = box.getNbt()
  return tag && tag.contains('Level') ? Math.max(0, Number(tag.getInt('Level'))) : 0
}

function abrBalasNaBox(box) {
  let tag = box.getNbt()
  return tag && tag.contains('AmmoCount') ? Math.max(0, Number(tag.getInt('AmmoCount'))) : 0
}

// Capacidade da box para o calibre (a mesma conta do TaCZ em AmmoBoxItem).
function abrCapacidade(box, calibre) {
  let pilha = abrPilha(calibre)
  if (pilha <= 0) return 0
  return pilha * Number(ABR_SyncConfig.AMMO_BOX_STACK_SIZE.get()) * (abrNivel(box) + 1)
}

// Nova box (cópia) com o calibre e as balas.
function abrBoxCom(box, calibre, balas) {
  let nova = box.copy()
  nova.setCount(1)
  let tag = nova.getOrCreateTag()
  tag.putString('AmmoId', calibre)
  tag.putInt('AmmoCount', balas)
  return nova
}

// ---------- plano da receita ----------

// get(i) → ItemStack do slot i, n = número de slots. Retorna null se a receita não vale, ou
// { boxIdx, calibre, antes, depois, tirar: {slot: balas}, slots: [slots com bala em ordem], resultado }.
function abrPlano(get, n) {
  let box = null
  let boxIdx = -1
  let balas = []
  let calibre = ''
  for (let i = 0; i < n; i++) {
    let s = get(i)
    if (!s || s.isEmpty()) continue
    let id = String(s.getId())
    if (id === 'tacz:ammo_box') {
      if (box) return null
      box = s
      boxIdx = i
    } else if (id === 'tacz:ammo') {
      let c = abrCalibre(s)
      if (!c) return null
      if (calibre && c !== calibre) return null // calibres misturados
      calibre = c
      balas.push({ i: i, n: Number(s.getCount()) })
    } else {
      return null
    }
  }
  if (!box || balas.length === 0 || abrBoxCriativa(box)) return null
  let daBox = abrCalibre(box)
  if (daBox && daBox !== calibre) return null // bala de outro calibre
  let antes = daBox ? abrBalasNaBox(box) : 0
  let cap = abrCapacidade(box, calibre)
  let espaco = cap - antes
  if (cap <= 0 || espaco <= 0) return null // box cheia: não casa, nada é gasto
  let tirar = {}
  let total = 0
  balas.forEach(b => {
    let t = Math.min(b.n, espaco - total)
    tirar[b.i] = t
    total += t
  })
  if (total <= 0) return null
  return {
    boxIdx: boxIdx,
    calibre: calibre,
    antes: antes,
    depois: antes + total,
    tirar: tirar,
    slots: balas.map(b => b.i),
    resultado: abrBoxCom(box, calibre, antes + total)
  }
}

function abrMenuValido(menu) {
  return menu != null && (menu instanceof ABR_CraftingMenu || menu instanceof ABR_InventoryMenu)
}

// Chamado pelo vanilla (ResultSlot.onTake → getRemainingItems) para cada slot com bala, antes de tirar 1 de cada.
// O primeiro slot com bala aplica o plano em todos: deixa (sobra + 1) na pilha, e o vanilla tira 1.
// Assim só as balas que cabem na box são gastas; o resto fica no mesmo slot.
function abrAcao(old, index, container) {
  let n = container.getContainerSize()
  let plano = abrPlano(i => container.getItem(i), n)
  if (!plano || plano.slots[0] !== Number(index)) return Item.empty
  plano.slots.forEach(i => {
    let s = container.getItem(i)
    let sobra = Number(s.getCount()) - plano.tirar[i]
    s.setCount(sobra + 1)
  })
  return Item.empty
}

ServerEvents.recipes(event => {
  // o KubeJS limpa o mapa das ações a cada carga de receitas: registrar aqui dentro
  Ingredient.registerCustomIngredientAction(ABR_ACAO, abrAcao)
  const recarga = r => r
    .modifyResult((grid, result) => {
      if (!abrMenuValido(grid.getMenu())) return Item.empty
      let plano = abrPlano(i => grid.get(i), grid.getWidth() * grid.getHeight())
      return plano ? plano.resultado : Item.empty
    })
    .customIngredientAction('tacz:ammo', ABR_ACAO)

  for (let n = 1; n <= ABR_MAX_PILHAS; n++) {
    let ing = ['tacz:ammo_box']
    for (let k = 0; k < n; k++) ing.push('tacz:ammo')
    recarga(event.shapeless('tacz:ammo_box', ing)).id('kubejs:ammo_box_recarga_' + n)
  }

  // Exemplo que aparece no JEI (box vazia + 9 mm). Funciona igual às outras (mesmo plano).
  recarga(event.shapeless(
    Item.of('tacz:ammo_box', '{AmmoId:"tacz:9mm",AmmoCount:60}'),
    ['tacz:ammo_box', Item.of('tacz:ammo', '{AmmoId:"tacz:9mm"}').weakNBT()]
  )).id('kubejs:ammo_box_recarga_exemplo')
})
