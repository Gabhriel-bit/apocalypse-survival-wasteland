// Textos da torre nos três idiomas: o que o servidor escreve sai no idioma de quem abriu a tela, nada fica em inglês e tudo cabe.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs'), path = require('path')
const { carrega, Tag, Pilha, Caixa, RAIZ } = require('./ambiente')

const LARGURAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados/larguras_fonte.json'), 'utf8'))
// símbolos que saem da fonte larga do jogo (●, ⚡, ∞, ♥): no máximo 9 px
const largura = t => [...String(t).replace(/§./g, '')].reduce((a, c) => a + (LARGURAS[c] || LARGURAS[c.normalize('NFD')[0]] || (c.charCodeAt(0) > 0x2000 ? 9 : 6)), 0) - 1     // sem o espaço depois da última letra
const le = (ns, l) => JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets', ns, 'lang', l + '.json'), 'utf8'))
const LANG = Object.fromEntries(['en_us', 'es_es', 'pt_br'].map(l => [l, le('apocalypse', l)]))
const GUI = Object.fromEntries(['en_us', 'es_es', 'pt_br'].map(l => [l, le('kubejs', l)]))
const semCor = t => String(t).replace(/§./g, '')

// a tela inteira montada como no servidor dedicado: global.TS não traduz; no cliente ele é o de client_scripts/textos.js
function tela(idioma, o) {
  o = o || {}
  class Rotulo { setSelfPosition(x, y) { this.x = x; this.y = y } setTextSupplier(f) { this.f = f } setDropShadow() {} texto() { return String(this.f()) } }
  class Botao { constructor(x, y, w, h, tex) { Object.assign(this, { x, y, w, h, tex, dicas: [] }) } getTooltipTexts() { const d = this.dicas; return { clear: () => { d.length = 0 }, add: t => d.push(String(t)) } } desenha() { TEXTOS.length = 0; this.tex(null, -1, -1, this.x, this.y, this.w, this.h); return TEXTOS.slice() } }
  const TEXTOS = []
  class Escrito { setSupplier(f) { this.f = f; return this } setColor() { return this } setDropShadow() { return this } draw(g, mx, my, x, y, w) { TEXTOS.push([String(this.f()), w]) } }
  class Nada { draw() {} }
  const w = 'com.lowdragmc.lowdraglib.gui.', L = LANG[/^es/.test(idioma) ? 'es_es' : idioma]
  const s = carrega(['startup_scripts/textos_claves.js', 'startup_scripts/textos.js', 'startup_scripts/torre_monitoramento.js', 'server_scripts/torre_monitoramento.js'].concat(o.cliente ? ['client_scripts/textos.js'] : []), {
    java: { [w + 'widget.LabelWidget']: Rotulo, [w + 'widget.ButtonWidget']: Botao, [w + 'texture.TextTexture']: Escrito, [w + 'texture.ColorRectTexture']: Nada, [w + 'texture.ResourceTexture']: Nada,
      'net.minecraft.locale.Language': { getInstance: () => ({ getOrDefault: k => L[k] || k }) }, 'net.minecraft.client.resources.language.I18n': { exists: k => k in L } },
    globais: { Client: { options: { languageCode: idioma } }, JsonIO: { readString: p => fs.readFileSync(path.join(RAIZ, '..', p), 'utf8') } } })
  const T = s.global.TORRE, cfg = new Tag(Object.assign({ on: 1, faces: 15, filtro: 15, ia: 1, prio: 0, rs: 0 }, o.cfg)), widgets = []
  const trait = Object.assign({ arma: new Caixa(4), municao: new Caixa(4), municao_extra: new Caixa(8), energy: { getEnergyStored: () => 99900, getMaxEnergyStored: () => 100000 } }, o.traits)
  T.SLOTS_UPGRADE.forEach(n => { if (!trait[n]) trait[n] = new Caixa(1) })
  const m = { getDefinition: () => ({ id: () => T.ID }), getCustomData: () => ({ contains: () => true, getCompound: () => cfg }), getTraitByName: n => ({ storage: trait[n] }) }
  const rt = Object.assign({ ativa: true, combate: false, reparo: 0, pendente: 0, alcance: 40, feT: 1000, upg: { economia: 0.45 }, faces: [0, 1, 2, 3].map(() => ({ estado: 0, alvo: null })) }, o.rt)
  s.global.__rt = rt; s.roda('tmsRt = () => global.__rt; tmsPivo = () => null')
  const jogador = o.semIdioma ? {} : { getLanguage: () => idioma }
  s.dispara('ForgeEvents.onEvent', { machine: m, player: jogador, root: { getFirstWidgetById: () => null, addWidget: x => widgets.push(x) } }, 'com.lowdragmc.mbd2.common.machine.definition.config.event.MachineUIEvent')
  assert.deepEqual(s.log.error, [])
  // o cliente passa o rótulo por String.format: "%%" vira "%"
  return { s, T, rt, cfg, trait, rotulos: widgets.filter(x => x instanceof Rotulo), botoes: widgets.filter(x => x instanceof Botao), em: (x, y) => { const r = widgets.find(q => q instanceof Rotulo && q.x === x && q.y === y).texto(); assert.doesNotMatch(r.replace(/%%/g, ''), /%|\?/); return r.replace(/%%/g, '%') } }
}
const alvo = (nome, vida) => ({ distanceToSqr: () => 1600, getHealth: () => vida, getName: () => ({ getString: () => nome }) })
const G = { info: 145, x: 11, fim: 281, estado: 53, botaoFace: 144, upg: 244, upgFim: 281 }     // ver TM_GUI e GUI em scripts/gen_torre_art.py

