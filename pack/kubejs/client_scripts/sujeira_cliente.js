// Sujeira: recebe o registro do servidor. Só chega quando muda de nível.
NetworkEvents.dataReceived(global.SUC.CANAL, event => {
  var d = event.data, r = global.SUC.nuevo()
  r.b = d.getInt('b'); r.m = d.getInt('m'); r.tb = Number(d.getLong('tb')); r.tm = Number(d.getLong('tm')); r.w = Number(d.getLong('w'))
  global.SUC_CLI.r = r; global.SUC_CLI.ult = 0; global.SUC_CLI.avisos++
})
ClientEvents.loggedOut(event => { global.SUC_CLI.r = false; global.SUC_CLI.ult = 0; global.SUC_CLI.val = { nivel: 0, barro: 0, sangre: 0, seca: 1, mojado: 0, noche: 0 } })
