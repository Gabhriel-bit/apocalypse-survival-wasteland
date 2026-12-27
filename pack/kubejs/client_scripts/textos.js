// priority: 8000
// TS(x): el texto de una pantalla propia en el idioma del jugador. Las pantallas dibujan cadenas, no componentes.
// El texto se lee de Language: I18n.get formatea sin valores y devuelve "Format error" si hay un %1$s.
const TXTC = { I18n: Java.loadClass('net.minecraft.client.resources.language.I18n'), Lingua: Java.loadClass('net.minecraft.locale.Language'), cache: {}, n: 0, idioma: '' }
global.TS = x => {
  var s = String(x), l = String(Client.options.languageCode)
  if (l != TXTC.idioma || TXTC.n > 3000) { TXTC.idioma = l; TXTC.cache = {}; TXTC.n = 0 }
  if (TXTC.cache[s] !== undefined) return TXTC.cache[s]
  TXTC.n++
  var r = global.TXT.busca(s), t = s
  if (r != null && TXTC.I18n.exists(r[1])) { t = String(TXTC.Lingua.getInstance().getOrDefault(r[1])); r[2].forEach((a, i) => { t = t.split('%' + (i + 1) + '$s').join(global.TS(a)) }); t = r[0] + t.replace(/%%/g, '%') }
  else if (r == null && s.indexOf(' §8· ') > 0) { var i = s.indexOf(' §8· '); t = global.TS(s.substring(0, i)) + global.TS(s.substring(i)) }      // un renglon armado de partes: cada una tiene su clave
  return TXTC.cache[s] = t
}
