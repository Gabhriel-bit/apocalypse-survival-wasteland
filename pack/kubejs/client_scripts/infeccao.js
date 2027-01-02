// Apocalypse Survival - infecção: recebe do servidor quem está infectado e em que fase. O desenho fica em
// startup_scripts/infeccao.js; a lista vem de server_scripts/infeccao.js sempre inteira, então nada fica para trás.

NetworkEvents.dataReceived('apoc_infeccao', event => {
  try {
    var t = event.data.getList('l', 10) // 10 = CompoundTag
    var lista = []
    for (var i = 0; i < t.size(); i++) {
      var c = t.getCompound(i)
      lista.push({ u: String(c.getString('u')), i: Number(c.getInt('i')), f: Number(c.getInt('f')) })
    }
    global.apocInfeccaoRecebe(lista)
  } catch (e) {
    console.error('infeccao: lista do servidor invalida: ' + e)
  }
})

ClientEvents.loggedOut(event => { global.apocInfeccaoRecebe([]) })
