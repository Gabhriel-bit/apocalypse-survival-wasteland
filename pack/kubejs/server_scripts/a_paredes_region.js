// priority: 95
// Qual versão de um prédio comum vai em cada região: o mesmo prédio, com a parede daquela cidade. Puro.
// As versões são prédios do Lost Cities com as mesmas partes e outra paleta (palettes/paredes_<região>.json).
var PAREDE_REGIOES = { mills: 1, landing: 1, gap: 1, ridge: 1 }                 // Larkin (haven) fica com o prédio original
var PAREDE_USOS = { casas: 1, ralo: 1, comercios: 1, departamentos: 1, tienda: 1, hotel: 1, supermercado: 1 }      // os outros são iguais nas cinco cidades, para serem reconhecidos
// 'pueblo_casas_1_1', 'mills' -> 'mills_casas_1_1'. O que não muda volta igual
function paredeDaRegiao(id, regiao) {
  var p = String(id).split('_')
  return PAREDE_REGIOES[regiao] && p[0] == 'pueblo' && PAREDE_USOS[p[1]] ? regiao + String(id).substring(6) : id
}
if (typeof module !== 'undefined') module.exports = { paredeDaRegiao: paredeDaRegiao, PAREDE_REGIOES: PAREDE_REGIOES, PAREDE_USOS: PAREDE_USOS }