describe('rótulos que o servidor escreve', () => {
  test('saem no idioma do jogador num servidor dedicado, e em inglês para quem joga em inglês', () => {
    const f = l => { const t = tela(l, { rt: { combate: true } }); t.rt.faces[1] = { estado: 1, alvo: alvo('Husk', 20) }; return [t.em(11, 148), t.em(11, 157), t.em(11, 166), t.em(53, 47), t.em(23, 52)].map(semCor) }
    assert.deepEqual(f('en_us'), ['● IN COMBAT', 'Target: Husk ♥20 · 40.0 m · E', '⚡ 99.9k/100k FE · -1,000 FE/t · saves 45%', 'Ready', 'E'])
    assert.deepEqual(f('es_es'), ['● EN COMBATE', 'Objetivo: Husk ♥20 · 40.0 m · E', '⚡ 99.9k/100k FE · -1,000 FE/t · ahorra 45%', 'Lista', 'E'])
    assert.deepEqual(f('pt_br'), ['● EM COMBATE', 'Alvo: Husk ♥20 · 40.0 m · L', '⚡ 99.9k/100k FE · -1,000 FE/t · economiza 45%', 'Pronta', 'L'])
    assert.deepEqual(f('es_ar'), f('es_es'))
  })
  test('o oeste é O nos dois, e sem saber o idioma a tela mostra o inglês', () => {
    const f = (l, o) => { const t = tela(l, o); t.rt.faces[3] = { estado: 1, alvo: alvo('Husk', 20) }; return semCor(t.em(11, 157)).slice(-1) + t.em(23, 94).slice(-1) }
    assert.deepEqual([f('en_us'), f('es_es'), f('pt_br'), f('es_es', { semIdioma: true })], ['WW', 'OO', 'OO', 'WW'])
  })
  for (const l of ['en_us', 'es_es', 'pt_br']) test('cabem na tela em ' + l + ' e nenhum estado fica em inglês', () => {
    const t = tela(l), cabe = (texto, max) => assert.ok(largura(texto) <= max, `${largura(texto)} > ${max}: ${texto}`), trocou = (texto, ingles) => { if (l !== 'en_us') assert.notEqual(semCor(texto), semCor(ingles)) }
    t.T.ESTADOS.forEach((e, i) => { t.rt.faces[0].estado = i; const x = t.em(53, 26); cabe(x, G.botaoFace - 3 - G.estado); trocou(x, e[0]) })
    for (const [on, ativa, combate] of [[1, false, false], [0, false, false], [1, true, true], [1, true, false]]) for (const reparo of [0, 2, 3]) {
      t.cfg.putInt('on', on); Object.assign(t.rt, { ativa, combate, reparo, pendente: 12345 }); const x = t.em(11, 148); cabe(x, G.fim - G.x); trocou(x, t.s.global.torreTexto({ getCustomData: () => ({ contains: () => true, getCompound: () => t.cfg }) }, 'estado'))
      if (reparo) assert.equal((x.match(/12,345/) || []).length, ativa && reparo === 2 ? 1 : 0)
    }
    Object.assign(t.rt, { ativa: true, combate: true, reparo: 0 }); cabe(t.em(11, 157), G.fim - G.x); cabe(t.em(11, 166), G.fim - G.x)
    t.rt.faces[1].alvo = alvo('MMMMMMMMMMMMMMMM', 1024); cabe(t.em(11, 157), G.fim - G.x)
    t.T.SLOTS_UPGRADE.forEach(n => t.trait[n].setItem(0, new Pilha({ upgrade_ia: 'kubejs:upgrade_torre_ia', upgrade_alcance: 'kubejs:upgrade_torre_alcance_3', upgrade_eficiencia: 'kubejs:upgrade_torre_eficiencia_3', upgrade_reparo: 'kubejs:upgrade_torre_reparo' }[n], 1)))
    for (const reparo of [0, 2, 3]) { t.rt.reparo = reparo; [0, 1, 2, 3].forEach(c => cabe(t.em(G.upg, 42 + 18 * c), G.upgFim - G.upg)) }
    if (l !== 'en_us') { t.rt.reparo = 0; assert.doesNotMatch([0, 3].map(c => t.em(G.upg, 42 + 18 * c)).join(), /On|Idle/) }
    cabe(GUI[l]['gui.kubejs.torre.municao'], 217 - 179); cabe(GUI[l]['gui.kubejs.torre.upgrades'], 283 - 224); cabe(GUI[l]['block.kubejs.torre_monitoramento'], 264 - 10)
  })
})

