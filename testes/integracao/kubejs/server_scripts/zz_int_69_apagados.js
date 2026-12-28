// Integração: os aparelhos que o mapa põe estão apagados. Pergunta ao jogo quanta luz dá cada bloco (a tabela de aparelhos_apagados.test.js) e procura televisor, geladeira e abajur acesos nas ruas de Larkin
const APG_LUZ = { oldtv_2: 6, crt_2: 6, fridge_2: 5, tablelamp: 10, streetlamp_1: 15, streetlamp_2: 15, floodlight: 15, floodlight_2: 15, floodlight_3: 15, spotlight: 15, roundlamps: 15, fluorescentlamp_1: 15 }
const APG_APAGADOS = 'oldtv oldtv_3 crt crt_3 fridge tablelamp_3 tablelamp_4 streetlamp_3 streetlamp_4 floodlight_4 floodlight_5 floodlight_6 spotlight_2 roundlamps_2 roundlamps_3 fluorescentlamp_2 fluorescentlamp_3 trafficlight trafficlight_2 vendingmachine vendingmachine_4 arcadegame atm atm_2 monitor microwaveoven radio cashregister theserver'.split(' ')
function apgLuz(id) { return Number(Block.getBlock(id).defaultBlockState().getLightEmission()) }
function apgNome(e) { return String(e.getBlock().getId()) }

intSuite('apagados', c => {
  var L = c.level, passos = [], i, R = 7, C = null, soma = { oldtv: 0, oldtv_2: 0, oldtv_3: 0, crt_2: 0, fridge: 0, fridge_2: 0, tablelamp: 0, chunks: 0 }, solto = [], postes = 0, semGer = []
  passos.push([0, () => {
    c.igual('os acesos dão a luz da tabela', Object.keys(APG_LUZ).filter(k => apgLuz('doomsday_decoration:' + k) != APG_LUZ[k]).join(' '), '')
    c.igual('os apagados não dão luz', APG_APAGADOS.filter(k => apgLuz('doomsday_decoration:' + k) != 0).join(' '), '')
    C = global.ciudadAvenidas ? VD.antes.haven : null; c.ok('Larkin tem lugar', !!C, String(C))
  }])
  // uma fileira de chunks por passo, para não parar o servidor
  for (i = -R; i <= R; i++) passos.push([1, (a => () => {
    var es = e => /decoration:(oldtv|crt_2|fridge|tablelamp$|streetlamp_|floodlight|generator$)/.test(apgNome(e)), b, h, s, q, x, y, z, e, n, Y, luz, ger
    for (b = -R; b <= R; b++) {
      q = L.getChunk((C[0] >> 4) + a, (C[1] >> 4) + b); soma.chunks++; s = q.getSections(); luz = []; ger = []
      for (h = q.getSectionIndex(48); h <= q.getSectionIndex(127); h++) {
        if (!s[h].maybeHas(es)) continue
        for (x = 0; x < 16; x++) for (y = 0; y < 16; y++) for (z = 0; z < 16; z++) {
          e = s[h].getBlockState(x, y, z); if (!es(e)) continue
          n = apgNome(e).split(':')[1]; if (soma[n] !== undefined) soma[n]++
          if (/^(streetlamp_[12]|floodlight(_[23])?)$/.test(n)) luz.push([x, z]); else if (/^(streetlamp|floodlight)/.test(n)) postes++; else if (n == 'generator') ger.push([x, z])
          Y = q.getSectionYFromSectionIndex(h) * 16 + y
          if (n == 'oldtv_3' && L.getBlockState(new INT_BlockPos(((C[0] >> 4) + a) * 16 + x, Y - 1, ((C[1] >> 4) + b) * 16 + z)).isAir()) solto.push(x + ',' + Y + ',' + z)
        }
      }
      luz.forEach(l => { if (!ger.some(g => Math.max(Math.abs(g[0] - l[0]), Math.abs(g[1] - l[1])) <= 8)) semGer.push('chunk ' + ((C[0] >> 4) + a) + ' ' + ((C[1] >> 4) + b) + ' em ' + l) })      // a peça de rua cabe num chunk, com o gerador dentro
    }
  })(i)])
  passos.push([1, () => {
    c.ok('olhou as ruas de Larkin', soma.chunks == (2 * R + 1) * (2 * R + 1) && soma.oldtv > 0, JSON.stringify(soma))
    c.igual('nenhum televisor nem computador aceso', soma.oldtv_2 + soma.crt_2, 0)
    c.igual('nenhuma geladeira aberta nem abajur aceso', soma.fridge_2 + soma.tablelamp, 0)
    c.ok('há postes na rua', postes > 0, postes); c.igual('nenhum poste nem refletor aceso sem gerador', semGer.join(' | '), '')
    c.igual('nenhum televisor quebrado no ar', solto.join(' '), '')
  }])
  return passos
})
