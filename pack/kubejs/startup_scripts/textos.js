// priority: 8000
// Textos que salen de una tabla del codigo. global.TXT_CLAVES (textos_claves.js, generado) dice que clave tiene cada texto en ingles.
// TR(x): componente traducible para chat y tooltips; lo que no conoce vuelve como cadena. TXT.busca da [colores, clave, argumentos] o null.
const TXT = { moldes: [], cache: {}, n: 0 }
global.TXT = TXT
Object.keys(global.TXT_CLAVES).forEach(t => {
  if (!/%\d\$s/.test(t)) return
  var fijo = t.replace(/%\d\$s/g, '').length
  TXT.moldes.push([fijo, new RegExp('^' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%\\\$/g, '%$').replace(/%\d\\\$s/g, '([\\s\\S]*?)').replace(/%%/g, '%') + '$'), global.TXT_CLAVES[t]])
})
TXT.moldes.sort((a, b) => b[0] - a[0])       // el molde con mas texto fijo primero
TXT.busca = s => {
  s = String(s)
  if (TXT.cache[s] !== undefined) return TXT.cache[s]
  if (TXT.n++ > 3000) { TXT.cache = {}; TXT.n = 0 }
  var c = (s.match(/^(§.)+/) || [''])[0], t = s.substring(c.length), k = global.TXT_CLAVES[t.replace(/%/g, '%%')], r = null
  if (k !== undefined) r = [c, k, []]
  else if (/[A-Za-z]{3}/.test(t)) for (var i = 0; i < TXT.moldes.length; i++) { var m = TXT.moldes[i][1].exec(t); if (m) { r = [c, TXT.moldes[i][2], Array.from(m).slice(1)]; break } }
  return TXT.cache[s] = r
}
global.TR = x => {
  if (x == null || typeof x == 'number') return String(x)
  if (typeof x != 'string' && !/^[^{]*$/.test(String(x))) return x      // ya es un componente
  var r = TXT.busca(x)
  if (r == null) return String(x)
  var c = r[2].length ? Text.translate(r[1], r[2].map(a => global.TR(a))) : Text.translate(r[1])
  // el color va en el estilo: un "§7" en un trozo aparte no pinta el trozo siguiente
  for (var i = 0; i < r[0].length; i += 2) { var m = TXT.COR[r[0].charAt(i + 1)]; if (m) c = c[m]() }
  return c
}
TXT.COR = { 0: 'black', 1: 'darkBlue', 2: 'darkGreen', 3: 'darkAqua', 4: 'darkRed', 5: 'darkPurple', 6: 'gold', 7: 'gray', 8: 'darkGray', 9: 'blue', a: 'green', b: 'aqua', c: 'red', d: 'lightPurple', e: 'yellow', f: 'white', l: 'bold', o: 'italic', n: 'underlined', m: 'strikethrough', k: 'obfuscated' }
global.TS = x => String(x)       // el cliente la reemplaza (client_scripts/textos.js)
// Traduce una cadena entera. da(clave) devuelve el texto en el idioma que toca, o null si no lo tiene
TXT.arma = (s, da) => {
  s = String(s)
  var r = TXT.busca(s), t = r == null ? null : da(r[1])
  if (t != null) { t = String(t); r[2].forEach((a, i) => { t = t.split('%' + (i + 1) + '$s').join(TXT.arma(a, da)) }); return r[0] + t.replace(/%%/g, '%') }
  var i = r == null ? s.indexOf(' §8· ', 1) : -1       // un renglon armado de partes: cada una tiene su clave
  return i > 0 ? TXT.arma(s.substring(0, i), da) + TXT.arma(s.substring(i), da) : s
}
// TL(jugador, x) y TK(jugador, clave): lo mismo desde el servidor, en el idioma de ese jugador. Hace falta cuando el servidor manda
// la cadena ya escrita (las etiquetas de la torre): en un servidor dedicado global.TS no traduce.
TXT.idiomas = {}
TXT.tabla = l => {
  l = String(l).toLowerCase(); l = l.indexOf('es_') == 0 ? 'es_es' : l.indexOf('pt_') == 0 ? 'pt_br' : 'en_us'
  if (TXT.idiomas[l] === undefined) {
    try { TXT.idiomas[l] = JSON.parse(String(JsonIO.readString('kubejs/assets/apocalypse/lang/' + l + '.json'))) } catch (e) { TXT.idiomas[l] = {}; console.error('[Apocalypse] textos: ' + l + ': ' + e) }
  }
  return TXT.idiomas[l]
}
TXT.lengua = jugador => jugador && jugador.getLanguage ? jugador.getLanguage() : 'en_us'
global.TK = (jugador, clave) => { var t = TXT.tabla(TXT.lengua(jugador))[clave]; return t === undefined ? null : t }
global.TL = (jugador, x) => TXT.arma(x, k => global.TK(jugador, k))
