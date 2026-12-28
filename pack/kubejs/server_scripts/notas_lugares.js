// O papel que alguém deixou em cada lugar (textos: apocalypse.place.<chave>.title e .note, em assets/apocalypse_story).
//
// - Sai junto com o que o móvel já dava: soma, não troca nada. Quem chama é regSaca (registro.js), ao revistar ou ao quebrar.
// - NOTAS_SITIO (notas_datos.js) diz, para cada peça do mapa, que lugar é cada pedaço e em que móveis o papel pode estar, do melhor ao pior.
//   Vale o primeiro que ainda está de pé e sem revistar. Se a ruína levou todos, sai no móvel que a pessoa está revistando.
// - Cada texto sai uma vez por mundo: a mesma carta assinada em cinco casas pareceria um erro. Os outros prédios do mesmo tipo só dão o saque.
// - server.persistentData.notas guarda chave -> "dimensão|x,y,z|quem achou", e o livro leva apoc_nota com a chave: é o que um diário precisa.
// Dentro de função chamada várias vezes é var, não const/let (Rhino).

global.NOTAS = { buscas: {}, avisou: false }
const NOTA_INSISTE = 5                                                                // móveis revistados num lugar sem achar o papel: o próximo já o traz, por se o escolhido ficou soterrado
const NOTA_REGIAO = /^(haven|mills|landing|gap|ridge)_/                               // a mesma peça com a parede de cada região

function notaGuarda(server) {
  var d = server.persistentData
  if (!d.contains('notas')) d.put('notas', {})
  return d.getCompound('notas')
}
// uma página por chave: <chave>.note.p1, p2... (startup_scripts/notas_paginas.js conta quantas). Se a conta falhar, o texto inteiro numa página só, como antes
function notaChaves(chave) {
  var k = 'apocalypse.place.' + chave + '.note', p = null
  try { p = global.notaPaginas(chave) } catch (e) { console.error('[notas] páginas de ' + chave + ': ' + e) }
  return p == null ? [k] : p.en_us.map((x, i) => k + '.p' + (i + 1))
}
function notaLivro(chave) {
  return Item.of('minecraft:written_book', '{apoc_nota:"' + chave + '",title:"Note",author:"",resolved:1b,pages:[' + notaChaves(chave).map(k => '\'{"translate":"' + k + '"}\'').join(',') + '],display:{Name:\'{"translate":"apocalypse.place.' + chave + '.title","italic":false}\'}}')
}
// só conta, testado sem o jogo: que papel sai do móvel (x, y, z), já em coordenadas da peça. dado(chave) e inteiro(x, y, z) perguntam ao mundo; conta(chave) soma um e devolve quantos já foram
function notaEscolhe(lotes, x, y, z, dado, inteiro, conta) {
  var i, j, l, c, vale = null, perto
  for (i = 0; i < lotes.length; i++) {
    l = lotes[i]
    if (x < l[1] || z < l[2] || x >= l[3] || z >= l[4] || dado(l[0])) continue
    c = l[5]; perto = null
    for (j = 0; j < c.length && perto == null; j++) {
      if (c[j][0] == x && c[j][1] == y && c[j][2] == z) return l[0]
      if (inteiro(c[j][0], c[j][1], c[j][2])) perto = c[j]
    }
    if (vale == null && (conta(l[0]) > NOTA_INSISTE || perto == null)) vale = l[0]
  }
  return vale
}
function notaDados(id) { return global.NOTAS_SITIO[id] || global.NOTAS_SITIO[id.replace(NOTA_REGIAO, 'pueblo_')] || null }

// o livro do lugar deste móvel, ou null. Um erro aqui nunca corta o saque
global.notaDoLugar = function (level, x, y, z, quem) {
  try {
    if (!Platform.isLoaded('lostcities')) return null
    var info = Java.loadClass('mcjty.lostcities.LostCities').lostCitiesImp.getLostInfo(level), cx = x >> 4, cz = z >> 4
    if (info == null) return null
    var ci = info.getChunkInfo(cx, cz), m = ci == null ? null : ci.getMultiBuildingInfo()
    if (m == null) return null
    var id = String(m.buildingType()).replace('apocalypse:', ''), lotes = notaDados(id)
    if (lotes == null) return null
    var ox = (cx - Number(m.offsetX())) * 16, oz = (cz - Number(m.offsetZ())) * 16, oy = Number(info.getRealHeight(ci.getCityLevel()))
    var server = level.getServer(), g = notaGuarda(server), d = regGuarda(server), onde = String(level.getDimension()) + '|' + ox + ',' + oz + '|'
    var chave = notaEscolhe(lotes, x - ox, y - oy, z - oz, k => g.contains(k),
      (a, b, c) => { var i = String(level.getBlock(ox + a, oy + b, oz + c).id); return !!global.REGISTRO.TIPO[i] && !d.contains('v' + regChave(level, ox + a, oy + b, oz + c)) },
      k => global.NOTAS.buscas[onde + k] = (global.NOTAS.buscas[onde + k] || 0) + 1)
    if (chave == null) return null
    g.putString(chave, String(level.getDimension()) + '|' + x + ',' + y + ',' + z + '|' + (quem ? String(quem.uuid) : ''))
    return notaLivro(chave)
  } catch (e) {
    if (!global.NOTAS.avisou) { global.NOTAS.avisou = true; console.error('[notas] ' + e) }
    return null
  }
}
