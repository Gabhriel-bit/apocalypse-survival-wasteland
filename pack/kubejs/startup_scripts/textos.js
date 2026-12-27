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
  return r[0] ? Text.of(r[0]).append(c) : c
}
global.TS = x => String(x)       // el cliente la reemplaza (client_scripts/textos.js)
