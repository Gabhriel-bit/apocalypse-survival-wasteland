// Apocalypse Survival - Os lotes a céu aberto não são prédios infestados: a parada e a praça de Larkin, os baldios, os trechos curtos de via e a
// praça das outras cidades.
// Para o Lost Cities tudo o que ele monta num lote é um "prédio", também o que é aberto. O Lost Souls sorteia quais estão infestados com
// 0,6 × (1 + 0,3 × (chunks - 1)): num lote de 3 x 3 dá mais de 1, ou seja, sempre. Enquanto alguém está ali faz nascer um infectado a cada
// 10 segundos, a 8 a 16 blocos dele, até ter matado de 34 a 102, e tranca os baús. Na parada, onde o jogador acorda, isso o matava em
// meio minuto; na praça o mundo começa e se renasce sem cama. Os prédios de verdade continuam como estão.
// Vale também para mundos já criados: a lista é conferida antes do que o mod gravou.

// usos de ciudad_datos.js que ficam de fora
var LA_USOS = ['parada', 'plaza']
// lotes de 3 x 3 que ficam de fora em qualquer cidade: quase nada neles está debaixo de um teto (0 a 8 %). Os dois trechos longos de via têm
// galpões com móveis para revistar, com tanto teto como uma quadra de casas, e continuam infestados
var LA_LOTES = ['pueblo_baldio_0_1', 'pueblo_baldio_0_2', 'pueblo_baldio_1_1', 'larkin_via_2_2', 'larkin_via_3_2', 'pueblo_plaza_0_3'].map(n => 'apocalypse:' + n)

// como o Lost Cities chama cada pedaço: um por chunk do lote. Os trechos de via têm dois nomes: o de sempre, que os mundos já criados guardam, e
// o que termina em _0_0, de quando a via passou a cruzar a cidade. Um nome que não existe não faz nada
function laNomes(ciudad) {
  var r = [], i, j
  ;(ciudad || []).filter(q => LA_USOS.indexOf(q.uso) >= 0).concat(LA_LOTES.map(n => ({ id: n }))).forEach(q => { for (i = 0; i < (q.w || 3); i++) for (j = 0; j < (q.d || 3); j++) { r.push(q.id + '_' + i + '_' + j); if (q.id.indexOf('larkin_via_') >= 0) r.push(q.id + '_' + i + '_' + j + '_0_0') } })
  return r
}
ServerEvents.loaded(event => {
  if (!Platform.isLoaded('lostsouls')) return
  try {
    var fora = Java.loadClass('mcjty.lostsouls.setup.Config').getExcludedBuildings(), l = laNomes(global.CIUDAD)
    l.forEach(n => fora.add(n))
    console.info('[Apocalypse] Lost Souls: ' + l.length + ' pedaços de lotes abertos sem infestação')
  } catch (e) { console.error('[Apocalypse] Lost Souls: os lotes abertos continuam infestados: ' + e) }
})
