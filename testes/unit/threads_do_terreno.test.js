// O mundo não pode travar ao ser criado.   node --test testes/unit/threads_do_terreno.test.js
// Cada script roda com uma trava só. Se um evento chama o script a partir dos threads que geram o terreno, e ao mesmo tempo o servidor espera
// um chunk de dentro de outro script, os dois se esperam para sempre. Visto em 26/12/2026: um quadro de prédio fazia som ao ser gerado.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const K = path.join(__dirname, '../../pack/kubejs'), semComentario = t => t.replace(/\/\*[^]*?\*\/|(^|[^:'"])\/\/[^\n]*/g, '$1')
const scripts = ['startup_scripts', 'server_scripts'].flatMap(d => fs.readdirSync(path.join(K, d)).filter(f => f.endsWith('.js')).map(f => [d + '/' + f, semComentario(fs.readFileSync(path.join(K, d, f), 'utf8'))]))

test('nenhum script ouve um evento que também dispara nos threads do terreno', () => {
  for (const [f, t] of scripts) assert.doesNotMatch(t, /onEvent\(\s*['"]net\.minecraftforge\.event\.(PlayLevelSoundEvent|entity\.living\.MobSpawnEvent|level\.ChunkDataEvent)/, f)
})
test('quem reage a um chunk carregando não consulta os vizinhos', () => {
  let n = 0
  for (const [f, t] of scripts) for (const p of t.split(/ForgeEvents\.onEvent\(/).slice(1)) if (/^\s*['"]net\.minecraftforge\.event\.level\.ChunkEvent\$Load/.test(p)) { n++; assert.doesNotMatch(p, /\.setChanged\(|level\.(getBlock|getBlockState|setBlock\w*|getBlockEntity)\(/, f) }
  assert.ok(n >= 2, 'achou ' + n)
})
// City.cleanCache() do Lost Cities segura a classe City e espera a memória de estilos; a linha que gera terreno segura essa memória e espera a classe. Visto em 01/01/2027, com o vale pronto e chunks nascendo.
test('nenhum script chama a limpeza do Lost Cities que trava com o terreno', () => {
  for (const [f, t] of scripts) { assert.doesNotMatch(t, /VD_City\.cleanCache|lost\.City'\)\.cleanCache|ForgeEventHandlers/, f); if (f != 'startup_scripts/valle_nace.js') assert.doesNotMatch(t, /\.cleanUp\(/, f) }
})
test('as listas fixas do Lost Cities passam das velhas às novas sem ficar vazias', () => {
  const T = { 'apocalypse:prision': [7, 7], 'apocalypse:aceria': [7, 7], 'apocalypse:mina': [2, 2], 'apocalypse:estacion_tren': [3, 3], 'apocalypse:museo': [2, 2], 'apocalypse:comisaria': [2, 2], 'apocalypse:hospital': [3, 3] }
  const s = require('./apoio_mapa.js').servidor({ edificios: T }), pecas = () => s.listas.predefinedBuildingMap ? s.listas.predefinedBuildingMap.size() : 0; s.da('carga', {}); const antes = pecas()
  for (let i = 0; i < 90000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
  assert.ok(pecas() > antes + 5, antes + ' e ' + pecas()); assert.equal(pecas(), s.fijos.length); assert.ok(s.caches() > 0); assert.deepEqual(s.errores, [])      // o apoio dá erro se alguém chama cleanCache ou põe null
  // cada chunk de uma peça grande sabe em que canto dela está
  let n = 0; s.listas.OCCUPIED_CHUNKS_BUILDING.forEach((c, q) => { n++; const b = s.listas.predefinedBuildingMap.get({ x: c.x - q.offsetX, z: c.z - q.offsetZ }); assert.equal(q.building.building, b.building()); assert.equal(q.building.multi, b.multi() == true) })
  assert.ok(n > pecas(), n + ' chunks de ' + pecas() + ' peças')
})
