// A geladeira que o jogador revista vira fridge_2 (REGISTRO.ABRE), e o mod faz esse bloco dar luz 5. A cidade não tem corrente.
// É o único móvel que fica aceso ao ser revistado: testes/unit/aparelhos_apagados.test.js confere os outros.
global.MOVEIS_SEM_LUZ = ['doomsday_decoration:fridge_2']
BlockEvents.modification(event => { global.MOVEIS_SEM_LUZ.forEach(id => event.modify(id, b => { b.lightEmission = 0 })) })
