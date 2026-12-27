// Apocalypse Survival - Round Assembler: receita da máquina, upgrades do Mekanism e comando de teste.
// Máquina: ldlib/assets/mbd2/machine/ammo_matrix.sm (scripts/gen_ammo_matrix_sm.py). Receitas por munição e das
// Round Assembler Recipes: ammo_matrix_receitas.js (scripts/gen_ammo_matrix.py). Documentação: docs/AMMO_MATRIX.md.

const AM_ID = 'kubejs:ammo_matrix'
const AM_FE_CAP = Java.loadClass('com.lowdragmc.mbd2.common.capability.recipe.ForgeEnergyRecipeCapability').CAP
const AM_CONTENT = Java.loadClass('com.lowdragmc.mbd2.api.recipe.content.ContentModifier')
// Mekanism: maxUpgradeMultiplier = 10 (config/Mekanism/general.toml) e no máximo 8 upgrades de cada tipo
const AM_UPG_MULT = 10
const AM_UPG_MAX = 8

ServerEvents.recipes(event => {
  // Meio de jogo: AE2 (processador de engenharia) + Mekanism (revestimento de aço, circuito básico) + a Gun Smith
  // Table do TaCZ (Create: latão e mecanismo de precisão), como a antiga Matriz de Munição.
  event.shaped(AM_ID, [
    'SES',
    'GCP',
    'SRS'
  ], {
    S: '#forge:plates/steel',
    E: 'ae2:engineering_processor',
    G: 'tacz:gun_smith_table',
    C: 'mekanism:steel_casing',
    P: 'create:precision_mechanism',
    R: '#forge:circuits/basic'
  }).id('apocalypse:ammo_matrix/maquina')
})

ServerEvents.tags('block', event => {
  event.add('minecraft:mineable/pickaxe', AM_ID)
})

// Quantos upgrades válidos estão no slot do trait (até 8)
function amUpgrades(machine, trait) {
  const t = machine.getTraitByName(trait)
  if (!t) return 0
  const stack = t.storage.getStackInSlot(0)
  return stack.isEmpty() ? 0 : Math.min(AM_UPG_MAX, stack.getCount())
}

// (let, não const, dentro de laços: o Rhino do KubeJS mantém o valor da 1ª volta num const de laço.)
// Mesmas fórmulas do Mekanism (MekanismUtils.getTicks / getEnergyPerTick):
//   ticks = base × 10^(−speed/8)      FE/t = base × 10^((2·speed − energy)/8)
function amModificar(recipe, speed, energy) {
  const r = recipe.copy()
  r.duration = Math.max(1, Math.floor(recipe.duration * Math.pow(AM_UPG_MULT, -speed / AM_UPG_MAX)))
  const mult = Math.pow(AM_UPG_MULT, (2 * speed - energy) / AM_UPG_MAX)
  const lista = r.inputs.get(AM_FE_CAP)
  if (lista) {
    for (let i = 0; i < lista.size(); i++) {
      let c = lista.get(i)
      let fe = Math.max(1, Math.round(Number(c.content) * mult))
      lista.set(i, c.copy(AM_FE_CAP, AM_CONTENT.of(0, fe)))
    }
  }
  return r
}

MBDMachineEvents.onBeforeRecipeModify(AM_ID, e => {
  const ev = e.getEvent()
  const speed = amUpgrades(ev.machine, 'upgrade_speed')
  const energy = amUpgrades(ev.machine, 'upgrade_energy')
  if (speed == 0 && energy == 0) return
  ev.setRecipe(amModificar(ev.getRecipe(), speed, energy))
})

