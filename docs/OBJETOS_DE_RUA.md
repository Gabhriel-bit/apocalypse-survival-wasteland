# Objetos de rua

Contêineres, carretas, árvores secas, postes e placas quebrados, folhas, poças e marcas no asfalto. São blocos comuns, sem dados
guardados e sem trabalho por tick, para as ruas das cidades não ficarem vazias.

- Registro: `pack/kubejs/startup_scripts/objetos_de_rua.js`. Um objeto grande é cortado em blocos de 1 m; `part` diz qual pedaço é
  e `facing`, para onde o objeto olha. Pedaços com a mesma colisão dividem o mesmo bloco.
- Modelos e texturas: `pack/kubejs/assets/apocalypse/{blockstates,models/block/city,textures/block/city}`. Tudo desenhado por código
  para este pack, sem arte de outros mods.
- Medida: 1 bloco = 1 metro. O contêiner tem 2,4 x 3 x 6 m e a carreta, 2,6 x 4,2 x 12 m.
- Loot: `pack/kubejs/data/apocalypse/loot_tables/blocks`. Soltam sucata, madeira ou nada.
- Nomes em inglês, espanhol e português: `pack/kubejs/assets/apocalypse_objetos_de_rua/lang`.
- As folhas contam como planta na cor de mapa. Com isso o Weather2, que já está no pack, faz voar folhas quando há vento. A opção
  de partículas do jogo diminui ou desliga esse efeito.
- `fios_das_ruas.js` põe a sirene de tornado do Weather2 no alto de um poste, uma a cada 160 blocos ou mais. Ela toca quando um
  tornado se forma a menos de 256 blocos. O desenho da sirene é do pack; o bloco, o som e a regra são do mod.
- Quem coloca os objetos no mundo são as peças de rua do Lost Cities.

Testes: `testes/py/test_objetos_de_rua.py` e a suíte `rua` em `testes/integracao/kubejs/server_scripts/zz_int_66_rua.js`.

## Trem de carga parado

O lugar dos textos `apocalypse.place.train.*`: uma locomotiva e dez vagões, com os números 1, 30, 31, 32 e 80 pintados. As mantas
estão nos vagões 31 e 32, e o bilhete do maquinista, colado na cabine: clicar nele entrega o livro, uma vez por jogador que não o tenha.

- Uma plantilha por vagão: `pack/kubejs/data/apocalypse/structures/freight/car_<n>.nbt`, de 9 x 9 e o comprimento da lista
  `global.TREM_DE_CARGA` (`server_scripts/a_carguero_datos.js`). Somam 204 blocos.
- A via corre em z por x = 4, na camada y 0. As plantilhas não trazem trilho nem chão e deixam a célula do trilho livre.
- Um degrau da via cai entre dois vagões, nunca no meio de um.
- Blocos: `startup_scripts/trem_de_carga.js`. Bilhete: `server_scripts/nota_maquinista.js`.

Testes: `testes/py/test_trem_de_carga.py` e `testes/unit/nota_maquinista.test.js`.

## Pátio de trens de Larkin

A peça `apocalypse:larkin_patio` do Lost Cities, de 7 x 7 chunks, no lugar de `larkin_via_0_2` e dos dois lotes a oeste dela. As três
linhas antigas continuam em `ciudad_datos.js`, logo depois: entram quando o lote grande não cabe (água ou borda da cidade).

- Duas vias principais em x = 96 e 102 da peça, nas mesmas colunas das outras peças de via, e seis de manobra, com curvas do Create.
- Uma paleta por chunk: cada vagão é cortado em centenas de blocos, e uma paleta só passava de 5.000 letras.
- Blocos novos: `startup_scripts/patio_de_trens.js`. Os outros são os do trem de carga e dos objetos de rua.

- As curvas vão na paleta em SNBT, não em JSON: pelo JSON o Lost Cities guarda 0.0 como byte e o Create apaga a curva.
- As quatro peças `larkin_via_*` também levam os vagões do trem de carga, no lugar dos que eram feitos de blocos.

Testes: `testes/py/test_patio_de_trens.py` e a suíte `patio` (`zz_int_b3_patio.js`).

## Nas ruas

As 208 peças retas do Lost Cities (`pack/kubejs/data/apocalypse/lostcities/parts/street/*_straight_*`) levam os objetos: um fechamento
em mais da metade delas (barricada dos vizinhos, contêineres ou bloqueio do exército), postes, luminárias, placas, folhas e lixo.
Um carro continua passando em todas onde passava antes. Os fios entre os postes são estendidos por
`pack/kubejs/startup_scripts/fios_das_ruas.js`, só quando o chunk nasce, porque as peças do Lost Cities não guardam ligações.

## Achados de estrada

Dez cenas pequenas para as estradas, com seis variantes cada, em `pack/kubejs/data/apocalypse/structures/route/<tipo>_<n>.nbt`. A lista
com o tamanho de cada uma está em `pack/kubejs/server_scripts/a_achados_datos.js`:

- Pequenas: fuga a pé, pneu furado, carro no poste, covas, fogueira e placa de rota.
- Médias: caminhão tombado, acampamento de espera e bloqueio do exército.
- Grande: fila de carros abandonados.

Medida de cada plantilha: 16 x 12 x 16. A estrada corre de oeste a leste: z 0 a 5 é meia pista, com uma faixa de 3 blocos sempre livre;
z 6 e 7, o acostamento; z 8 a 15, o campo. A camada y 0 é a primeira livre acima do chão; a plantilha não traz chão. A barraca militar
(`relief_tent`) está em `pack/kubejs/startup_scripts/achados_de_estrada.js`. Teste: `testes/py/test_achados_de_estrada.py`.

Nenhuma peça usa cerca de madeira do Minecraft como poste ou galho (`testes/py/test_postes_proprios.py`). Poste em pé é o do Immersive
Engineering com dois isoladores; o resto é `power_pole_damaged`, `_leaning`, `_fallen`, `_stump` e `dead_tree_1` a `_3`.
