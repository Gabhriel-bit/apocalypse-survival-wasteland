// Parte o papel de cada lugar em páginas de livro. Uma página do jogo tem 14 linhas de 114 pixels; o que passa disso some sem aviso.
//
// - O livro guarda só chaves de tradução, porque dois jogadores com idiomas diferentes podem ler o mesmo. Por isso todos os idiomas têm o mesmo número de páginas:
//   o do idioma que precisa de mais. O servidor conta (notaLivro, notas_lugares.js) e o cliente cria os textos <chave>.note.p1, p2... (notas_paginas_textos.js), os dois com esta conta.
// - O corte cai entre parágrafos; se não dá, entre linhas, nunca dentro de uma palavra. A última página não fica só com a assinatura, a não ser que não haja outro jeito.
// Dentro de função chamada várias vezes é var, não const/let (Rhino).

global.NOTA_PAG = { LARGURA: 114, LINHAS: 14, IDIOMAS: ['en_us', 'es_es', 'pt_br'], textos: null, feitas: {} }
// largura de cada letra na fonte do pack (jogo 1.20.1 + pacote Interface); o que não está aqui mede 6
;(function () {
// (letras com acento em \u: scripts/confere_ingles.py as leria como texto em português)
  var m = {}, w = {
    2: "!',.:;i|\u00a1\u00a6\u00b7\u0131", 3: '`l\u00b4\u00ec\u00ed\u012f\u013a\u013c\u2018\u2019', 4: ' "()*I[]t{}\u00a8\u00b9\u00cc\u00cd\u00ce\u00cf\u00ee\u00ef\u012a\u012b\u012e\u0130\u013e\u0140\u0163\u0167', 5: '<>fk\u00aa\u00b0\u00b2\u00b3\u00ba\u0128\u0129\u012c\u012d\u0133\u0137\u0138\u0142\u0165\u201c\u201d', 7: '@~\u00ab\u00b6\u00bb\u00d0\u0110\u0111\u0127\u0141\u2013', 8: '\u00a4\u00a9\u00ae\u00bc\u00bd\u00be\u010f\u0126\u0149\u2026', 9: '\u2014', 10: '\u00c6\u00e6\u0152\u0153'
  }
  Object.keys(w).forEach(n => { String(w[n]).split('').forEach(c => { m[c] = Number(n) }) })
  global.NOTA_PAG.LETRA = m
})()

global.notaLargura = function (t) {
  var s = String(t).replace(/§./g, ''), n = 0, i, w
  for (i = 0; i < s.length; i++) { w = global.NOTA_PAG.LETRA[s.substring(i, i + 1)]; n += w == null ? 6 : w }
  return n
}
// as linhas como o jogo as quebra: { t: texto, p: número do parágrafo }
global.notaLinhas = function (texto) {
  var r = [], ps = String(texto).split('\n'), i, j, l, q, v
  for (i = 0; i < ps.length; i++) {
    v = ps[i].split(' '); l = v[0]
    for (j = 1; j < v.length; j++) { q = l + ' ' + v[j]; if (global.notaLargura(q) > global.NOTA_PAG.LARGURA) { r.push({ t: l, p: i }); l = v[j] } else l = q }
    r.push({ t: l, p: i })
  }
  return r
}
// linhas a..b-1 sem os espaços em branco das pontas
global.notaCorte = function (L, a, b) {
  while (a < b && L[a].t.trim() == '') a++
  while (b > a && L[b - 1].t.trim() == '') b--
  return [a, b]
}
// o texto em exatamente n páginas, ou null se não cabe
global.notaReparte = function (texto, n) {
  var L = global.notaLinhas(texto), M = global.NOTA_PAG.LINHAS, feito = {}
  function pagina(a, b) {                                                             // quanto custa esta página; -1 se não vale
    var c = global.notaCorte(L, a, b), h = c[1] - c[0], v
    if (h < 1 || h > M) return -1
    v = (M - h) * (M - h)
    if (a > 0 && b == L.length && h < 3) v += 400 * (3 - h)                           // a assinatura sozinha
    if (b < L.length && L[b - 1].t.trim() != '' && L[b].t.trim() != '') {
      if (L[b].p != L[b - 1].p) v += 40
      else {
        v += 150
        if (b < 2 || L[b - 2].p != L[b].p) v += 80                                    // uma linha solta do parágrafo, no fim da página ou no começo da outra
        if (b + 1 >= L.length || L[b + 1].p != L[b].p) v += 80
      }
    }
    return v
  }
  function melhor(a, k) {
    var id = a + '/' + k, b, v, resto, r = null
    if (feito[id] !== undefined) return feito[id]
    if (k == 1) { v = pagina(a, L.length); r = v < 0 ? null : { v: v, c: [[a, L.length]] } }
    else for (b = a + 1; b < L.length; b++) {
      v = pagina(a, b); if (v < 0) continue
      resto = melhor(b, k - 1); if (resto == null) continue
      if (r == null || v + resto.v < r.v) r = { v: v + resto.v, c: [[a, b]].concat(resto.c) }
    }
    feito[id] = r
    return r
  }
  var m = melhor(0, n)
  if (m == null) return null
  return m.c.map(q => {
    var c = global.notaCorte(L, q[0], q[1]), t = L[c[0]].t, i
    for (i = c[0] + 1; i < c[1]; i++) t += (L[i].p == L[i - 1].p ? ' ' : '\n') + L[i].t
    return t
  })
}
// { en_us: [páginas], es_es: [...], pt_br: [...] }, todos com o mesmo número; null se falta o texto ou ele não se deixa partir
global.notaParte = function (textos) {
  var I = global.NOTA_PAG.IDIOMAS, n, i, r, p
  for (i = 0; i < I.length; i++) if (!textos[I[i]]) return null
  for (n = 1; n <= 8; n++) {
    r = {}
    for (i = 0; i < I.length; i++) { p = global.notaReparte(textos[I[i]], n); if (p == null) break; r[I[i]] = p }
    if (i == I.length) return r
  }
  return null
}
global.notaPaginas = function (chave) {
  var N = global.NOTA_PAG, t = {}
  if (N.feitas[chave] !== undefined) return N.feitas[chave]
  if (N.textos == null) {
    var lidos = {}
    N.IDIOMAS.forEach(i => { lidos[i] = JSON.parse(String(JsonIO.readString('kubejs/assets/apocalypse_story/lang/' + i + '.json'))) })
    N.textos = lidos
  }
  N.IDIOMAS.forEach(i => { t[i] = N.textos[i]['apocalypse.place.' + chave + '.note'] })
  N.feitas[chave] = global.notaParte(t)
  return N.feitas[chave]
}
