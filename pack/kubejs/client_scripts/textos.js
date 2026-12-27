// priority: 8000
// TS(x): el texto de una pantalla propia en el idioma del jugador. Las pantallas dibujan cadenas, no componentes.
// El texto se lee de Language: I18n.get formatea sin valores y devuelve "Format error" si hay un %1$s.
const TXTC = { I18n: Java.loadClass('net.minecraft.client.resources.language.I18n'), Lingua: Java.loadClass('net.minecraft.locale.Language'), cache: {}, n: 0, idioma: '' }
global.TS = x => {
  var s = String(x), l = String(Client.options.languageCode)
  if (l != TXTC.idioma || TXTC.n > 3000) { TXTC.idioma = l; TXTC.cache = {}; TXTC.n = 0 }
  if (TXTC.cache[s] !== undefined) return TXTC.cache[s]
  TXTC.n++
  return TXTC.cache[s] = String(global.TXT.arma(s, k => TXTC.I18n.exists(k) ? TXTC.Lingua.getInstance().getOrDefault(k) : null))      // String(): lo armado con + es ConsString y el LDLib espera String
}
