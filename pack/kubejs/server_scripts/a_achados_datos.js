// priority: 45
// Achados de estrada: 10 tipos com 6 variantes, em pack/kubejs/data/apocalypse/structures/route/<tipo>_<n>.nbt (16 x 12 x 16).
// O que cada plantilha espera: a estrada corre de oeste a leste. z 0 a 5 é a metade da pista (fica sempre uma faixa livre de 3),
// z 6 e 7 o acostamento, z 8 a 15 o campo. y 0 é a primeira camada livre acima do chão. Não traz chão: quem coloca nivela o terreno.
global.ACHADOS_DE_ESTRADA = {
  on_foot: { size: 'small', variants: 6 },
  flat_tire: { size: 'small', variants: 6 },
  hit_pole: { size: 'small', variants: 6 },
  graves: { size: 'small', variants: 6 },
  campfire: { size: 'small', variants: 6 },
  route_sign: { size: 'small', variants: 6 },
  overturned_truck: { size: 'medium', variants: 6 },
  waiting_camp: { size: 'medium', variants: 6 },
  army_stop: { size: 'medium', variants: 6 },
  traffic_jam: { size: 'big', variants: 6 }
}
