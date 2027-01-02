// O Rhino do KubeJS prende `var` ao bloco (ou ao for) onde foi declarado: usar o nome fora dali é "undeclared variable" só dentro do jogo.
// E no cabeçalho do for uma variável não vê as outras: em `for (var p = x, n = p.length; ...)` o `p` é undeclared, ou o `p` de fora se houver um.
// node --expose-internals testes/junto/escopo.js ARQ_OU_PASTA...   -> uma linha por uso fora do bloco; sai com 1 se achar algum
// Uma pasta vale por todos os .js dela: a lista inteira dos scripts já não cabe numa linha de comando do Windows
const fs = require('fs')
let acorn
try { acorn = require('internal/deps/acorn/acorn/dist/acorn') } catch (e) { console.error('rode com node --expose-internals'); process.exit(2) }

function analisa(src) {
  const arvore = acorn.parse(src, { ecmaVersion: 2022, locations: true, allowReturnOutsideFunction: true }), fora = [], usos = [], cabeca = []
  const novo = (pai, f) => ({ pai, f: f || pai.f, v: new Map() })
  const nomes = (p, r = []) => {
    if (!p) return r
    if (p.type == 'Identifier') r.push(p.name)
    else if (p.type == 'ObjectPattern') p.properties.forEach(q => nomes(q.value || q.argument, r))
    else if (p.type == 'ArrayPattern') p.elements.forEach(q => nomes(q, r))
    else if (p.type == 'AssignmentPattern') nomes(p.left, r)
    else if (p.type == 'RestElement') nomes(p.argument, r)
    return r
  }
  const dentro = (s, ate, x) => { for (; s && s != ate; s = s.pai) if (s.v.has(x)) return false; return true }      // o nome não é de uma função de dentro
  const topo = { pai: null, v: new Map() }; topo.f = topo
  function anda(n, e) {
    if (!n || typeof n.type != 'string') return
    const filhos = (m, esc, pula = []) => { for (const k in m) if (!pula.includes(k)) { const c = m[k]; if (Array.isArray(c)) c.forEach(x => anda(x, esc)); else if (c && typeof c.type == 'string') anda(c, esc) } }
    if (/Function/.test(n.type)) {
      if (n.id && n.type == 'FunctionDeclaration') e.v.set(n.id.name, n)
      const s = novo(e); s.f = s; n.params.forEach(p => nomes(p).forEach(x => s.v.set(x, n))); if (n.id) s.v.set(n.id.name, n)
      n.params.forEach(p => { if (p.type != 'Identifier') filhos(p, s) })
      if (n.body.type == 'BlockStatement') n.body.body.forEach(x => anda(x, s)); else anda(n.body, s)
      return
    }
    if (n.type == 'ForStatement' && n.init && n.init.type == 'VariableDeclaration') {      // cada valor do cabeçalho é calculado fora do for: não vê as outras variáveis dele
      const s = novo(e), daqui = n.init.declarations.flatMap(d => nomes(d.id))
      n.init.declarations.forEach(d => { const c = usos.length; anda(d.init, e); usos.splice(c).forEach(u => { if (daqui.includes(u[0].name) && dentro(u[1], e, u[0].name)) cabeca.push([u[0].loc.start.line, u[0].name]); else usos.push(u) }) })
      n.init.declarations.forEach(d => nomes(d.id).forEach(x => { s.v.set(x, n); s.f.todas = (s.f.todas || new Set()).add(x) }))
      ;[n.test, n.update, n.body].forEach(x => anda(x, s)); return
    }
    if (n.type == 'BlockStatement' || /^For/.test(n.type) || n.type == 'SwitchStatement') return filhos(n, novo(e))
    if (n.type == 'CatchClause') { const s = novo(e); nomes(n.param).forEach(x => s.v.set(x, n)); return n.body.body.forEach(x => anda(x, s)) }
    if (n.type == 'VariableDeclaration') { n.declarations.forEach(d => { nomes(d.id).forEach(x => { e.v.set(x, n); e.f.todas = (e.f.todas || new Set()).add(x) }); anda(d.init, e) }); return }
    if (n.type == 'MemberExpression') { anda(n.object, e); if (n.computed) anda(n.property, e); return }
    if (n.type == 'Property') { if (n.computed) anda(n.key, e); return anda(n.value, e) }
    if (n.type == 'LabeledStatement') return anda(n.body, e)
    if (n.type == 'BreakStatement' || n.type == 'ContinueStatement') return
    if (n.type == 'Identifier') { usos.push([n, e]); return }
    filhos(n, e)
  }
  arvore.body.forEach(x => anda(x, topo))
  for (const [n, e] of usos) {
    let s = e, achou = false
    while (s) { if (s.v.has(n.name)) { achou = true; break } s = s.pai }
    if (achou) continue
    for (let f = e.f; f; f = f.pai && f.pai.f) if (f.todas && f.todas.has(n.name)) { fora.push([n.loc.start.line, n.name]); break }
  }
  return fora.concat(cabeca)
}
const expande = a => fs.statSync(a).isDirectory() ? fs.readdirSync(a, { withFileTypes: true }).sort((x, y) => x.name < y.name ? -1 : 1).flatMap(d => d.isDirectory() || d.name.endsWith('.js') ? expande(a + '/' + d.name) : []) : [a]
module.exports = { analisa, expande }
if (require.main === module) {
  let n = 0
  const arqs = process.argv.slice(2).flatMap(expande)
  if (!arqs.length) { console.error('nenhum script para conferir'); process.exit(2) }
  for (const a of arqs) for (const [l, v] of analisa(fs.readFileSync(a, 'utf8'))) { n++; console.log(a.replace(/\\/g, '/') + ':' + l + ' usa ' + v + ' fora do bloco onde foi declarada') }
  process.exit(n ? 1 : 0)
}