describe('botões e dicas (cliente)', () => {
  const tudo = (l, cfg) => { const t = tela(l, { cliente: true, cfg }); return t.botoes.map(b => ({ b, escrito: b.desenha(), dicas: b.dicas.slice() })) }
  for (const l of ['es_es', 'pt_br']) test('tudo traduzido e dentro do botão em ' + l, () => {
    for (const cfg of [{}, { ia: 0 }, { on: 0, faces: 0, filtro: 0, prio: 1, rs: 1 }, { prio: 2, rs: 2 }, { prio: 3 }]) {
      const en = tudo('en_us', cfg), tr = tudo(l, cfg); assert.equal(tr.length, 11)
      tr.forEach((q, i) => {
        q.escrito.forEach(([t, w], j) => { assert.ok(largura(t) <= w - (w > 60 ? 8 : 0), `${largura(t)} > ${w}: ${t}`); if (!/^RS: |Mutant/.test(semCor(en[i].escrito[j][0]))) assert.notEqual(t, en[i].escrito[j][0]) })
        assert.equal(q.dicas.length, en[i].dicas.length); assert.ok(q.dicas.length >= 3); q.dicas.forEach((t, j) => { assert.notEqual(t, en[i].dicas[j]); assert.doesNotMatch(t, /%|\b(On|Off|Click|face|the|first|with|redstone control)\b(?!:? )|: (closest|highest|fastest|works|ignores)/) })
      })
    }
  })
  test('a face diz o lado por extenso', () => {
    assert.equal(tudo('es_es')[2].dicas[1], '§7Cara Este: el arma de esta fila dispara hacia el lado este.')
    assert.equal(tudo('pt_br')[2].dicas[1], '§7Face Leste: a arma desta fileira atira para o lado leste.')
  })
})

describe('objetos', () => {
  test('as nove melhorias têm nome e descrição em inglês, espanhol e português', () => {
    const itens = {}
    const s = carrega(['startup_scripts/textos_claves.js', 'startup_scripts/textos.js', 'startup_scripts/torre_monitoramento.js'], { globais: { Text: (() => { const T = k => { const o = { k, toString: () => k }; ['gray', 'darkGray', 'white'].forEach(c => { o[c] = () => o }); return o }; return { translate: T, of: T } })() } })
    s.dispara('StartupEvents.registry', { create: id => { const b = { dicas: [] }; itens[id] = b; const p = new Proxy({}, { get: (t, k) => v => { if (k === 'displayName') b.nome = v; if (k === 'tooltip') b.dicas.push(v); return p } }); return p } }, 'item')
    const ids = Object.keys(itens); assert.equal(ids.length, 9)
    for (const id of ids) {
      assert.ok(itens[id].dicas.length)
      for (const l of ['es_es', 'pt_br']) {
        assert.ok(GUI[l]['item.kubejs.' + id] && GUI[l]['item.kubejs.' + id] !== itens[id].nome, id + ' ' + l)
        itens[id].dicas.forEach(d => { assert.ok(d.k && LANG.en_us[d.k], id + ': dica fixa em inglês: ' + d); assert.ok(LANG[l][d.k] && LANG[l][d.k] !== LANG.en_us[d.k], d.k + ' ' + l) })
      }
    }
  })
  test('nenhuma chave da torre fica igual ao inglês, fora as letras e o RS', () => {
    const igual = l => Object.keys(LANG.en_us).filter(k => /^apocalypse\.torre\./.test(k) && LANG[l][k] === LANG.en_us[k] && !/letter_|\.rs$/.test(k)).concat(Object.keys(GUI.en_us).filter(k => /gui\.kubejs\.torre|upgrades_torre/.test(k) && (GUI[l][k] || GUI.en_us[k]) === GUI.en_us[k]))
    assert.deepEqual([igual('es_es'), igual('pt_br')], [[], []])
  })
})
