// O servidor (server_scripts/cuerpo.js) diz onde ficou o corpo; quem desenha é startup_scripts/cuerpo_aviso.js
NetworkEvents.dataReceived('apoc_cuerpo', event => { global.cuerpoRecibe(String(event.data.getString('d')), event.data.getBoolean('avisa') === true) })
