// Fechar o mundo enquanto outras linhas calculam a cidade. O Lost Cities limpa a memória no ServerStoppingEvent, e o servidor ficava parado para sempre (01/01/2027, na primeira tentativa); startup_scripts/valle_nace.js evita.
// fecha_antes deixa o cálculo andando até o servidor parar. fecha_depois, no mesmo mundo, vê se o fechamento chegou a salvar: um servidor travado é derrubado e não salva. Uso: --suites fecha_antes
const FEG = { on: false, zonas: [], n: 0 }
ServerEvents.tick(event => {
  if (!FEG.on) return
  var lv = event.server.overworld(), t = vdPerfil(lv).getType()
  FEG.zonas = FEG.zonas.filter(q => !VD_Adelanto.zona(vdPerfil(lv), t, q, 2000, 32))
  while (FEG.zonas.length < 24) { FEG.n++; FEG.zonas.push(4000 + FEG.n * 32); VD_Adelanto.zona(vdPerfil(lv), t, 4000 + FEG.n * 32, 2000, 32) }
})
intSuite('fecha_antes', c => [
  [0, () => { c.server.persistentData.putInt('fegFechou', 0); c.server.runCommandSilent('save-all flush'); c.server.runCommandSilent('forceload add 3200 3200 3440 3440'); FEG.on = true }],
  [40, () => { c.server.persistentData.putInt('fegFechou', 1); c.ok('há zonas em cálculo ao fechar', FEG.zonas.length == 24, FEG.n) }]
])
intSuite('fecha_depois', c => [[0, () => {
  var F = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), m = F.readField(F.readStaticField(VD_City, 'CITY_STYLE_CACHE', true), 'cache', true)
  c.igual('o servidor fechou e salvou', c.server.persistentData.getInt('fegFechou'), 1)
  c.igual('com o mundo aberto, a memória de estilos é a normal', String(m.getClass().getName()), 'java.util.concurrent.ConcurrentHashMap'); c.server.runCommandSilent('forceload remove 3200 3200 3440 3440')
}]])
