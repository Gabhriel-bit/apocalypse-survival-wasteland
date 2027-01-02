NetworkEvents.dataReceived('apoc_mano', event => {
  var h = String(event.data.getString('h')), t = event.data.getInt('t'), M = global.HER_MANO, ya = Date.now()
  if (!global.HER_PERIODO[h]) return
  if (t == 0) { M.hasta = Math.min(M.hasta, ya + 160); return }
  M.h = h; M.desde = ya; M.hasta = ya + t * 50
})
ClientEvents.loggedOut(event => { global.HER_MANO.h = false })
