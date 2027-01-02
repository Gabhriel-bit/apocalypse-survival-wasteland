// Level.runCommand do KubeJS roda o comando uma vez por jogador, com a permissão de cada um; o do jogador, com a dele.
// Sem trapaças, playsound, setblock e give não fazem nada, sem erro; com dois operadores, saem em dobro. Todo comando do pack vai pelo servidor.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { RAIZ } = require('./ambiente')
const PACK = RAIZ, DIRS = ['startup_scripts', 'server_scripts', 'client_scripts']

// Quem chama tem de ser um servidor: `.server`, `.getServer()`, ou uma variável `server` ou `s`. O nome `s` só vale se a última declaração antes dele for um servidor
function ruins(texto) {
  const sai = []
  texto.split('\n').forEach((linha, n, todas) => {
    const l = linha.replace(/(^|[^:'"])\/\/.*$/, '$1')
    for (const m of l.matchAll(/([\w$.()\[\]]*)(?:\?\.|\.)\s*(?:runCommand(?:Silent)?|performPrefixedCommand)\b|\[\s*['"`]runCommand(?:Silent)?['"`]\s*\]/g)) {
      const dono = m[1] || ''
      if (/\.(server|getServer\(\))$/.test(dono)) continue
      if (/(^|[(\[])(server|s)$/.test(dono)) {
        const nome = /(server|s)$/.exec(dono)[1], antes = todas.slice(0, n).join('\n') + '\n' + l.slice(0, m.index)
        const decl = [...antes.matchAll(new RegExp(`(?:\\b(?:var|let|const)\\s+(?:[^;\\n]*,\\s*)?${nome}\\s*=\\s*([^,;\\n]+))|(?:function\\s*\\w*\\s*\\(([^)]*)\\))|(?:\\(([^()]*)\\)\\s*=>)`, 'g'))]
          .filter(d => d[1] !== undefined || (d[2] || d[3] || '').split(',').some(a => a.trim() === nome)).pop()
        if (!decl || decl[1] === undefined || /(\.|^)(server|getServer\(\))\s*$/.test(decl[1].trim())) continue
      }
      sai.push(`${n + 1}: ${dono || '?'}  ${l.trim().slice(0, 120)}`)
    }
  })
  return sai
}
const arquivos = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? arquivos(path.join(d, f.name)) : f.name.endsWith('.js') ? [path.join(d, f.name)] : [])

test('REGRESSÃO: nenhum script manda comando pelo nível nem pelo jogador (sem trapaças, os sons não saíam)', () => {
  const l = DIRS.flatMap(d => arquivos(path.join(PACK, d))); assert.ok(l.length > 100, 'só achei ' + l.length + ' scripts')
  assert.deepEqual(l.flatMap(f => ruins(fs.readFileSync(f, 'utf8')).map(x => path.relative(PACK, f).replace(/\\/g, '/') + ':' + x)), [])
})
test('a prova acusa cada forma errada e deixa passar as certas', () => {
  for (const t of ["level.runCommandSilent('x')", "b.level.runCommandSilent('x')", "e.level.runCommand('x')", "L.runCommandSilent('x')", "player.runCommandSilent('x')", "p.runCommand('x')", "e.player.runCommandSilent('x')",
    "ctx.server.overworld().runCommandSilent('x')", "server.players.runCommandSilent('x')", "server.getPlayers().runCommand('x')", "p.getLevel().runCommandSilent('x')", "level['runCommandSilent']('x')", "var s = e.entity\ns.runCommandSilent('x')", "level.\n  x; var q = 1, s = p.level; s.runCommand('x')"])
    assert.equal(ruins(t).length, 1, t)
  for (const t of ["server.runCommandSilent('x')", "p.server.runCommandSilent('x')", "level.getServer().runCommandSilent('x')", "function f(s, p) { s.runCommandSilent('x') }", "var s = event.server\ns.runCommandSilent('x')", "// level.runCommandSilent roda com a permissão de cada um",
    "function g() { var s = p.level }\nfunction f(s) { s.runCommandSilent('x') }", "if (a) { b(); s.runCommandSilent('x') }"])
    assert.deepEqual(ruins(t), [], t)
})
