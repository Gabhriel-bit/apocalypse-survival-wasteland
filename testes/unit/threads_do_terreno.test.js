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
