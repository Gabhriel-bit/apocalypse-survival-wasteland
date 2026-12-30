// O servidor corta quem passa 30 s sem mandar nada. Um jogador vivo manda a posição a cada segundo; um morto, na tela de morte, fica calado e depende
// de responder ao aviso do servidor, que o Packet Fixer espaça para 120 s. Baixar esse tempo encurtaria também o limite para entrar no servidor;
// em vez disso, o cliente dá um sinal a cada 5 s. Num mundo local não há corte, e nada é mandado.
const SDV_CADA = 100                                             // tiques
var SDV = { t: 0, erro: false }
ClientEvents.tick(event => {
  if (Client.player == null || Client.getSingleplayerServer() != null || ++SDV.t % SDV_CADA) return
  try { Client.player.sendData('apoc_vivo', {}) } catch (e) { if (!SDV.erro) console.error('Sinal de vida: ' + e); SDV.erro = true }   // se anota uma vez só
})
