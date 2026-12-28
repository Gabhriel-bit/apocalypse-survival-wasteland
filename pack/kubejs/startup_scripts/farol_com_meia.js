// priority: 0
// Lampião com uma meia por cima (26.12.8.0): o jeito da gente do porto de ter luz sem que os drones a vejam de cima.
// É o lampião do jogo (LanternBlock): apoia, pendura, aceita água e cai se perde o apoio. Muda a luz, 7 em vez de 15, e o desenho.
// Dois blocos porque a luz é fixa por bloco; o jogador vê um só: o apagado não tem item e, quebrado, devolve o mesmo. Quebra com a mão.
// Sem dados guardados e sem trabalho por tick. Sem receita por enquanto. Acender e apagar: server_scripts/farol_com_meia.js
const FMEIA_Lampiao = Java.loadClass('net.minecraft.world.level.block.LanternBlock')
const FMEIA_Propr = Java.loadClass('net.minecraft.world.level.block.state.BlockBehaviour$Properties')
const FMEIA_Empurra = Java.loadClass('net.minecraft.world.level.material.PushReaction')
const FMEIA_ItemDeBloco = Java.loadClass('net.minecraft.world.item.BlockItem')
const FMEIA_ItemPropr = Java.loadClass('net.minecraft.world.item.Item$Properties')
const FMEIA_Som = Java.loadClass('net.minecraft.world.level.block.SoundType')
const FMEIA = { bloco: null }

StartupEvents.registry('block', event => {
  const faz = luz => new FMEIA_Lampiao(FMEIA_Propr.of().forceSolidOn().strength(0.6).sound(FMEIA_Som.LANTERN).noOcclusion().pushReaction(FMEIA_Empurra.DESTROY).lightLevel(s => luz))
  event.createCustom('apocalypse:sock_lantern', () => (FMEIA.bloco = faz(7)))
  event.createCustom('apocalypse:sock_lantern_off', () => faz(0))
})
StartupEvents.registry('item', event => {
  event.createCustom('apocalypse:sock_lantern', () => new FMEIA_ItemDeBloco(FMEIA.bloco, new FMEIA_ItemPropr()))
})
