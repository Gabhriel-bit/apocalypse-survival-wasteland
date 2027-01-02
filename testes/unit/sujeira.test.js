// Sujeira da interface: regras, tempos e arquivos, sem abrir o jogo
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '..', '..', 'pack/kubejs'), lee = f => fs.readFileSync(path.join(K, f), 'utf8'), INI = 'startup_scripts/sujeira.js'
// `global` imita o mapa Java do jogo: ler uma chave com null derruba o cliente
function mundo() { const c = vm.createContext({ console, Date, Math, Object, Number, Platform: { isClientEnvironment: () => false }, ForgeEvents: { onEvent() {} } }); c.global = new Proxy({}, { get(o, k) { if (typeof k == 'string' && k in o && o[k] === null) throw new Error('global.' + k + ' es null'); return o[k] } }); vm.runInContext(lee(INI), c); return c.global }
const S = mundo().SUC, T0 = 100000
const mata = (r, n, d, t0 = T0) => { let av = 0; for (let i = 0; i < n; i++) if (S.suma(r, 'b', S.puntos(d), t0 + i * 20)) av++; return av }
test('de perto mancha mais que de longe', () => { const a = S.nuevo(), b = S.nuevo(); mata(a, 14, 2); mata(b, 14, 30); assert.equal(a.b, 3); assert.equal(b.b, 0); mata(b, 8, 30); assert.equal(b.b, 1) })
test('uma horda de 100 mortes avisa no máximo quatro vezes', () => { const r = S.nuevo(); assert.equal(mata(r, 100, 2), 4); assert.equal(r.b, 4) })
test('nunca passa de 4 nem fica abaixo de 0', () => { const r = S.nuevo(); mata(r, 1000, 1); assert.equal(S.nivel(r, 'b', T0 + 20000), 4); assert.equal(S.nivel(r, 'b', T0 + 1e7), 0) })
test('sozinha: primeiro seca e depois sai, um nível por vez', () => {
  const r = S.nuevo(); mata(r, 30, 2); const t = r.tb
  assert.equal(S.seca(r, t), 0); assert.equal(S.seca(r, t + S.SECA), 1); assert.equal(S.nivel(r, 'b', t + S.SECA), 4)
  let antes = 4; for (let k = t; k < t + 60000; k += 100) { const n = S.nivel(r, 'b', k); assert.ok(antes - n <= 1); antes = n }; assert.equal(antes, 0)
})
test('na água baixa um nível a cada 3 segundos, não de uma vez; passada a cada 40 ticks', () => { const r = S.nuevo(); mata(r, 30, 2); let t = r.tb + 40, h = []; for (let i = 0; i < 12; i++, t += 40) { S.control(r, { agua: true }, t); h.push(S.nivel(r, 'b', t)) } ; assert.equal(h[0], 3); assert.equal(h[1], 3); assert.equal(h.at(-1), 0); for (let i = 1; i < h.length; i++) assert.ok(h[i - 1] - h[i] <= 1) })
test('a chuva lava mais devagar que a água, e o sangue mais devagar que o barro', () => {
  const tarda = (q, e) => { const r = S.nuevo(); r.b = r.m = 4; r.tb = r.tm = T0; let t = T0 + 40; while (S.nivel(r, q, t) > 0) { S.control(r, e, t); t += 40 } return t - T0 }
  const ag = tarda('b', { agua: true }), lb = tarda('b', { lluvia: true }), lm = tarda('m', { lluvia: true }); assert.ok(ag < lm && lm < lb, [ag, lm, lb].join())
})
test('entrar e sair da chuva não lava de uma vez', () => { const r = S.nuevo(); r.b = 4; r.tb = T0; for (let i = 0; i < 10; i++) { S.control(r, { lluvia: true }, T0 + i * 1300); S.control(r, {}, T0 + i * 1300 + 40) } assert.equal(r.b, 4) })
test('agachar suja, mas sozinho não passa de sujo', () => { const r = S.nuevo(); for (let i = 0; i < 2000; i++) S.control(r, { agachado: true }, T0 + i * 40); assert.equal(S.nivel(r, 'm', T0 + 80000), 2); assert.equal(S.nivel(r, 'b', T0), 0) })
test('uma mancha velha volta a ficar fresca ao matar, com um só aviso', () => { const r = S.nuevo(); mata(r, 2, 2); const t = r.tb + S.SECA; assert.equal(S.seca(r, t), 1); assert.equal(mata(r, 3, 30, t), 1); assert.equal(S.seca(r, t), 0) })
test('o pano limpa tudo; dormir seca e baixa um', () => { const r = S.nuevo(); mata(r, 30, 2); S.duerme(r, T0 + 900); assert.equal(S.nivel(r, 'b', T0 + 900), 3); assert.equal(S.seca(r, T0 + 900), 1); assert.equal(S.limpia(r, T0 + 1000), true); assert.equal(S.nivel(r, 'b', T0 + 1000), 0); assert.equal(S.limpia(r, T0 + 1001), false) })
test('a opção desligada dá zero e a baixa, a metade', () => { const r = S.nuevo(); mata(r, 30, 2); const v = o => S.valor(r, T0 + 700, 18000, o); assert.equal(v(0).nivel, 0); assert.equal(v(.5).sangre, 2); assert.equal(v(1).sangre, 4); assert.equal(v(0).noche, 1) })
test('servidor e cliente dão o mesmo com o que viaja', () => { const r = S.nuevo(); mata(r, 17, 2); const c = Object.assign(S.nuevo(), { b: r.b, m: r.m, tb: r.tb, tm: r.tm, w: r.w }); for (let k = 0; k < 60000; k += 777) assert.equal(S.nivel(c, 'b', T0 + k), S.nivel(r, 'b', T0 + k)) })
test('nada por tick e sem null em global', () => { const s = [INI, 'client_scripts/sujeira_cliente.js', 'server_scripts/sujeira_servidor.js'].map(lee).join('\n'); assert.ok(!/ServerEvents\.tick|PlayerEvents\.tick|ClientEvents\.tick|LevelEvents\.tick/.test(s)); assert.ok(!/global\.\w+ = null/.test(s)) })
test('as oito camadas nas duas versões e os textos nos três idiomas', () => { for (const t of ['barro', 'sangre']) for (const n of [1, 2, 3, 4]) { const b = fs.readFileSync(path.join(K, `assets/kubejs/textures/gui/suciedad/${t}_${n}.png`)); assert.equal(b.readUInt32BE(16), 640); assert.equal(b.readUInt32BE(20), 400); assert.ok(fs.existsSync(path.join(K, `assets/kubejs/textures/gui/suciedad_px/${t}_${n}.png`))) } for (const l of ['en_us', 'es_es', 'pt_br']) { const L = JSON.parse(lee(`assets/apocalypse_sujeira/lang/${l}.json`)); for (const k of ['off', 'low', 'full', 'needs_water']) assert.ok(L['hud.apocalypse.grime_' + k], l + k) } })
test('as armadilhas do Rhino que já custaram reinícios não estão', () => { const s = [INI, 'client_scripts/sujeira_cliente.js', 'server_scripts/sujeira_servidor.js'].map(lee).join('\n').replace(/\/\/.*/g, ''); for (const m of [/(?<!getLevelData\(\))\.getGameTime\(/, /\.level\(\)/, /distanceToSqr|distanceToEntity/, /getUUID/, /\.tickCount/]) assert.ok(!m.test(s), String(m)) })
test('a passada de 40 ticks do progressao.js chama a sujeira uma vez por jogador', () => { const s = lee('server_scripts/progressao.js'); assert.equal(s.split('sucControla(p)').length, 2); assert.ok(s.indexOf('sucControla(p)') > s.indexOf('progTick % 40 != 0')) })