// ---------- Comandos de teste (console/op) ----------
// /ammomatrix_teste receitas: para cada Round Assembler Recipe, monta a grade da bancada e confere que só a receita
//                             dela casa (nenhuma outra receita de crafting do pack, nem de outra munição).
// /ammomatrix_maquina <x> <y> <z>: mostra estado, energia, upgrades e a receita modificada da máquina na posição.
// Erros dentro do comando viram "An unexpected error" sem stack; aqui saem no log.
function amSafe(ctx, fn) {
  try { return fn() } catch (err) {
    console.error('[Round Assembler] erro no comando: ' + err)
    ctx.source.sendFailure(Text.of('erro: ' + err))
    return 0
  }
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  const RecipeType = Java.loadClass('net.minecraft.world.item.crafting.RecipeType')
  const FakePlayerFactory = Java.loadClass('net.minecraftforge.common.util.FakePlayerFactory')
  const CraftingMenu = Java.loadClass('net.minecraft.world.inventory.CraftingMenu')
  const TransientCraftingContainer = Java.loadClass('net.minecraft.world.inventory.TransientCraftingContainer')
  const IMachine = Java.loadClass('com.lowdragmc.mbd2.api.machine.IMachine')

  event.register(Commands.literal('ammomatrix_teste').requires(s => s.hasPermission(2))
    .then(Commands.literal('receitas').executes(ctx => amSafe(ctx, () => {
      const src = ctx.source
      const level = src.level
      const rm = level.getRecipeManager()
      const fake = FakePlayerFactory.getMinecraft(level)
      const menu = new CraftingMenu(0, fake.getInventory())
      let ok = 0, falhas = 0
      rm.getAllRecipesFor(RecipeType.CRAFTING).forEach(rec => {
        const id = String(rec.getId())
        if (!id.startsWith('apocalypse:ammo_matrix/receita/')) return
        const grid = new TransientCraftingContainer(menu, 3, 3)
        const ings = rec.getIngredients()
        for (let i = 0; i < 9; i++) {
          let amIng = ings.get(i)
          grid.setItem(i, amIng.isEmpty() ? Item.empty : amIng.getFirst().copy())
        }
        const casadas = rm.getRecipesFor(RecipeType.CRAFTING, grid, level)
        const ids = []
        casadas.forEach(c => ids.push(String(c.getId())))
        if (ids.length == 1 && ids[0] == id) ok++
        else {
          falhas++
          console.warn('[Round Assembler teste] ' + id + ' casa com: ' + ids.join(', '))
        }
      })
      const msg = '[Round Assembler test] unique recipes: ' + ok + ' ok, ' + falhas + ' in conflict'
      console.info(msg)
      src.sendSuccess(Text.of(msg), false)
      return 1
    }))))

  event.register(Commands.literal('ammomatrix_maquina').requires(s => s.hasPermission(2))
    .then(Commands.argument('pos', Arguments.BLOCK_POS.create(event)).executes(ctx => amSafe(ctx, () => {
      const src = ctx.source
      const pos = Arguments.BLOCK_POS.getResult(ctx, 'pos')
      const opt = IMachine.ofMachine(src.level, pos)
      if (!opt.isPresent()) {
        src.sendFailure(Text.of(Text.translate('apocalypse.avisos.no_mbd2_machine_at', global.TR(pos))))
        return 0
      }
      const m = opt.get()
      const logic = m.getRecipeLogic()
      const en = m.getTraitByName('energy').storage
      const speed = amUpgrades(m, 'upgrade_speed'), energy = amUpgrades(m, 'upgrade_energy')
      let linha = '[Round Assembler] state=' + m.getMachineState().name() + ' status=' + logic.getStatus() +
        ' progress=' + logic.getProgress() + '/' + logic.getDuration() +
        ' FE=' + en.getEnergyStored() + '/' + en.getMaxEnergyStored() + ' speed=' + speed + ' energy=' + energy
      const last = logic.getLastRecipe()
      if (last) {
        const fe = last.inputs.get(AM_FE_CAP)
        linha += ' recipe=' + last.id + ' duration=' + last.duration + ' FE/t=' + (fe ? fe.get(0).content : '-')
      }
      console.info(linha)
      src.sendSuccess(Text.of(linha), false)
      return 1
    }))))
})
