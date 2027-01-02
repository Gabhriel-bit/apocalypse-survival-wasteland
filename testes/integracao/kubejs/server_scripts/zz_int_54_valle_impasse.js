// O vale manda o Lost Cities esquecer o que calculou enquanto outras linhas geram terreno. Com City.cleanCache() a linha principal e uma delas se esperavam para sempre, e o mundo congelava ao abrir (01/01/2027).
// Aqui o choque é forçado: várias linhas calculam zonas da cidade sem parar, e a limpeza roda a cada tick no meio delas. Sem o conserto, o servidor trava na primeira ou na segunda limpeza e esta suíte não termina.
const IMP_Campos = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), IMP_LISTAS = ['predefinedCityMap', 'predefinedBuildingMap', 'predefinedStreetMap', 'OCCUPIED_CHUNKS_BUILDING', 'OCCUPIED_CHUNKS_STREET']
function impListas() { return IMP_LISTAS.map(n => IMP_Campos.readStaticField(VD_City, n, true)) }

intSuite('valle_impasse', c => {
  var lv = c.level, passos = [], i, VOLTAS = 80, LINHAS = 24, zona = [], feitas = 0, limpas = 0, pior = 0, total = 0, nova = 0, L = 32, vazias = 0
  // zonas longe do mapa, uma nova por cada que termina: a memória de estilos nunca fica parada
  var pede = () => { zona = zona.filter(q => { if (!VD_Adelanto.zona(vdPerfil(lv), vdPerfil(lv).getType(), q, 2000, L)) return true; feitas++; return false }); while (zona.length < LINHAS) { nova++; zona.push(2000 + nova * L); VD_Adelanto.zona(vdPerfil(lv), vdPerfil(lv).getType(), 2000 + nova * L, 2000, L) } }
  c.folga = 420000
  passos.push([20, () => { if ((VD.C || VD.falta) && !(c.v.n > 300)) { c.v.n = (c.v.n || 0) + 1; c.i-- } }])      // o vale deste mundo: o mesmo passo se repete até ficar pronto
  passos.push([0, () => { c.ok('o mod que calcula noutra linha está instalado', VD_Adelanto != null); c.ok('o vale está pronto', VD.r != null && !VD.C && !VD.falta, VD.fase); c.server.runCommandSilent('forceload add 3200 3200 3440 3440'); pede() }])
  for (i = 0; i < VOLTAS; i++) passos.push([1, () => {
    pede(); var t = vdNanos(); vdOlvida(lv); t = (vdNanos() - t) / 1e6; limpas++; total += t; pior = Math.max(pior, t); if (impListas().some(m => m == null)) vazias++
    if (limpas == 1 || limpas % 20 == 0) console.info('[IMPASSE] ' + limpas + ' limpezas, ' + feitas + ' zonas')
  }])
  passos.push([0, () => {
    console.info('[IMPASSE] ' + limpas + ' limpezas com ' + LINHAS + ' zonas em cálculo: ' + (total / limpas).toFixed(1) + ' ms cada uma, a pior ' + pior.toFixed(1) + ' ms; ' + feitas + ' zonas terminadas')
    c.igual('fez todas as limpezas', limpas, VOLTAS); c.ok('as outras linhas andaram enquanto isso', feitas > 0, feitas); c.igual('as listas do Lost Cities nunca ficaram vazias', vazias, 0); c.server.runCommandSilent('forceload remove 3200 3200 3440 3440')
  }])
  passos.push([20, () => { zona = zona.filter(q => !VD_Adelanto.zona(vdPerfil(lv), vdPerfil(lv).getType(), q, 2000, L)); if (zona.length && !(c.v.m > 90)) { c.v.m = (c.v.m || 0) + 1; c.i-- } }])
  // as listas postas à mão têm de ser iguais às que o Lost Cities monta sozinho
  passos.push([0, () => {
    var t = vdNanos(); vdOlvida(lv); console.info('[IMPASSE] sem ninguém calculando: ' + ((vdNanos() - t) / 1e6).toFixed(1) + ' ms'); var pv = vdPerfil(lv), q = new VD_CC(pv.getType(), 0, 0), nossas = impListas(), dele
    c.igual('ninguém mais calculando', zona.length, 0); IMP_LISTAS.forEach(n => IMP_Campos.writeStaticField(VD_City, n, null, true))
    VD_City.getPredefinedCity(lv, q); VD_City.getPredefinedBuildingAtTopLeft(lv, q); VD_City.getPredefinedStreet(lv, q); VD_City.isChunkOccupied(pv, q); dele = impListas()
    IMP_LISTAS.forEach((n, j) => { c.ok(n + ': igual à do Lost Cities', dele[j].equals(nossas[j]) && Number(dele[j].size()) > 0, nossas[j].size() + ' e ' + dele[j].size()) })
    c.igual('Larkin continua com todas as peças', vdRevisa(lv), 0)
  }])
  return passos
})
