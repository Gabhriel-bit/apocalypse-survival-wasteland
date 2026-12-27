// Ferramentas leves: no chão e na mão dos outros o jogo desenha um modelo com menos faces.  node --test testes/unit/ferramentas_modernas_leves.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const W = path.join(__dirname, '../../pack/resourcepacks/Apocalypse Survival - World/assets'), A = W.replace('World', 'Ambiente')
const acha = f => fs.existsSync(`${A}/${f}`) ? `${A}/${f}` : `${W}/${f}`
const le = p => { const [n, r] = p.includes(':') ? p.split(':') : ['minecraft', p]; return JSON.parse(fs.readFileSync(acha(`${n}/models/${r}.json`), 'utf8')) }
const faces = m => m.elements.reduce((s, e) => s + Object.keys(e.faces).length, 0)
const FORA = ['ground', 'thirdperson_righthand', 'thirdperson_lefthand'], D = path.join(__dirname, 'dados')
const IDS = fs.readdirSync(D).filter(f => /^ferramentas_modernas_\d+\.json$/.test(f)).flatMap(f => Object.keys(JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))))
const TODOS = [...new Set(IDS.flatMap(id => { const p = id.replace(':', ':item/'); return [p, ...(le(p).overrides || []).map(o => o.model)] }))]
const visto = (m, onde) => m.loader == 'forge:separate_transforms' ? le((m.perspectives[onde] || m.base).parent) : m.elements ? m : le(m.parent)
const total = []
for (const p of TODOS) test(p, () => {
  const m = le(p), cheio = visto(m, 'firstperson_righthand'), n = faces(cheio); assert.ok(n <= 340, `na mão: ${n} faces`); total.push(faces(visto(m, 'ground'))); if (n <= 90) return
  for (const l of FORA) {
    const v = visto(m, l); assert.ok(faces(v) <= n * .85, `${l}: ${faces(v)} faces de ${n}`); assert.ok(faces(v) <= 210, `${l}: ${faces(v)} faces`); assert.ok(v.display[l], 'falta a postura ' + l)
    for (const e of v.elements) for (let i = 0; i < 3; i++) assert.ok(e.from[i] >= -16 && e.to[i] <= 32 && e.from[i] < e.to[i], 'caixa válida')
    for (const t of Object.values(v.textures)) { const [ns, r] = t.split(':'); assert.ok(fs.existsSync(`${W}/${ns}/textures/${r}.png`), 'textura ' + t) }
    // mesmo tamanho nos dois modelos: a ferramenta não encolhe ao cair no chão
    const lado = x => Math.max(...[0, 1, 2].map(i => Math.max(...x.elements.map(e => e.to[i])) - Math.min(...x.elements.map(e => e.from[i])))) * x.display[l].scale[0]
    assert.ok(Math.abs(lado(v) / lado(cheio) - 1) <= .08, `${l}: ${(lado(v) / 16).toFixed(2)} m contra ${(lado(cheio) / 16).toFixed(2)} m`)
  }
  for (const l of ['firstperson_righthand', 'firstperson_lefthand', 'fixed']) assert.equal(faces(visto(m, l)), n, 'na própria mão e na moldura, o modelo completo')
})
// um item plano do Minecraft tem umas 45 faces: com muitas peças no chão é a média que pesa
test('média no chão', () => { const m = total.reduce((a, b) => a + b, 0) / total.length; assert.ok(total.length >= 80 && m <= 100, `${m.toFixed(0)} faces em média`) })
