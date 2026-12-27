// priority: 45
// Trem de carga parado (apocalypse.place.train.*): 11 vagões, um por plantilha, em data/apocalypse/structures/freight/car_<n>.nbt.
// O que cada plantilha espera: a via corre em z por x = 4, reta e de norte a sul; y 0 é a camada do trilho. 9 de largura e 9 de altura.
// Não traz trilho nem chão, e deixa livre a célula do trilho. `length` é quanto ocupa em z: a seguinte começa ali. Um degrau de 1 bloco
// na via cai entre dois vagões, nunca no meio de um. A frente (locomotiva) olha para o norte.
global.TREM_DE_CARGA = [
  { n: 1, length: 20, car: 'locomotive' },
  { n: 2, length: 19, car: 'boxcar_green', number: 1 },
  { n: 3, length: 17, car: 'hopper_grey' },
  { n: 4, length: 17, car: 'hopper_blue' },
  { n: 5, length: 18, car: 'tank_car' },
  { n: 6, length: 19, car: 'boxcar_ochre', number: 30 },
  { n: 7, length: 19, car: 'boxcar_brown', number: 31 },
  { n: 8, length: 19, car: 'boxcar_green', number: 32 },
  { n: 9, length: 17, car: 'gondola' },
  { n: 10, length: 20, car: 'flatcar' },
  { n: 11, length: 19, car: 'boxcar_ochre', number: 80 }
]
