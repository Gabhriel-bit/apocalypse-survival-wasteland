// Procura o que no Node funciona e no Rhino do pack não: uma var usada fora do bloco ou do for em que foi declarada, e as constantes de Math.
// node --expose-internals rhino_alcance.js arquivos ou pastas   (usa o analisador que o Node já traz dentro; nada é instalado)
const fs = require('node:fs'), path = require('node:path'), ac = require('internal/deps/acorn/acorn/dist/acorn')
const lista = p => fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap(f => lista(path.join(p, f))) : p.endsWith('.js') ? [p] : []
function revisa(src) {
  const T = ac.parse(src, { ecmaVersion: 2022, locations: true, allowReturnOutsideFunction: true }), decl = [], uso = [], mal = []
  const nombres = (p, f) => { if (!p) return; if (p.type == 'Identifier') f(p); else if (p.type == 'ArrayPattern') p.elements.forEach(e => nombres(e, f)); else if (p.type == 'ObjectPattern') p.properties.forEach(e => nombres(e.value || e.argument, f)); else if (p.type == 'AssignmentPattern') nombres(p.left, f); else if (p.type == 'RestElement') nombres(p.argument, f) }
  const anda = (n, fn, bl) => {
    if (!n || typeof n.type != 'string') return
    if (/Function/.test(n.type)) { if (n.id && n.type == 'FunctionDeclaration') decl.push({ n: n.id.name, fn, bl, func: 1 }); const f = { p: fn, n }; n.params.forEach(q => nombres(q, i => decl.push({ n: i.name, fn: f, bl: { p: bl, n, f } }))); const b = { p: bl, n, f }; decl.filter(d => d.fn === f).forEach(d => { d.bl = b }); (n.body.type == 'BlockStatement' ? n.body.body : [n.body]).forEach(h => anda(h, f, b)); return }
    if (n.type == 'VariableDeclaration') { n.declarations.forEach(d => { nombres(d.id, i => { decl.push({ n: i.name, fn, bl, var: n.kind == 'var', l: i.loc.start.line }) }); anda(d.init, fn, bl) }); return }
    if (/^(Block|For|ForIn|ForOf|Switch|While|DoWhile)Statement$/.test(n.type) || n.type == 'CatchClause') { bl = { p: bl, n, f: fn }; if (n.param) nombres(n.param, i => decl.push({ n: i.name, fn, bl })) }
    if (n.type == 'Identifier') { uso.push({ n: n.name, fn, bl, l: n.loc.start.line }); return }
    if (n.type == 'MemberExpression') { if (n.object.name == 'Math' && !n.computed && /^[A-Z]/.test(n.property.name)) mal.push([n.loc.start.line, 'Math.' + n.property.name + ' no existe']); anda(n.object, fn, bl); if (n.computed) anda(n.property, fn, bl); return }
    if (n.type == 'Property') { if (n.computed) anda(n.key, fn, bl); anda(n.value, fn, bl); return }
    for (const k in n) { const v = n[k]; if (k == 'loc' || k == 'type') continue; if (Array.isArray(v)) v.forEach(h => anda(h, fn, bl)); else if (v && typeof v.type == 'string') anda(v, fn, bl) }
  }
  anda(T, { p: null }, { p: null })
  const cubre = (b, x) => { for (; x; x = x.p) if (x === b) return true; return false }, de = (f, x) => { for (; x; x = x.p) if (x === f) return true; return false }
  for (const u of uso) { const c = decl.filter(d => d.n == u.n && de(d.fn, u.fn)); if (!c.length || c.some(d => d.var ? cubre(d.bl, u.bl) && d.fn === u.fn : false)) continue
    let f = u.fn, d; for (; f; f = f.p) { d = c.filter(q => q.fn === f); if (d.length) break }            // lo que JavaScript normal encontraría
    if (d && d.length && d.every(q => q.var && !cubre(q.bl, u.bl))) mal.push([u.l, `'${u.n}' se usa fuera del bloque donde se declaró (línea ${d[0].l})`]) }
  return mal
}
module.exports = { revisa, lista }
if (require.main === module) { let n = 0; for (const f of process.argv.slice(2).flatMap(lista)) { let r; try { r = revisa(fs.readFileSync(f, 'utf8')) } catch (e) { console.log(f + ': no se pudo leer: ' + e.message); continue } r.forEach(m => { n++; console.log(`${f}:${m[0]}: ${m[1]}`) }) } console.log(n + ' avisos'); process.exitCode = n ? 1 : 0 }
