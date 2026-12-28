// De los datos salen el capítulo del libro: node scripts/historia/genera.js
const H = require('./carga'), fs = require('fs'), path = require('path'), crypto = require('crypto')
const doc = H.raiz, lee = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d
const id = t => { const h = crypto.createHash('md5').update('apocalypse_historia/' + t).digest('hex').slice(0, 16).toUpperCase(); return (parseInt(h[0], 16) % 7 + 1) + h.slice(1) }
const lista = x => x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]
const actos = H.misiones.filter(m => m.tipo == 'acto'), POR_FILA = 12

// ---------- capítulo ----------
const q = [], libro = {}
let y = 0
actos.forEach((m, n) => {
  const l = m.pasos.filter(s => s.id != 'a8_no_fue')
  l.forEach((s, i) => {
    libro[s.id] = id('q/' + s.id)
    let d = s.pide.filter(p => H.pasos[p].de.tipo == 'acto'); if (!d.length) d = i ? [l[0].id] : n ? [actos[n - 1].pasos[0].id] : []
    q.push(`\t\t{\n${d.length ? `\t\t\tdependencies: [${d.map(p => `"${id('q/' + p)}"`).join(', ')}]\n` : ''}\t\t\tdescription: ["{apocalypse.quest.historia.${s.id}.desc}"]\n${d.length ? '\t\t\thide_until_deps_complete: true\n' : ''}\t\t\ticon: "${s.papel ? 'minecraft:paper' : s.cinta ? 'apocalypse:story_tape' : s.elige ? 'minecraft:oak_sign' : lista(s.cuando).some(c => c.habla) ? 'minecraft:bell' : lista(s.cuando).some(c => c.llega) ? 'minecraft:compass' : 'minecraft:spyglass'}"\n\t\t\tid: "${id('q/' + s.id)}"\n${i ? '' : '\t\t\tshape: "gear"\n\t\t\tsize: 1.4d\n'}\t\t\ttasks: [{\n\t\t\t\ticon: "minecraft:writable_book"\n\t\t\t\tid: "${id('t/' + s.id)}"\n\t\t\t\tmax_progress: 1L\n\t\t\t\ttitle: "{apocalypse.quest.historia.${s.id}.title}"\n\t\t\t\ttype: "custom"\n\t\t\t}]\n\t\t\ttitle: "{apocalypse.quest.historia.${s.id}.title}"\n\t\t\tx: ${(i % POR_FILA * 1.5).toFixed(1)}d\n\t\t\ty: ${(y + Math.floor(i / POR_FILA) * 1.5).toFixed(1)}d\n\t\t}`)
  })
  y += Math.ceil(l.length / POR_FILA) * 1.5 + 1
})
const ids = q.join('\n').match(/\bid: "([0-9A-F]{16})"/g); if (new Set(ids).size != ids.length) throw new Error('id repetido')
fs.writeFileSync(path.join(doc, 'pack/config/ftbquests/quests/chapters/historia.snbt'), `{\n\tdefault_hide_dependency_lines: false\n\tdefault_quest_shape: ""\n\tfilename: "historia"\n\tgroup: "5E7E57A9C41D2068"\n\ticon: "apocalypse:story_tape"\n\tid: "${id('capitulo')}"\n\torder_index: 0\n\tquest_links: [ ]\n\tquests: [\n${q.join('\n')}\n\t]\n\ttitle: "{apocalypse.quest.historia.title}"\n}\n`)
fs.writeFileSync(path.join(doc, 'pack/kubejs/server_scripts/historia_libro.js'), '// priority: 45\n// Hecho por scripts/historia/genera.js: a qué quest del libro corresponde cada paso. No se edita a mano.\nglobal.HIST.libro = ' + JSON.stringify(libro).replace(/,/g, ',\n  ').replace('{', '{\n  ').replace('}', '\n}') + '\n')
console.log(ids.length + ' ids en el capítulo')
