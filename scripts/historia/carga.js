// Carga el motor y los datos como en el servidor, sin el juego. Uso: const HM = require('./carga')
const fs = require('fs'), path = require('path'), vm = require('vm')
const raiz = path.resolve(__dirname, '..', '..')
const carpetas = [path.join(raiz, 'pack/kubejs/server_scripts')]
const l = []
carpetas.forEach(c => { if (fs.existsSync(c)) fs.readdirSync(c).filter(f => /^historia_(?!mundo|sec_)/.test(f)).forEach(f => { const t = fs.readFileSync(path.join(c, f), 'utf8'), m = /^\/\/ priority: (-?\d+)/.exec(t); l.push([m ? +m[1] : 0, f, t]) }) })
l.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1))
const s = { console }; s.global = s; vm.createContext(s)
l.forEach(q => vm.runInContext(q[2], s, { filename: q[1] }))
module.exports = s.HIST; module.exports.raiz = raiz
