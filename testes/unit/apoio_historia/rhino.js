// Busca el Rhino del pack en las carpetas de prueba (nunca lo baja) y corre archivos en él. Sin Java o sin el Rhino devuelve null y la prueba se saltea.
// APOC_FERRAMENTAS: otra carpeta de trabajo que sí los tenga, si ésta no los tiene.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), cp = require('node:child_process')
const RAIZ = path.resolve(__dirname, '..', '..', '..')
const LIB = ['com/google/code/gson', 'org/slf4j', 'org/apache/commons', 'com/mojang/logging', 'org/ow2/asm', 'it/unimi', 'org/apache/logging', 'net/minecraftforge/srgutils']
const jares = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? jares(path.join(d, e.name)) : e.name.endsWith('.jar') ? [path.join(d, e.name)] : [])
function clases() {
  for (const r of [process.env.APOC_FERRAMENTAS, RAIZ].filter(Boolean)) {
    const rhino = ['tools/jarcache', 'test/client/mods', 'test/server/mods', 'test/prova1/mods'].map(d => path.join(r, d)).filter(fs.existsSync).flatMap(d => fs.readdirSync(d).filter(f => /^rhino-forge-.*\.jar$/.test(f)).map(f => path.join(d, f)))[0]
    const lib = ['test/client-main/libraries', 'test/server/libraries', 'test/prova1/libraries'].map(d => path.join(r, d)).filter(d => fs.existsSync(path.join(d, LIB[0])))[0]
    if (rhino && lib) return [rhino, ...LIB.map(l => path.join(lib, l)).filter(fs.existsSync).flatMap(jares)]
  }
  return null
}
function corre(archivos) {
  const c = clases(); if (!c || cp.spawnSync('java', ['-version']).status !== 0) return null
  // va en una carpeta vacía: el Rhino escribe su configuración donde corre
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'rhino-'))
  try {
    const r = cp.spawnSync('java', ['-Xmx300m', '-XX:TieredStopAtLevel=1', '-cp', c.join(path.delimiter), path.join(__dirname, 'Ciclo.java'), ...archivos], { encoding: 'utf8', cwd: t, windowsHide: true })
    if (r.status !== 0) throw new Error((r.stdout + r.stderr).slice(-1500))
    return JSON.parse(r.stdout.trim().split('\n').pop())
  } finally { fs.rmSync(t, { recursive: true, force: true }) }
}
module.exports = { corre }
