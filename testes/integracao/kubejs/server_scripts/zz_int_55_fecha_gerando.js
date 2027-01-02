// Fechar o mundo enquanto outras linhas calculam a cidade. O Lost Cities limpa a memória no ServerStoppingEvent, e o servidor ficava parado para sempre (01/01/2027, na primeira tentativa); startup_scripts/valle_nace.js evita.
// fecha_antes deixa o cálculo andando até o servidor parar. fecha_depois, no mesmo mundo, vê se o fechamento chegou a salvar: um servidor travado é derrubado e não salva. Uso: --suites fecha_antes
const FEG = { on: false, zonas: [], n: 0 }, FEG_F = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), FEG_H = Java.loadClass('java.util.concurrent.ConcurrentHashMap'), FEG_M = Java.loadClass('com.google.common.collect.MapMaker'), FEG_L = Java.loadClass('mcjty.lostcities.setup.ForgeEventHandlers')
function fegEstilos(mapa) { FEG_F.writeField(FEG_F.readStaticField(VD_City, 'CITY_STYLE_CACHE', true), 'cache', mapa, true) }
ServerEvents.tick(event => {
  if (!FEG.on) return
  var lv = event.server.overworld(), t = vdPerfil(lv).getType()
  FEG.zonas = FEG.zonas.filter(q => !VD_Adelanto.zona(vdPerfil(lv), t, q, 2000, 32))
  while (FEG.zonas.length < 24) { FEG.n++; FEG.zonas.push(4000 + FEG.n * 32); VD_Adelanto.zona(vdPerfil(lv), t, 4000 + FEG.n * 32, 2000, 32) }
})
// antes de parar, a limpeza inteira do Lost Cities 60 vezes, com a mesma troca que valle_nace.js faz ao fechar e ao abrir
intSuite('fecha_antes', c => { c.folga = 300000; var feitas = 0, pior = 0, passos = []; for (var i = 0; i < 60; i++) passos.push([1, () => { var t = vdNanos(); fegEstilos(new FEG_M().weakValues().makeMap()); FEG_L.cleanUp(); fegEstilos(new FEG_H()); pior = Math.max(pior, (vdNanos() - t) / 1e6); feitas++ }]); return [
  [0, () => { c.server.persistentData.putInt('fegFechou', 0); c.server.runCommandSilent('save-all flush'); c.server.runCommandSilent('forceload add 3200 3200 3440 3440'); FEG.on = true }]].concat(passos).concat([
  [40, () => { c.server.persistentData.putInt('fegFechou', 1); c.ok('há zonas em cálculo ao fechar', FEG.zonas.length == 24, FEG.n); c.igual('o Lost Cities limpou tudo 60 vezes sem parar', feitas, 60); console.info('[FECHA] a limpeza mais lenta: ' + pior.toFixed(0) + ' ms, ' + FEG.n + ' zonas pedidas') }]
]) })
intSuite('fecha_depois', c => [[0, () => {
  var F = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), m = F.readField(F.readStaticField(VD_City, 'CITY_STYLE_CACHE', true), 'cache', true)
  c.igual('o servidor fechou e salvou', c.server.persistentData.getInt('fegFechou'), 1)
  c.igual('com o mundo aberto, a memória de estilos é a normal', String(m.getClass().getName()), 'java.util.concurrent.ConcurrentHashMap'); c.server.runCommandSilent('forceload remove 3200 3200 3440 3440')
}]])
