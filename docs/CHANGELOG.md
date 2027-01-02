# Changelog — Apocalypse Survival

> **Versão beta.** Todas as versões da série 26.12.* (26.12.0.0 em diante) são **beta**: o pack ainda está em
> desenvolvimento, e conteúdo, receitas e balanceamento podem mudar entre versões. Faça backup dos mundos antes de atualizar.

## 26.12.8.0 — beta (31/12/2026)

Branch `release/26.12.8.0`, aberta a partir da 26.12.7.0. Dois mods novos: playerAnimator e Not Enough
Animations. Mais um feito para o pack: `infectados`.
Leva junto a 26.12.7.0, que não saiu sozinha.
O zip final foi provado em instalação limpa, mundo novo, mundo antigo e servidor dedicado, sempre com roteiros automáticos. Ninguém
jogou ainda uma partida inteira, nem duas pessoas de verdade ao mesmo tempo num servidor.

### Ferro e pedra
- Uma chapa de ferro no forno volta a ser um lingote.
- Quatro entulhos de qualquer tamanho dão dois pedregulhos.

### Abertura e história
- Nova abertura: você chega no ônibus da Route 9, escolhe quem é entre as pessoas a bordo e acorda em Larkin (#89, #90).
- **A classe se escolhe uma vez só, no ônibus**; os 3 pontos de extras se gastam logo depois. Em mundo antigo, quem já tem
  classe não é perguntado de novo.
- Athlete, Marksman e Medic também começam com 8 tochas. O Miner segue com 32 e o Scavenger com 8.
- *The Last Watch*, na primeira meia-noite, e *The Tone*, na primeira noite de horda de cada jogador (#89, #91).
- História "The Seventh Night": dez atos com seis decisões, em grupo ou sozinho, com capítulo próprio no livro. Quem você ajuda
  vem ajudar nas noites do Último Amanhecer (#60, #88).
- Os pontos da história ficam no móvel certo dentro dos prédios novos (#123).
- Oito missões secundárias, com capítulo próprio no livro. Os sobreviventes salvos podem morar na sua base, trabalhar e receber
  visitas (#95, #96).
- Os moradores do vale têm aparência própria, rotina de dia e de noite e se escondem na noite da horda (#56, #82).
- Ônibus de abertura com mais vida: gente que reage, chuva, carros na estrada e coisas para descobrir. Em PC fraco passa sozinho a
  uma versão leve (#128).
- As filas de Larkin têm gente de pé, e elas mudam conforme a história (#133).
- A classe e os 3 pontos de extras se escolhem só dentro do ônibus; a tela antiga não aparece mais ao entrar num mundo. Quem vem de um
  mundo antigo sem classe escolhe e volta para onde estava (#163).
- As pessoas da história passam de uma pose a outra sem saltos, não se assustam com quem está de pé e fogem de qualquer monstro,
  não só de zumbis (#130, #134).
- Os lugares da história são prédios de verdade, com interior mobiliado, no lugar das ruínas provisórias: o Museu do Rádio de
  Vandermark (atos 3 e 8), o porto de Cutler's Landing (ato 4), o aeródromo Tamarack (ato 5) e a prisão de Cinder Gap (ato
  6). As pessoas e as pistas ficam dentro deles. Em mundo antigo, só onde ninguém passou (#141, #146, #173, #202, #208).
- Três missões secundárias novas: *Joan and the Drones* (ato 4 ao 9), *The Last Trip* (ato 4), com uma ilha de barcaças no
  rio, e *Twelve Names*, na mina No. 9 (#192, #194, #195, #200).
- Ao acordar na parada de Larkin a vista fica livre, e não mais num tronco debaixo de uma árvore. Quem chega depois não
  acorda em cima de outra pessoa (#214, #227).
- **As quatro classes que faltavam**: Ex-Con, Carpenter, Electrician e Diner Cook. Agora dá para escolher qualquer dos nove
  passageiros do ônibus. As fichas já não falam de ofícios (#354).
- O bônus de sede do Diner Cook e do Camel e o de fome do Light Eater poupam 20%, como diz a ficha. Um arredondamento fazia o
  jogador quase não gastar nada.
- O bônus de dano do Ex-Con e do Brawler vale só no corpo a corpo, como diz a ficha: antes ia também para as balas. Afixos,
  gemas e poção de força continuam valendo nas balas.
- Desmontar um carro pelo lado já não para no meio: a distância se mede do lado em que você tocou.
- Num mundo novo, o calor e o frio não tiram vida nos três primeiros minutos com o controle na mão, o mesmo tempo sem infectados.
  O aviso na tela aparece igual.
- Odell, Kovalik, Tully e Sayre já não repetem a mesma conversa a cada clique enquanto esperam um dia ou uma etapa: contam outras
  coisas.
- A primeira tarefa do tablet manda falar com June, pegar os prêmios e ler o guia de campo que vem com eles.
- Quem fecha o mundo com um trecho de estrada por fazer ao lado de uma aldeia já não o encontra faltando ao voltar.
- O prólogo depois do ônibus mostra o painel da rádio e dura 24 segundos em vez de 42. Dá para entendê-lo sem som, e nenhum
  aviso aparece por cima das cenas (#299).
- A viagem de ônibus tem os sons do que se vê: chuva no teto, carros que cruzam, buracos e curvas (#315).
- **As pessoas do vale têm rotina, medo, memória e conversa.** Comem, trabalham, dormem, apagam a luz na noite da horda e
  lembram de quem ajudou. Treze moradores que eram só uma figura agora vivem no seu lugar (#350, #205, #204).
- Nos primeiros 3 minutos na parada de Larkin, nenhum infectado nasce nem entra a menos de 40 blocos (#207).
- Nenhum chefe nasce durante uma cena nem nos 3 minutos seguintes (#321).
- O ferreiro do ônibus gira um martelo em vez de um gancho (#345).
- No mapa de papel, a fila de Larkin é um desenho de giz de cera (#307).

### Mundo e mapa
- Mundo novo: o vale Harrow Basin, com estradas, a cidade de Larkin, placas e som por lugar. Explosões e meteoritos ao acaso
  não caem em Larkin. O que já foi gerado num mundo antigo não muda (#76).
- Mapa de papel em três folhas e um GPS. O minimapa não vem mais de graça: dá para fabricar o Terminal tático ou seguir a história,
  que dá o GPS do exército no ato 6 e a placa de um drone no ato 8. Quem já jogava continua com o dele. A pilha de rádio se faz
  na bancada (#76, #101, #117, #379).
- **Terminal tático**, um item novo com minimapa e mapa grande próprios, que não depende da história. Na bancada: 4 chapas de aço, um
  monitor de câmeras, 2 componentes eletrônicos, uma bússola e uma pilha de rádio. O botão direito liga e o M abre o mapa grande.
  Mostra só o terreno por onde você andou, sem inimigos nem jogadores, e guarda até 64 marcas suas. Uma pilha dura duas horas;
  para recarregar, junte o terminal e outra pilha na bancada. Não aceita encantamento: Remendo o carregaria de graça (#379, #384).
- Prédios em ruínas com paredes gastas, entulho, fios soltos e veículos queimados (#66).
- Objetos de rua no tamanho real: contêineres, carretas, árvores secas, postes, placas, folhas e poças (#83).
- Ruas das cidades com barricadas, contêineres, bloqueios do exército, postes com fio de verdade, placas, folhas e lixo. Um carro
  ainda passa onde passava (#103).
- Larkin virou uma cidade de verdade: ruas com nome, prédios com interior mobiliado, linha de trem e placas. A siderúrgica de
  Vandermark e a estação de trem entram no mapa. As outras cidades são menos e maiores, com casas no campo, e cada cômodo tem
  os seus móveis para saquear. Só em terreno novo (#113).
- O mapa de papel segue as ruas de verdade dentro das cidades. Ruas e paredes com menos ferrugem e mais folhas, poças e papéis;
  cada região com o seu chão. O cálculo do vale ao criar o mundo foi dividido em passos menores (#114).
- Móveis e carros abandonados no tamanho real; as mesas dos prédios têm 75 cm (#65).
- **A chuva agora vale de verdade:** molha, esfria, abafa o barulho para os zumbis e vira neve no inverno. Cada estação dura 21
  dias, três hordas; o ano tem 84 dias (#122).
- Dez cenas de estrada com seis variantes cada: carros parados, acampamentos, bloqueio do exército, covas. Só em mundo novo
  (#116, #129).
- O mapa de papel mostra prisão, escola, parque de diversões e bairros soltos onde eles nasceram, a Route 9 pelas ruas de Larkin, e
  ganha notas à mão quando você vê uma ponte cortada, um prédio caído ou uma zona limpa. Só em mundo novo (#129).
- Ruas, quintais e praças de Larkin sem os cubos de grama e de musgo que fechavam a passagem: agora é mato baixo. Só em terreno
  novo (#180).
- Larkin e os lugares marcados no mapa não aparecem mais engolidos por crateras. Só em terreno novo (#184).
- Os nomes das ruas e dos prédios de Larkin não se cobrem mais no mapa de papel, e as abas não tapam o folheto (#177).
- Quem limpa um prédio infestado com o mapa de papel no bolso ganha um visto no lugar dele; de perto, a nota diz que aquele já está limpo.
- Sirenes nos postes das cidades avisam quando um tornado se forma por perto. Só em terreno novo (#124).
- A mina No. 9 agora é um lugar de verdade, com torre, superfície e seis níveis embaixo da terra. Em mundos já explorados, só
  aparece onde ninguém passou (#140).
- O mundo novo começa na praça de Larkin, em chão firme e sem monstro ao lado. Quem renasce sem cama volta para lá, e a cidade tem
  uma torre de rádio só (#144).
- A beira das estradas muda com a região: horta em Larkin, escória em Vandermark, lama em Landing, carvão em Cinder Gap. Os postos
  do exército têm placas próprias. Só em terreno novo (#136).
- Um trem de carga parado na via, antes de Vandermark: locomotiva, dez vagões para revistar e o bilhete do maquinista na
  cabine (#138, #151).
- O porto aparece em quase todos os mundos, na margem mais próxima, e o rio chega até o cais. Só em mundo novo (#176, #237).
- A rota de evacuação sobe e desce por rampas dentro das cidades, sem degraus altos, e a entrada dos prédios marcados fica no
  nível da rua. Só em mundo novo (#201).
- Da praça de Larkin até a parada de ônibus sempre dá para ir a pé pela avenida, com seis cartazes que mostram o caminho. Só
  em mundo novo (#231).
- Postes com fio e árvores secas com modelo próprio no lugar das cercas de madeira, nas ruas e nos prédios. As casas e lojas
  comuns têm paredes diferentes em cada região. Só em terreno novo (#139, #162).
- Também há achados nas estradas de terra: viajantes, covas, fogueiras e acampamentos. Só em mundo novo (#158).
- **As cinco cidades têm prédios próprios** no lugar de casas e lojas repetidas: fazenda, viveiro, serraria e ferragens em
  Larkin; fundição, subestação e ferro-velho em Vandermark; motel e casa flutuante em Cutler's Landing; trailer e refúgio em
  Cinder Gap; funerária e mansão em Stonebrook; e quarteirões de casas diferentes em cada uma. Só em mundo novo (#223, #230,
  #235, #240, #242).
- Cinco lugares novos em Cinder Gap: uma pedreira que se desce a pé, uma loja de armas, o correio com a torre do relógio, a
  estação de tratamento de água e um acampamento do exército. Só em mundo novo (#243, #249).
- O aeródromo do ato 5 e a prisão agora têm lugar em todos os mundos. O aeródromo faltava em um de cada cinco. Só em mundo
  novo (#244).
- Ao renascer, um aviso diz a que distância e em que direção ficaram as suas coisas, e o lugar aparece no mapa de papel. A
  tecla do cinto (N) mostra o aviso de novo (#206).
- **Quarenta e nove lugares guardam um papel que alguém deixou**: cartas, avisos e cadernos, dentro de um móvel do prédio.
  Cada um sai uma vez por mundo (#261).
- Postes, colunas, mastros e pernas de mesa são postes de verdade, e não mais cercas, muros e grades. Só onde ninguém passou
  (#262).
- O gramado das filas da parada de Larkin parece pisado, em vez de um quadrado de terra por pessoa. Só em mundo novo (#278).
- **Oito lugares fora das cidades**, cada um com o seu papel: lanchonete, camping, parquinho, helicóptero caído, lixão,
  celeiro, silos e represa. Só em mundo novo (#272, #275, #276).
- **A ferrovia do vale tem curvas e rampas de verdade**, com a via do Create, e sai de Larkin mesmo com outra cidade colada.
  Só em mundo novo (#279, #291).
- Larkin ganha um pátio de trens, com vagões tombados, plataforma e torre do sinaleiro. Só em mundo novo (#280).
- Os prédios em volta da praça de Larkin têm fachadas em camadas, cornijas, toldos e escadas de incêndio. Só em mundo novo
  (#282).
- A cabana de Renner fica numa clareira, e o caminhão de Lou, no acostamento da rota 9. Só em mundo novo (#289, #304).
- Sempre há um posto de controle 3, com uma mesa que guarda um papel. Só em mundo novo (#290).
- Há uma ponte cortada em alguma estrada menor do vale. Só em mundo novo (#300).
- As rotas do vale não atravessam mais os prédios. Só em mundo novo (#292).
- Os postes de rua estão apagados, menos os quatro que têm um gerador ao lado. Só em mundo novo (#353).
- As quatro estações se reconhecem de longe, e o vento e o trovão avisam antes de a chuva chegar. Os beirais pingam e o chão
  solta vapor (#344).
- No inverno a neve cobre também lajes, escadas, entulho, papel e mato, sem buracos quadrados (#342).
- **A noite de lua cheia é clara com o shader, e a de lua nova continua escura.** Estar molhado esfria a metade: quem começa
  não congela mais na primavera (#311).
- De vez em quando alguém atira do outro lado do vale. Às vezes, alguns infectados da rua vão ver o que foi (#343, #323).

### Saque
- Móveis, carros e corpos podem ser revistados, e o que sai depende do lugar e do cômodo (#84).
- Peças avançadas e Blueprints só saem dos baús quando o jogador chega ao capítulo delas; itens mágicos ficaram raros (#84).
- Carros, motos e caminhonetes já revistados ficam com a porta, o capô ou o porta-malas aberto (#111).
- Cada lugar guarda o que é dele: peças na oficina, curativos no hospital, livros na escola. O total por casa fica quase igual (#115).
- Dá para revistar também vaso, pia, banheira, camas, quadros de aviso e outros móveis, e as mesas e aparelhos baixos dos prédios
  novos (#135, #137).
- Baús de minas, aldeias, naufrágios e outras estruturas do Minecraft dão coisa de sobrevivente, e não mais sela, esmeralda ou livro
  encantado. Barris e baús vazios do mapa podem ter uma coisa pequena (#121).
- O Eternal Heart sai em 10 de cada 100 baús da cabana abandonada; antes saía em todos (#125).
- **Todo móvel do mapa rende material** depois de revistado. Com a ferramenta certa ele se desmonta com calma; no golpe
  quebra na hora, com muito barulho e pouco material. Agachado com a ferramenta, você leva o móvel inteiro. Os outros
  jogadores veem o movimento de cada ferramenta (#99, #127).
- Carros, motos, contêineres e móveis grandes se revistam e se quebram por qualquer lado. Golpeado de lado, um carro sumia sem
  soltar ferro (#211, #367).
- Mais 36 móveis mostram que já foram revistados, e um móvel já revistado não dá saque outra vez ao atualizar o pack (#149,
  #150).
- A mina, o museu, o porto, a prisão e o aeródromo têm saque próprio (#175).
- O vaso sanitário das casas às vezes tem água suja. O total de bebida por casa não sobe (#145).
- **Os baús de um prédio infestado abrem sempre**, mas abrir um deles acorda alguns infectados por perto (#328).
- Limpar uma siderúrgica, escola, estação de trem, quartel de bombeiros, mina, depósito, igreja ou posto de gasolina faz
  aparecer um baú com coisas do lugar (#329).
- Dez lugares dão o que é deles: a loja de armas dá balas e armas; a ferragem, ferramentas. Um suporte que mostra armas dá
  sempre uma (#338).
- Hotel, escola e siderúrgica pagam como uma casa (#314).
- No mapa de papel, o prédio infestado que já ficou limpo ganha um visto (#253).
- Quatro entulhos dão dois pedregulhos, e uma chapa de ferro no forno dá um lingote (#297).
- Fabricar um palé custa o mesmo que ele devolve ao desmontar (#296).
- **Corações extras têm um teto menor**: 5 com Heart Piece, que continuam caindo quando você morre, e um Eternal Heart por pessoa, que
  fica. Quem já tinha mais não perde nada; só não pode somar outro.
- O Crystal Heart Fragment, que não servia para nada, saiu dos baús. Onde o pack o punha agora pode sair um Rotten Heart.
- **Os aldeões não negociam mais**, seja qual for o ofício, do Minecraft ou dos mods: no clique só balançam a cabeça. Em mundo antigo,
  quem já tinha trocas continua com elas. O vendedor ambulante deixa de aparecer. As pessoas da história não mudam.

### Armas e ferramentas
- **26 armas repetidas ou fora de lugar saíram das receitas e do JEI.** Quem já tem uma fica com ela. A AK SOPMOD agora é feita a
  partir da AK-47 do TaCZ (#105).
- Três ferramentas novas: fita adesiva, extintor de mão e regador (#110).
- Onze ferramentas e espadas do Minecraft com modelo 3D moderno: machado de bombeiro, facão, picareta de obra. Nome, dano e
  receita iguais (#120).
- A pistola com que o Marksman começa vem carregada, com 17 balas (#271).
- Cortar uma árvore com machado agora se nota: lascas e um estalo a cada avanço, e um aviso, uma vez só, de que cai a árvore inteira.
  O tempo de corte não mudou.
- **Os carros que andam têm a mesma cara e o mesmo tamanho dos da rua**, sobem um degrau e param na parede. Entra uma moto em
  sete cores. Quem já tem um carro continua com ele (#92).
- O carro atropela infectados e protege quem está dentro (#312).
- Os helicópteros ficam no tamanho certo ao lado do personagem (#339).
- Saem 87 ferramentas de fantasia ou repetidas: de ouro, bronze, ósmio, obsidiana e outras. As que você já tem continuam
  funcionando (#326).
- As ferramentas têm nomes de hoje, e as de diamante passam a ser de aço (#325).
- **Quatro pás dobráveis que servem de pá, picareta e machado**: Pá de Camping (pedra), Pá Dobrável (ferro, no lugar do Machado
  Pulaski), Pá Dobrável com Serra (diamante, feita com aço) e Pá Dobrável Tática (netherita, na mesa de ferraria). As três
  primeiras se fazem com o machado, a picareta e a pá do mesmo nível e dois gravetos. Modelo 3D próprio, uma família só. Também
  desmontam móveis, como o machado. Como arma, dão menos
  dano por segundo que a espada e o machado do nível. Os infectados não as usam (#385).
- **A armadura de ósmio deixa de ser fabricada** e some do JEI. Protegia quase como a de netherita já nos primeiros dias. Os
  infectados também não nascem mais com ela. Quem já tem uma fica com ela, usa e conserta.
- **O Jetpack pede uma Pastilha de Polônio**, feita com o resíduo do reator de fissão. O Armored Jetpack parte dele. Quem já tem um
  não perde nada, nem o gás.
- A armadura de Refined Obsidian passa de 31 para 22 de armadura e de 20 para 12 de resistência. **Vale também para as que já
  estão feitas.** Usos e encantamentos não mudam. Os infectados não nascem mais com ela; nascem com armadura tantas vezes quanto
  antes.
- **O Gyrodyne pede um Mecanismo de Aço e o Blueprint: Oficina de Carros**, que não é gasto. Antes saía no primeiro dia, só com
  casco, hélice e velas. Os já feitos não mudam.
- Metallurgic Infuser, Steel Casing e as fábricas e instaladores Elite e Ultimate do Mekanism só saem pela receita do pack. Uma
  segunda receita pulava o Blueprint e o Mutant Core.
- **CAR First Aid Kit, CMS Surgical Kit, Surv12, Ibuprofen e Blood Pack já não curam a infecção.** Continuam a dar a mesma vida e a
  tirar veneno, fraqueza, lentidão, cegueira e náusea. Outros males, como wither e fome, também ficam. A Golden Apple e a vacina
  curam como antes. Vale também para os que já estão num baú.
- O Baseball Bat passa de 12 para 9 de dano, também os que já existem.
- M67 e RGN pedem uma chapa de ferro a mais para cada três granadas.
- **O Army GPS, o Drone Navigator e o Recon Drone não aceitam encantamento**, como o terminal: Remendo os recarregava de graça.
  Quem já tem um encantado recebe um livro com os mesmos encantamentos, e o objeto fica com a carga que tinha.
- **O Keycard Reader agora se fabrica**, com pedra comum. Antes os cartões de segurança não serviam para nada.

### Zumbis
- Mod próprio, `infectados`: cada zumbi comum tem corpo, roupa e profissão, e os especiais e gigantes têm desenho e animação
  novos (#102).
- **Cabeça, braços e pernas dos zumbis comuns reagem no lugar do tiro e podem cair.** Mirar na cabeça mata antes; sem uma perna
  ele fica mais lento, e sem um antebraço bate mais fraco. O sangue se reduz ou desliga em `config/infectados-client.toml`, e o
  servidor pode desligar a perda de partes em `config/infectados-common.toml` (#102).
- War Drone: os rotores aceleram de verdade ao ligar, e o robô se inclina para onde voa (#131).
- Prédio infestado: os avisos saem no idioma de cada jogador e dizem que é preciso limpar o prédio para abrir os baús. Ao clicar num
  baú trancado aparece quantos infectados faltam.
- Mirar na cara do zumbi conta como tiro na cabeça também com o corpo novo. Em troca, ele enxerga de um pouco mais baixo e pode
  não ver por cima de algo de um metro e meio (#142).
- Os infectados apanham, caem, morrem e batem com animações mais fluidas. Vida, dano e alcance não mudam (#174).
- Desde o dia 2, um infectado comum às vezes agarra de frente e morde em vez de bater (#324).
- **O primeiro encontro ficou mais justo**: nos dias 0 e 1 ninguém leva arma na mão, e o primeiro infectado que o persegue
  rosna antes de bater. As armas deles melhoram com os dias (#298).
- Acertar a cara de um infectado especial conta como tiro na cabeça (#322).
- Os chefes têm nomes de gente de Larkin, sem piadas nem títulos medievais (#320).
- A Mummy não chama mais Scarabs (#349).
- Os infectados não montam mais Phantoms nem Guardians (#319).
- Os infectados aterrissam e rastejam sem atravessar o chão nem o próprio corpo (#254).
- Nenhum infectado nasce mais com armadura de netherite nem MekaSuit. A chance de vir com armadura é a mesma.
- Os pedidos do catálogo da torre de rádio trazem a metade dos infectados: 150 por 50 pontos e 275 por 100.
- O avião e a caixa da torre de rádio voltam a chegar. Uma regra do pack contra monstros os apagava ao entrarem no mundo, e quem
  vencia as ondas ficava sem a entrega.
- Em espanhol, 41 textos do Apotheosis que já estavam traduzidos apareciam em inglês ou com a tradução antiga. Outro mod os trocava.
- Os geradores de monstros não podem mais ser levados com Silk Touch. Os que já estão colocados continuam funcionando.

### Tablet, livro e grupo
- As primeiras missões dizem com o que se faz cada coisa e onde achar: pedra, ferro, couro sem animais, bandagens e barras.
- No tablet, os prêmios agora se pegam com um clique.
- O guia de campo explica como ver uma receita, onde achar pedra e pra que serve o entulho. Cada tamanho de entulho tem o seu nome.
- Guia de campo: livro dentro do jogo com o básico para sobreviver, entregue pela primeira quest (#104).
- O guia de campo já não diz que a fogueira não ferve água nem que a classe se escolhe numa tela ao entrar no mundo.
- O guia de campo já não diz que você mantém todos os corações ao morrer: os de Heart Piece se perdem; os de Eternal Heart e Heart
  Container ficam. A regra é a de sempre, só o texto estava errado.
- O guia de campo ganhou três entradas: armas de fogo (teclas, acessórios, arma emperrada e conserto), defender a base e guardar as coisas.
- Field Tablet: cada jogador começa com um, com o próximo objetivo, a história e a posição do grupo (#75).
- Livro de quests com a tela do tablet, avanço do capítulo e legenda. O progresso não muda (#77).
- Entrar num grupo, sair dele ou ser expulso não apaga mais quests concluídas (#74).
- Missão opcional *Put it all away*: o Storage Controller guarda tudo num só bloco. Nenhuma outra depende dela.
- O livro de missões abre no capítulo do objetivo atual, com as missões à vista. O capítulo da história não aparece mais
  vazio e tem título em português e espanhol (#212).
- A primeira missão pode ser concluída no tablet, e os botões dizem o que está sendo marcado. A primeira abertura do jogo não
  mostra a tela de acessibilidade, e o narrador vem desligado (#220).
- Missão opcional *Put it all away*, no capítulo 2, que ensina a usar o Storage Controller (#246).
- Três entradas novas no guia de campo: armas de fogo, defender a base e guardar as coisas (#251).
- A guia de campo já diz que a fogueira ferve água, usa os nomes traduzidos e explica o amuleto no cinto e o aviso de onde
  ficaram as suas coisas (#281).
- O tablet na mão ocupa menos espaço, e a tela dele se lê no escuro (#277).
- Os avisos de conquista aparecem no canto esquerdo, um por vez, e não interrompem cenas nem o começo de uma luta. O botão do
  Create no menu diz o que é (#286).

### Defesa
- Sacos de areia, Hesco, cavalo de frisa e arames: receita, desgaste pelos zumbis e conserto. Tranca de porta (#85).
- **A sentinela do SecurityCraft agora gasta munição do TaCZ**, tirada do contêiner que está embaixo. Ninho de metralhadora com
  a Browning e aviso de torreta sem munição ou sem energia (#86).
- Drone de reconhecimento com câmera, bateria e barulho (#87).
- Torre de Monitoramento: o filtro Mutant reconhece todos os mobs do Mutants & Zombies, e a mira não passa de um mundo para
  outro (#68, #80).
- A Torre de Monitoramento mira para baixo até 90° em qualquer distância do alcance: no alto, ela acerta do pé dela até longe.
  Para cima, até 90° em mobs a até 5 blocos dela na horizontal; mais longe continua em 60°.
- **Arma da Torre de Monitoramento inclinada:** o carregador, a caixa de munição e a mira não entram mais no bloco. O suporte avança
  numa haste o que cada arma precisa.
- A arma da Torre de Monitoramento não some mais quando o bloco da torre sai da tela e ela continua à vista.
- O clarão da Torre de Monitoramento sai da ponta do cano, com silenciador ou sem, e o fogo e a fumaça não saem mais voando.
- Cada luz de estado da Torre de Monitoramento tem uma cor só: antes os lados mostravam a cor de outra luz.
- Arma gasta até o fim na Torre de Monitoramento para de mirar e de atirar e mostra *Broken*. Com Auto Repair, ela se repara e volta a
  atirar sozinha. Antes a face ficava em *Firing* sem acertar nada.
- Uma face da Torre de Monitoramento não fica mais atirando sem ferir ninguém depois de acertar um infectado de elite que empurra
  (*Knocking*), e as armas agora acertam o infectado colado na torre.
- Som, recuo e clarão da Torre de Monitoramento saem um por tiro: antes se ouviam mais tiros do que ela dava.
- Quebrar a Torre de Monitoramento, bater nela ou correr em cima solta partículas da cor dela, não mais roxas e pretas.
- Mobs escondidos perto da Torre de Monitoramento não a impedem mais de atirar nos que estão à vista mais longe.
- O que a Torre de Monitoramento mata não dá mais Rotten Heart nem Mutant Core. O resto cai igual, e o que você mata ao lado dela
  continua dando tudo.

### Aparência
- Armaduras com volume em sete níveis, de roupa remendada a traje antibomba, e nove escudos (#70).
- Fornos, bancada, lampião, tocha e prensa de munição com modelo novo; cada Blueprint tem o próprio desenho (#71).
- **Todos os fornos do Iron Furnaces com modelo 3D próprio**: Copper, Silver, Emerald, Crystal, Netherite e o Wireless Heat
  Transmitter se juntam a Iron, Gold, Diamond e Obsidian. Gold e Diamond ganharam uma parte de cima mais alta. O augment não muda
  o desenho, e nada muda em velocidade ou receita.
- **A chama do forno fica na boca do forno**: a céu aberto, o vento a levava para o chão, a um ou dois blocos. A fumaça ainda vai com o vento.
- Comidas, bebidas, remédios, materiais, metais e ferramentas com modelo 3D próprio, no tamanho real (#63, #69, #72).
- Em terceira pessoa dá para ver recarga, golpes, comida e mapa na mão, curativo, portas e móveis (#64, #78).
- HUD no clima do pack: vida, água e comida são um coração, um cantil e um pedaço de carne. `/heartbeat off` tira o
  movimento (#62, #67).
- Inventário em forma de mochila, que muda com a que está nas costas, e baús e botões da mesma lona. Saem da tela o painel de
  dias, as barras de armadura, ar e experiência e os indicadores de temperatura: viram avisos. A lista do JEI só aparece ao
  buscar (#98).
- Telas de personagem, extras, atributos e estatísticas na mesma lona (#100).
- Tablet, livro e mochila se sujam de barro e sangue, e se limpam com água. `/grime` ajusta ou desliga (#107).
- Cinto de aparelhos com rádio, Geiger, relógio, bússola, lanterna e amuleto (tecla N) (#98).
- Telas do AE2, Create, TaCZ, caixas de loot e barris limitados no estilo do pack (#57).
- As seis músicas tocam no mesmo volume (#73). Os sons de cada zona não estalam na repetição (#97).
- Armas de golpe com som próprio para cada material, fornos com som de acender, trabalhar e apagar, e barulho ao quebrar móveis
  (#106). Sons do ônibus de abertura com volume parelho e sem corte seco (#108).
- As cidades parecem mais gastas: mármore, coral vivo, taças e blocos de diamante saem, e o vidro quebrado tem desenho novo
  (#268).
- Chapa branca, amarela, laranja e azul-clara com a tinta desbotada e lascada, em barcos, trailers, torres e galpões (#269).
- **Ferramentas e objetos do saque com modelo 3D de hoje**: mais de cem, de machados a relógios (#185, #186, #187, #188,
  #189, #232).
- Os móveis das cidades aparecem em até três estados de desgaste (#351).
- O papel de parede das casas está rasgado, e o reboco é mais claro (#273).
- De dia, com o shader, os interiores e a sombra são mais claros (#340).
- As cinco pedras coloridas do terreno têm tons de pedra (#313).
- O kit de primeiros socorros, a munição, o lixo e os blocos reforçados combinam com o resto (#331).
- Em terceira pessoa, os pés não escorregam ao andar, e agachar é suave (#178).
- Quem dirige põe as mãos no volante (#181).
- Uma cerca sozinha aparece como poste, e uma grade sozinha, como cano (#260).
- Os lampiões do porto de Cutler's Landing têm uma meia por cima (#182).
- **Round Assembler com visual de alta tecnologia**, no bloco, na tela e no JEI: painel escuro no lugar do metal enferrujado. As luzes
  do bloco ficam azuis com a máquina parada e verdes trabalhando, com as balas andando na esteira e a prensa batendo nelas. A tela ganhou um visor: diz se a máquina está parada, trabalhando, sem
  energia ou com a saída cheia, quanto já fez, quanto tempo falta, a energia guardada e o consumo por tick. Shift-clique num upgrade
  o põe no slot dele, e não mais no meio dos materiais. Velocidade, consumo, efeito dos upgrades e automação não mudam, e as
  máquinas que já estão no mundo continuam com o que têm dentro.
- **A Round Assembler Recipe agora é o Jogo de estojos** (Casing Set): uma bandeja de estojos no lugar do papel e das lixas, com um
  desenho por nível. Na bancada, o metal do nível entra no lugar do papel e das lixas: ferro (nível 1, rende 4), bronze (nível 2, rende
  3), latão (nível 3) e Chapa Pesada (nível 4). Botões, corante, processadores e circuito continuam iguais. Cada lote gasta 1, como
  antes, e a munição sai de 2% a 7% mais cara, conforme o nível. Os que já estão no mundo viram o item novo e seguem valendo.
- A barra, a pepita e a chapa de latão do Create ficam amarelas, como o Jogo de estojos de nível 3. Antes apareciam cinza, parecidas com aço.

### Textos
- Descrições, etiquetas, telas e avisos que ainda saíam em inglês agora têm texto em português e espanhol: remédios, granadas e
  armas corpo a corpo da LRTactical (com "Cura", "Usos" e "Remove"), SecurityCraft, TFMG, Simple Hearts e alguns do Mekanism,
  das aeronaves e do Improved Mobs. A ficha da Amoxicilina avisa que ela não detém a infecção, e a da Vaselina diz o que ela
  dá: absorção, não resistência.
- As fichas dos corações e da Sopa Podre, os avisos ao usá-los e os combustíveis dos cilindros de motor vinham em inglês de dentro do
  próprio mod, sem tradução possível. Agora saem no idioma do jogador. Em espanhol, também os atributos das armas (golpe crítico,
  roubo de vida e outros) e a explicação de cada um.
- Os textos das quests, dos avisos e das telas próprias estão em português e espanhol, com o inglês como base. A Torre de
  Monitoramento continua em inglês (#59, #93).
- Itens do pack com nome em português e espanhol, e armaduras também nos outros países (#58, #61).
- Móveis, carros, enlatados, curativos e efeitos com nome em espanhol, e boa parte também em português. Escolher "Español
  (Argentina)" ou outro espanhol no menu não deixa mais o pack em inglês; em troca, mudar de idioma demora uma recarga
  (#209).
- Em espanhol, o Apotheosis inteiro: prefixos do saque, gemas, raridades, mesas e o aviso de chefe por perto (521 textos). Em espanhol e
  português, os botões das telas do FTB, como o "Fechar" dos prêmios.
- Mais blocos com nome em espanhol e em português: 333 nomes em espanhol e 1.245 em português que apareciam em inglês, de canos,
  minérios e máquinas do TFMG a blocos reforçados do SecurityCraft, estradas, canhões e fornalhas. Os 46 blocos próprios de cada
  lugar e as manchas do chão, que mostravam o código ("Place Mine", "Ground Coal Thin"), têm nome nos três idiomas.
- Os objetos também: 390 nomes em espanhol e 681 em português, como armas brancas, granadas e remédios, latas, sal, lingotes e
  ferramentas de chumbo e aço, peças de carro e de máquina, cartões de acesso e cápsulas de munição.
- Cem blocos com o nome do que se vê, nos três idiomas: a mesa de encantamentos virou "Bancada de Eletrônica", o suporte de poções
  "Equipamento de Laboratório", o atril "Console", o capacho "Colchão", e os tijolos do Nether, a pedra do End, as madeiras
  distorcida e carmesim e a areia das almas têm nome pela cor. Mudaram junto as janelas, carrocerias e versões reforçadas, os títulos
  das telas, os avanços e as missões que os citam. A descrição diz "Nome original: …", e a busca do JEI os acha pelos dois nomes.
- Nomes em inglês do Doomsday Decoration refeitos: o mod cortava as palavras ("Hangingclo the S", "C of Fee Machine") e numerava as
  variantes ("Fridge 2", "Wallpaper 5"). Os números saíram também do espanhol e do português. Olhar para uma caminhonete não mostra
  mais "block.doomsday_decoration.vehicle_collision", e outros 80 blocos sem nome ganharam um. A rachadura e os desenhos de criança
  na parede, que se chamavam estante e gaveta, têm o nome certo.
- Aviões, helicópteros, bombas e granadas têm nome em espanhol e em português: o Civilian Aviation inteiro vinha em inglês. O jogador
  que volta infectado, a mochila caída e outras 22 entidades mostravam o código ("entity.hordes.zombie_player") e ganharam nome nos
  três idiomas.
- A descrição de cada aeronave, a tela de cores, os avisos de voo e as teclas do Civilian Aviation também saem em espanhol e em
  português. Em inglês, as descrições chamam cada aeronave pelo mesmo nome do objeto.
- A vacina protótipo, o soro bruto e o antígeno Lázaro têm nome em espanhol e português, e o Amuleto de Alerta explica como
  ler o barulho e a luz no cinto (#284).
- Aviões, helicópteros e 24 entidades que mostravam um código têm nome em espanhol e português, com descrições, cores e
  avisos de voo (#318, #347).
- Os avisos da busca do JEI saem em espanhol e português (#309).
- A lista de itens não mostra mais blocos de piada, marcas de verdade nem cores de doce (#316).

### Correções
- Com duas camas encostadas, quem se muda pra Larkin não fica mais de pé à noite ao lado da sua: deita, mesmo com o jogador olhando.
- Fabricar um palé e desmontar dava madeira e ferro sem fim. Agora ele custa 4 tábuas e 4 pepitas de ferro. Os palés dos prédios
  continuam rendendo o mesmo.
- Dez títulos do guia de campo eram mais largos que a página ou encostavam na borda; em espanhol, dois se pisavam. Ficaram mais curtos.
- Criar um mundo novo não trava mais o jogo quando um spawner nasce na borda de um chunk (#118).
- Um mundo novo não congela mais no primeiro minuto, quando o vale termina de ser calculado e ainda nasce terreno: o jogo e a linha que
  gera o terreno podiam ficar esperando um pelo outro para sempre. Era raro; foi visto uma vez, num servidor. Sair do mundo, ou parar
  o servidor, enquanto as cidades ainda são calculadas também não trava mais, pelo mesmo motivo.
- Quem morre infectado não vira mais um zumbi que leva os itens: tudo fica no corpo (#54).
- Laboratório Zero: a arena não se perde mais quando o jogador chega antes do terreno; mundos com a arena perdida se consertam
  sozinhos. Sair e voltar no meio da luta não cria um segundo Patient Zero (#79).
- O jogo solta a memória do mundo anterior ao sair dele (#68).
- O SecurityCraft não escreve mais um anúncio no chat ao entrar no mundo (#143).
- O sinalizador da Última Aurora e o protocolo do nível 6 voltam a funcionar; antes o clique não fazia nada (#148).
- Os 277 blocos de rua e da barraca militar (contêineres, postes, placas, luminárias) soltam material ao quebrar; antes não
  soltavam nada (#152).
- **A história volta a avançar sozinha:** com os dias, ao chegar aos lugares e com os eventos. O livro marca os passos feitos (#165).
- O filtro de mutantes da torre de monitoramento mostra os mutantes (#147).
- As armas de golpe voltam a ter som próprio ao acertar um corpo; antes todos os sons de arma se desligavam no terceiro golpe (#159).
- Ao descer do ônibus o jogador acorda na parada de Larkin de verdade também em mundo novo, e o jogo volta a saber a altura do chão nas
  cidades (#161, #183).
- O jogo não trava mais por meio segundo a cada segundo por causa da missão da Route 9, e os três lugares dela ficam na estrada, não
  no centro de Larkin. Eli Dace acha as paradas dele e os encontros não acontecem mais dentro dos povoados (#160).
- A fita de polca dá o prêmio, os moradores conseguem se mudar para a sua base e o viajante do terraço não fica dentro da
  caminhonete (#164).
- A cena de abertura não começa no meio de uma luta, protege também quem está pegando fogo, e a tela de classe espera o ônibus
  chegar. O extintor na mão volta a apagar o fogo do jogador (#153).
- As pessoas do vale e as das filas de Larkin voltam a aparecer; os personagens olham para você, dormem na cama e reagem a golpes
  (#167, #170).
- O drone de reconhecimento decola, e a câmera segue o mouse (#171).
- Os botões de estatísticas e de classe voltam a aparecer no inventário, e ganham tecla própria: Alt+L e Alt+K (#168).
- Em mundo novo, o telefone, as pessoas e as marcas da história ficam na parada de Larkin, e não longe dela; o mesmo vale para a
  escola, o hospital e os outros lugares. Mundos onde isso já tinha saído errado se corrigem, se ninguém jogou ali ainda (#179).
- O nome do mod não sai mais em cima do nome do item nas receitas do Round Assembler (#169).
- A tecla M sem mapa lido mostra um aviso em vez de uma tela preta (#144).
- Em terreno novo não há mais lagos de lava no meio das ruas nem embaixo dos prédios, as rampas e pontes largas têm o mesmo asfalto
  das ruas, e as avenidas não têm mais terra e grama por cima (#190, #191, #193).
- Quem usa o painel de uma torre de rádio antes das missões anteriores não fica mais com a missão *Radio tower* presa. Quem já ficou
  preso também a cumpre (#199).
- Larkin nasce inteira em quase todos os mundos novos, com a praça e a parada, e cada quarteirão num nível só (#197).
- Na parada e na praça de Larkin não nascem mais infectados ao seu lado: o jogo tratava os dois lugares como prédios
  infestados (#217).
- Um mundo criado logo depois de outro, sem fechar o jogo, não nasce mais com as ruas e as cidades do anterior (#216). Os que já
  nasceram assim não se consertam.
- Não há mais pedras flutuando sobre as ruas e a praça. Só em terreno novo (#215).
- Nenhuma estação de trem nasce mais em cima da parada, da praça nem dos outros prédios de Larkin. Só em mundo novo (#219).
- Ruínas, torres e prédios de outros mods não nascem mais em cima de Larkin (#219).
- Não sobram mais blocos escuros soltos nas ruas em cima de poças, carros e parquímetros. Só em terreno novo (#219).
- Em alguns mundos a mina do ato 9 ficava sem edifício (#219).
- Corrigida a causa mais provável de uma queda rara ao entrar num mundo: os mods agora carregam um de cada vez (#222).
- As ruas de Larkin não têm mais crateras em mundos de deserto, selva ou neve. Só em terreno novo (#228).
- A garrafa de água agora ferve também na fogueira e na fogueira das almas, como a missão *Purified water* pede: até 4 de uma vez,
  em 30 s. Antes só a fornalha funcionava (#94).
- A munição achada em móveis e carros sai em punhados. Saía sempre uma bala só (#236).
- Marisol e Pete se mudam mesmo para a sua base, quem está de visita pode ficar para morar, e quem espera em cima de um carro
  não cai mais (#196).
- Ônibus: a câmera não atravessa mais o motorista, e o mundo não aparece por um instante antes da viagem (#198).
- As peças de proteção com mais de um desenho aparecem no corpo, a cidade vista na abertura tem a luz certa, e um lugar da
  história que não coube no mapa ganha um ponto válido (#238).
- O painel antigo do dia não pisca mais ao levar um golpe, e o aviso "Inventory isn't generated" não aparece mais ao olhar um
  baú (#213, #220).
- **A quest das chapas de aço não trava mais o livro**: ela aceita a chapa que o martelo e as prensas dão. Havia 115 quests
  depois dela. As chapas antigas continuam valendo (#257).
- **Vilas, ruínas e outras construções não nascem mais em cima dos prédios das cidades do vale**, e nenhum portal do Nether
  em ruínas nasce no meio de uma rua. Só em mundo novo (#263).
- **Na taiga de pinheiros gigantes, a fila da parada de Larkin aparece no lugar certo**, sem rochas em cima da parada; e as
  árvores não tapam mais as rampas de rua. Só onde ninguém passou (#264).
- **A praça de Larkin, onde se aparece e se renasce, não fica mais coberta por árvores**, nem na selva (#267).
- **As pessoas do vale não morrem mais longe do jogador**, e a morte só é avisada a quem as conhecia. Quem é chamado se vira
  antes de responder (#287).
- A Torre de Monitoramento e as suas melhorias agora saem em espanhol e português, também num servidor dedicado (#302).
- A guia de campo não mostra mais "Format error" nas páginas com porcentagem (#306).
- Ao acordar em Larkin já se vê o céu: antes a tela ficava quase preta por uns 5 segundos (#308).
- As pessoas que esperam de pé em Larkin não ficam mais invisíveis depois da cena de acordar (#301).
- O aviso de prédio infestado só aparece ao entrar no prédio, e não na calçada nem na rua (#283).
- Quem espera em cima de um carro não desce antes da hora nem fica preso no teto (#270).
- O escudo comum fica com um só desenho, em vez de trocar sem parar (#293).
- Num servidor, quem sai no meio de uma horda consegue voltar logo (#294).
- O teto do celeiro da granja de Larkin não tem mais duas frestas. Só em mundo novo (#274).
- **As espirais vermelhas da infecção não tapam mais a vista em primeira pessoa** (#210).
- "[O] Interact" só aparece onde a tecla faz alguma coisa. Nos móveis já revistados, diz que estão vazios (#295).
- O mapa do vale, a chegada a Larkin e a descida do ônibus travam bem menos o jogo (#364).
- Baldios, trechos curtos de via e a praça das outras cidades não contam mais como prédio infestado (#327).
- As copas de árvore sem tronco não ficam mais no ar em cima das ruas (#346).
- Na parada de Larkin, a árvore que passa da beirada do lote sai inteira. Só em mundo novo (#341).
- A geladeira revistada e os televisores das barricadas não dão mais luz (#336, #337).
- Com duas camas encostadas em Larkin, os dois dormem (#333).
- A represa, os achados da estrada e os vagões do trem de carga saem inteiros e com as paredes certas em qualquer direção. Só
  em mundo novo (#356, #357).
- Dá para chegar a pé à cabana de Renner, ao lixão e aos outros lugares de campo: há uma escada onde o terreno cai. Só em
  mundo novo (#361).
- Nenhum prédio do Lost Cities sai em cima de uma rota do vale, e as pontes não têm mais buracos na pista. Só em mundo novo
  (#362, #363).
- O aviso de horda diz a noite certa também para quem dormiu na noite do dia 7 ou entrou tarde num servidor (#359).
- Depois de apagar as hordas no fim da história, dá para dormir (#360).
- Um infectado parado a um bloco de um muro de sacos de areia ou Hesco agora alcança e bate nele (#358).
- As pessoas do vale não esquecem mais quem ajudou e quem bateu nelas: com umas vinte pessoas conhecidas, o jogo guardava um texto
  vazio no lugar da memória delas (#368).
- Rampas de rua e trechos de estrada não ficam mais pela metade para sempre quando se sai do mundo logo depois de chegar (#368).
- **Voltar a um servidor não trava mais em "conectando".** Às vezes o jogo parava de escutar o servidor ao entrar e caía aos 30
  segundos. Era uma falha do Minecraft com o Forge, e não do servidor nem da sua internet (#382).
- Num servidor, quem começa não vê mais o minimapa nem o radar do Xaero antes de ganhá-los na história, como já era no mundo
  de um jogador só. Quem já jogava continua com o dele (#381).
- Num servidor, ficar parado na tela de morte não derruba mais você depois de 30 segundos (#386).

### Problemas conhecidos
- Com 4 GB de memória, trocar o idioma com um mundo aberto pode fechar o jogo. Com 6 GB não aconteceu; o recomendado é 8 GB.
- Entrar e sair de vários mundos sem fechar o jogo enche a memória. Com 4 GB, enche na quinta ou sexta entrada. Já era assim na 26.12.6.2.
- Em algumas ruas estreitas de Larkin, parte da horda fica presa em sacos de areia, carros ou móveis, ou nasce num telhado.
- Os infectados perdem o reforço do dia quando você sai do mundo e volta. Já era assim na 26.12.6.2.
- Num prédio infestado, o aviso diz que alguém acordou, mas às vezes ninguém aparece.
- Caleb pode aparecer em cima de um armário na casa da rua Alder.
- A missão *The Last Trip* só existe nos mundos em que o rio do porto tem espaço para a ilha de barcaças.
- Num mundo de versão anterior, uma rampa de rua ou um trecho de estrada que já ficou pela metade continua assim.

### Para quem desenvolve
- `python scripts/testar.py` roda todas as provas que não precisam do jogo (#81). Os geradores respeitam o que foi feito à mão (#55).
- Provas de servidor do clima, dos infectados, das cidades, das máquinas e das missões medem o que dizem, e `testar.py` usa
  metade da memória (#266).
- Cena de acordar junto ao rádio, pronta para a morte com resgate. Ainda não se dispara sozinha (#252).

## 26.12.7.0 — beta (não saiu sozinha; está na 26.12.8.0)

Branch `release/26.12.7.0`, aberta a partir da 26.12.6.0.

### Carne podre com 13 usos
- **Fornalha** (e fornos do Iron Furnaces): 1 carne → 1 couro.
- **Bancada:** 3 carnes → 2 farinhas de osso; 2 carnes + 1 linha → 2 velas; 1 carne + 1 graveto → 2 tochas.
- **Create:** Millstone, 1 carne → 50% de 1 linha; Crushing Wheels, 1 carne → 1 farinha de osso + 25% de 1 osso; Mixer
  aquecido, 4 carnes + 250 mB de água → 2 slimeballs; Mixer, 8 carnes + 1 carvão vegetal + 1 pó de enxofre (de qualquer
  mod) → 2 pólvoras.
- **Immersive Engineering:** Coke Oven, 4 carnes → 1 carvão vegetal + 250 mB de creosoto; Squeezer, 1 carne → 60 mB de óleo
  vegetal; Fermenter, 1 carne → 60 mB de etanol.
- **Mekanism:** Crusher, 1 carne → 2 Bio Fuel; Chemical Injection Chamber, 1 carne + cloreto de hidrogênio → 2 couros.
- A farinha de osso só sai na bancada: o Mixer do Create também executa receitas sem forma, e com 3 carnes na bacia ela
  passaria na frente do Spider Eye, da slimeball e da pólvora (`kubejs/server_scripts/carne_podre.js`).
- Spider Eye (Create) e Cultura Viral (Lázaro) continuam iguais.
- **Autoteste novo:** `apoc_selftest_carne` monta as máquinas, deixa rodar e conta a saída. Entrou na bateria.

### Iron Furnaces: velocidade de volta ao padrão do mod (pedido do dono)
- As fornalhas do Iron Furnaces são a maneira principal de queimar minérios. A `speed` dos quatro fornos que a 26.12.6.0
  tinha deixado mais lentos voltou ao padrão do 4.1.8, lido do código do mod (`config/ironfurnaces-client.toml`), em ticks
  por item: **esmeralda e cristal 60 → 40, obsidiana 40 → 20 e netherite 20 → 5**. Os outros já estavam no padrão: cobre
  180, ferro 160, prata 140, ouro 120 e diamante 80 (a fornalha comum leva 200).
- **Não mudou:** receitas do pack, Rainbow Furnace fora do pack, geração de energia, nível (tier) e troca pelo Upgrade.
- **Autoteste:** o `stFornos` confere a velocidade de todos os níveis com o padrão do mod. O novo `apoc_selftest_fornos_niveis`
  mede o tempo de cada nível, com e sem o augment Speed, e funde em cada um os minérios do vanilla, Create, IE, Mekanism e
  TFMG (bruto, moído, pó e bloco), conferindo que cada metal dá um lingote só. Entrou na bateria.
- **Testado no servidor:** pack 139/139, fornos 42/42 e níveis 29/29. Cada nível levou o tempo padrão, e metade com Speed, e
  fundiu os 95 minérios. No `apoc_selftest_fornos`, a conferência do Upgrade de netherite passou a contar crus + lingotes: o
  forno agora funde o primeiro item antes da conferência.

### Infecção: nome, ícone e visual 3D no jogador (pedido do dono)
- **Defeito:** o efeito aparecia como `effect.hordes.infected`, com ícone roxo e preto. O The Hordes só lê nomes, ícones, sons
  e texturas de `config/hordes/assets`, e o pack trazia essa pasta sem os `assets/`. Agora vêm completos: o efeito se chama
  **Infected** (II, III e IV nas fases seguintes) e tem ícone próprio.
- **Voltaram junto**, pelo mesmo motivo: o uivo do começo da horda, o som de infecção, a textura do zumbi que nasce do
  jogador morto e dos illagers zumbis, a página de curas no JEI e a dica "Cures infection". O ícone da imunidade e o fundo
  da página do JEI foram redesenhados no estilo do pack.
- **Visual 3D por fase**, no corpo, no inventário e para os outros jogadores: mordida e veias saltadas num braço → veias nos
  dois braços e no pescoço, pele esverdeada → cortes, costelas e dentes à mostra, olhos amarelados → pele podre, pústulas e
  olhos que brilham. O relevo é geometria de verdade, por cima da roupa da skin e adaptado à armadura.
- **Primeira pessoa:** o braço mostra as mesmas veias e feridas, também com as armas do TaCZ.
- **Tela:** borda esverdeada só nas fases 3 e 4. O filtro do mod, que tingia a tela inteira e os outros seres vivos de
  vermelho, foi desligado.
- **Quem morre infectado não vira mais um zumbi que leva os itens** (`infectionSpawnsZombiePlayers = false`): tudo fica no corpo,
  como nas outras mortes. Antes, o zumbi andava com as coisas, sem cópia, e se ele caísse na lava tudo se perdia. Zumbis criados
  antes da atualização continuam no mundo com os itens. **Autoteste novo:** `apoc_selftest_infeccao`, na bateria.
- Some ao curar e ao morrer. Tempos, chances e cura não mudaram. Sem mod novo e sem ID mudado. Detalhes: `docs/INFECCAO.md`.
- **Testes (26/12/2026):** no cliente, as 4 fases em três skins (clássica, com capuz e slim), com armadura de ferro e de aço,
  mão vazia e AK do TaCZ, com e sem shader, cura com maçã dourada e morte; dois clientes no mesmo mundo; servidor dedicado
  com um cliente e a bateria completa, sem erro novo no KubeJS.

### Classes do jogador e pontos de atributo (docs/CLASSES.md)
- **Cinco classes**, escolhidas na primeira entrada no mundo (em mundo antigo, no próximo login): Athlete, Marksman, Miner, Medic
  e Scavenger. Só bônus, que continuam depois da morte, e itens iniciais uma vez só. Até confirmar, o jogador fica parado e não
  toma dano.
- **15 extras por pontos:** 3 pontos na criação, sem repetir. Os que os mods não oferecem têm lógica própria: Light Eater, Camel,
  Quiet Steps (tiros incluídos) e Caretaker.
- **Class and Attributes:** botão novo no inventário, ao lado do de estatísticas. Mostra classe, bônus e extras e vende pontos
  por XP, diamantes, Mutant Cores e Advanced Control Circuits, com preço progressivo e depósito sem taxa. O depósito volta inteiro
  ao fechar, morrer, sair, trocar de dimensão ou se o jogo cair.
- **Lista de extras só com linhas inteiras:** a oitava linha (Thick Skin) aparecia cortada embaixo. A lista agora mostra 8 linhas
  completas em qualquer posição, com a roda do mouse ou arrastando a barra.
- **Retraining Manual** (item novo): troca a classe ou só os extras, devolve todos os pontos, espera de 3 dias do jogo.
- **Crowbar** (item novo): arma inicial do Scavenger, igual à espada de pedra.
- Sem mod novo e sem ID mudado. `scripts/confere_ingles.py` ignora os textos das funções de log das classes.

### Livro de quests: progresso que se perdia e quests abertas antes da hora
> **Atenção, mundos existentes:** desta vez algumas quests já concluídas voltam ao começo, e as que estavam abertas antes da
> hora fecham até você cumprir as anteriores. Itens, máquinas e construções não mudam. Depois desta versão, o progresso
> continua guardado nas próximas atualizações. Quem quiser manter tudo pode migrar o mundo, com a pasta
> `config/ftbquests/quests` copiada **antes** de atualizar: `docs/PROGRESSAO.md`.

- **Defeito:** o FTB Quests não conseguia ler 544 dos identificadores do livro (quests, tarefas e recompensas) e sorteava
  outros. A cada versão que mexia no livro, parte das quests concluídas se perdia e recompensas já pegas podiam ser pegas de novo.
- **Defeito:** pelo mesmo motivo, 143 ligações entre quests sumiam, e 118 quests ficavam abertas desde o primeiro minuto. Agora
  o livro começa com duas (**The end of the world** e **Days and hordes**) e abre o resto na ordem da campanha.
- **Quests opcionais não travam mais a campanha:** Ranger, Turbine, Extended assembler e Arc furnace eram exigidas pela quest
  obrigatória seguinte.
- **Não mudou:** textos, tarefas, recompensas e quantidade de quests.
- **Testado no servidor (26/12/2026):** mundo da 26.12.6.1 com 90 quests concluídas e 127 recompensas pegas, atualizado para
  esta versão. Sem migrar, 64 quests continuam concluídas; com a migração, as 90 quests e as 127 recompensas ficam. Um jogador
  novo vê duas quests abertas. Autoteste novo `apoc_selftest_quests` 5/5 e a bateria completa sem erro novo no KubeJS.

## 26.12.6.2 — beta (27/12/2026)

Conserto do fim da campanha: a última missão não começava e o NG+ não ligava. Sem mod novo, sem ID mudado e sem mexer em
dificuldade ou receita: os mundos da 26.12.6.1 continuam valendo.

### O Último Amanhecer e o NG+ voltam a funcionar
- **Defeito:** clicar com o **Last Dawn Beacon** (sinalizador) ou com o **Tier 6 Protocol** não fazia nada. No KubeJS o
  `event.cancel()` corta a função ali mesmo, e os dois cliques em `kubejs/server_scripts/lazaro.js` cancelavam antes de fazer
  o trabalho. A última missão não começava e o NG+ não ligava.
- **Correção:** o `cancel()` passou para o fim dos dois cliques. O sinalizador começa as 3 noites e é gasto; o protocolo em pé
  só avisa e, agachado, liga o NG+ e é gasto.
- O mesmo erro foi procurado em todos os scripts do pack: não há outro caso.
- **Provas novas** em `testes/unit` (`node --test testes/unit/lazaro_drone.test.js testes/unit/lazaro_luta.test.js`): 24, sem
  abrir o jogo. O ambiente delas corta a função no `cancel()`, como o KubeJS; com o código antigo, as dos dois itens falham.

### Testes
Servidor dedicado, com jogadores de teste clicando de verdade:
- 26.12.6.1 em mundo novo: falham só os dois cliques.
- O mesmo mundo aberto na 26.12.6.2: itens e avanço guardados, o sinalizador começa a missão e é gasto, e o protocolo liga o
  NG+ só agachado (11/11).
- Mundo novo na 26.12.6.2: dois jogadores fazem as 3 noites com 10 ondas cada e os dois recebem troféu e protocolo (28/28).
  Autoteste do pack 138/138 e War Drone 22/22.
- Não rodaram: o cliente, e os fornos e as estruturas da bateria geral. Nenhum arquivo deles mudou desde a 26.12.6.1.

## 26.12.6.1 — beta (26/12/2026)

O que faltou na 26.12.6.0: tudo o que o jogador vê em inglês, página do CurseForge atualizada e os fornos do Iron Furnaces
testados em jogo. Sem mod novo e sem ID mudado: os mundos da 26.12.6.0 continuam valendo.

### Tudo o que o jogador vê em inglês
- **Quests:** os 13 capítulos (279 quests), os títulos das tarefas e as tabelas de recompensa. As chaves do gerador, que dão
  os IDs, não mudaram: o progresso dos mundos continua.
- **Itens próprios:** nomes e dicas. Os principais: Amuleto de Alerta → **Caution Charm**, Núcleo Mutante → Mutant Core,
  Projeto: X → Blueprint: X, Kit de Armeiro T2 → Tier 2 Gunsmith Kit, Kit de Coleta → Sampling Kit, Amostra-Mãe → Mother
  Sample, Cura Definitiva → Definitive Cure, Sinalizador → Last Dawn Beacon, Bloco de Motor Sucateado → Scrapped Engine Block.
- **Painel de dias:** "Day / Next horde / Zombies / Difficulty / Tier". Os tiers do mundo são Haven, Frontier, Ascent, Summit,
  Pinnacle e Abyss.
- **Chat, títulos, barra do chefe e telas:** progressão, tier do mundo, Projeto Lázaro (Patient Zero, The Last Dawn), Ammo
  Refill Card, Player Statistics, JEI e os minibosses do Apotheosis (Butcher e Mutant Alpha).
- **Lost Souls e Lost Cities:** mensagens dos prédios e descrição do perfil do mundo. Em mundo antigo, as mensagens que o pack
  tinha gravado em português são trocadas ao carregar; o que o dono do servidor mudou fica como está.
- Conferido também no jogo aberto: o cliente de teste leu nome e dica dos 157 itens do pack e do Iron Furnaces. Só 7 itens de
  interface do Ammo Refill Card, que não saem da tela dele, montavam o nome pelo ID em português; agora têm nome em inglês.
- Itens que já existiam com texto gravado neles (bússola do sinal, arma revestida) ficam com o texto antigo até serem usados
  ou refeitos. O `pt_br.json` continua como tradução.
- **Verificador:** `scripts/confere_ingles.py` lê o que aparece no jogo e falha se achar português (0 textos de 2.452; na
  26.12.6.0 eram 888).

### Iron Furnaces: troca pelo Upgrade corrigida
- **Defeito do mod:** agachar e clicar com o Upgrade num forno já colocado trocava o bloco, mas jogava no chão o que estava
  dentro (com augment de fábrica ou gerador, tudo), virava o forno para o jogador e perdia nome, energia e XP guardado. Usar
  o Upgrade em bloco sem conteúdo (pedra, terra) dava erro no servidor.
- **Correção** (`kubejs/startup_scripts/iron_furnaces_upgrade.js`): a troca agora guarda itens, augments, energia, XP, nome
  e direção, nos 13 Upgrades, e não derruba nada. Em bloco que não serve, não acontece nada. Os outros mods não mudam.
- **Augments testados** com um jogador clicando no servidor: Speed, Fuel, Blasting, Smoking, Factory e Generator entram e
  fazem o que dizem. Não precisaram de correção.
- **Autoteste novo:** `apoc_selftest_fornos` (42 conferências; sem a correção, 30 falham). Entrou na bateria.

### Testes
- Bateria completa do `teste_servidor.py --mundo-novo` sem falha e sem erro novo do KubeJS: pack 138/138, drone 22/22,
  estruturas 22/22 e fornos 42/42.
- Cliente aberto com o pack inteiro: painel de dias, livro e janela de quest, Caution Charm, Blueprint, estatísticas, fábrica
  do Iron Furnaces com augments e o mesmo forno depois do Upgrade.

### Página do CurseForge
- **Descrição reescrita** (`docs/curseforge/descricao.md`): dizia 88 mods e trazia números da 26.12.3.0. Agora são 130 mods, a
  curva até o dia 400, a campanha, o War Drone, a Monitoring Tower, os fornos, as zonas de risco e o visual próprio do pack.
- **`scripts/gen_curseforge.py`**: conta os mods, refaz a tabela de créditos e a lista de projetos relacionados
  (`docs/curseforge/projetos-relacionados.md`), e compara a lista com a do formulário do arquivo.
- **Projetos relacionados da 26.12.6.0:** o CurseForge refez a lista pelo `manifest.json` ao aprovar o arquivo. Os 137
  projetos estão certos; não foi preciso mexer.
- README e `docs/PROGRESSAO.md`: números de horda, dificuldade e tier que eram de versões antigas.

## 26.12.6.0 — beta (25/12/2026)

Inclui tudo da 26.12.5.1 (seção abaixo). Novidades: amuleto de alerta, Torre de Monitoramento, estatísticas do jogador,
W.I.T.H.E.R. War Drone, visual "Cidade morta" (packs World e Interface), Round Assembler, Iron Furnaces e a **fase B do
mapa e exploração** (item 231, PR #33): carros do Ultimate Car Mod, helicópteros do Civilian Aviation, comida do
Rationcraft, barricadas, estruturas do Nolando Apocalypse e ambientação. Mods 124 → 130. Ordem dos resource packs, de
baixo para cima: Better Leaves, World, Mekanism CTM, CMG, Tactical PDA, Ambiente, TZP, Interface, Menu.

### Iron Furnaces: fornos em níveis (pedido do dono)
- **Mod novo:** Iron Furnaces 4.1.8 (Forge 1.20.1). Só pede Forge e Minecraft; nenhuma biblioteca a mais. Mods 129 → 130.
- **Receitas** (`kubejs/server_scripts/iron_furnaces.js`): cobre, ferro, prata, ouro e esmeralda como no mod; diamante pede
  aço, obsidiana o componente de aço do IE, cristal a liga infundida e netherite a liga reforçada do Mekanism. O forno e o
  Upgrade do mesmo nível pedem as mesmas peças.
- **Augments:** Speed pede mecanismo de precisão, Generator o dínamo do IE e Factory a Carcaça de Aço do Mekanism.
- **Fora do pack:** Rainbow Furnace (gera 50.000 RF/t e passaria por cima dos geradores do pack) e os fornos do
  Allthemodium (o mod não está no pack). Sem receita e escondidos no JEI.
- **Config** (`config/ironfurnaces-client.toml`, que o servidor também lê): os fornos altos fundem em 60, 40 e 20 ticks por
  item e geram menos RF que o padrão do mod, para não substituir as fábricas do Mekanism; o aviso de atualização e o
  conteúdo baixado da internet ficam desligados.
- **Telas** no estilo do pack Interface (`scripts/gen_interface.py`; a licença do mod, GPL-3, permite a recoloração).
- Os outros fornos (vanilla, IE, TFMG e Mekanism) não mudaram. Sem loot e sem quest nova: é um atalho opcional.

### Textos do JEI e tela do Round Assembler (teste do dono)
- **JEI:** o texto da aba Information, o título da aba de tags e os números das receitas (XP, tempo, combustível) saíam
  pretos no fundo escuro. Agora são cor de osso, pelo mapa de cores do próprio JEI (`assets/jei/gui/colors.json` no pack
  Interface). O shader de texto não mudou, então livros e o nível de XP continuam como estavam.
- **Round Assembler:** a tela e a categoria do JEI trocaram o preto e amarelo pelo metal enferrujado do pack Interface, e os
  textos da máquina (slots, tags, página do JEI) agora estão em inglês. Slots, automação e receitas não mudaram.

### Blocos, itens, armaduras e baús no estilo da capa, entrega 2 (item 243)
- **Resource pack novo: Apocalypse Survival - World** (`scripts/gen_mundo.py`), no lugar do **LAST DAYS, que sai**. Parte
  do desenho do vanilla 1.20.1, com cada material passando por uma receita: concreto descascado com cimento à mostra,
  tijolo com fuligem, bloco de ferro como chapa parafusada, vidro sujo com moldura enferrujada, madeira queimada, metal
  com ferrugem, neve cor de cinza. Cerca de 2.570 texturas: blocos em 32x, itens em 16x.
  - **Variantes sorteadas** em 62 blocos comuns da cidade (concreto, terracota, tijolo, pedra, vidro, bloco de ferro):
    rachado, mais sujo e, no concreto, um raro buraco com o vergalhão à mostra.
  - **Também:** armaduras no corpo, escudo, baús, camas, placas, shulkers, barcos, vagonetes, quadros e a lua vermelha (a
    lua só aparece sem shader: o Complementary desenha a dele). O baú de Natal do vanilla (24 a 26/12) usa o desenho
    normal.
  - **Mods recoloridos** (só licença MIT, créditos em `CREDITS.txt`): Mekanism, Generators, Tools, SecurityCraft e Lootr.
  - **Ficam como estão:** Create (o CMG já dá a cara militar), TFMG, Immersive Engineering, AE2, Sophisticated, TaCZ,
    Doomsday Decoration, Ultimate Car Mod, Rationcraft e os outros sem licença aberta.
  - **Ficam com o desenho do vanilla:** água, rachaduras de quebrar bloco, ovos de spawn, relógio, bússola e estampas de estandarte no escudo.
- **O que muda com a saída do LAST DAYS:** mobs, sons e música voltam ao vanilla (os zumbis continuam do Tissou's e a
  trilha por situação é do Ambience Mini). O pack não tem mais nenhum resource pack de versão antiga, então
  `incompatibleResourcePacks` fica vazio.
- **Ambiente:** sai o `models/block/lily_pad.json`, que só consertava o modelo do LAST DAYS.

### Interface no estilo da capa, entrega 1 (item 243)
O dono escolheu a opção C da proposta: pack próprio completo no lugar do LAST DAYS e do Apocalypse Gui, em duas
entregas. **Esta é a 1 (interface).** A 2 (blocos, itens, armaduras e baús) está na seção acima.

- **Resource pack novo: Apocalypse Survival - Interface** (`scripts/gen_interface.py`), abaixo só do Menu: metal
  escuro, ferrugem e brasa. Cobre botões, HUD (corações, fome, XP, hotbar), inventário, baús, bancadas, abas do
  criativo, livro de receitas, conquistas, avisos e fundo das telas de opções.
  - **Recoloridos** (licença aberta, créditos em `CREDITS.txt` dentro do pack): Mekanism e Generators, SecurityCraft,
    Apotheosis, Apothic Attributes e JEI (MIT), Curios (LGPL), Legendary Survival Overhaul e Immersive Aircraft (GPL).
  - **Redesenhados do zero** (a licença não deixa recolorir): Sophisticated Backpacks/Storage, Corpse, Ultimate Car
    Mod, inventário do Create, Mutant Monsters, Weather2 e CoroUtil. O `scripts/interface_layouts.json` guarda só a
    posição dos slots; nenhum pixel desses mods é usado.
  - **Ficam como estão:** Immersive Engineering (pede permissão), AE2 (licença não comercial), telas próprias do
    Create, TFMG, TaCZ, FTB Quests e as telas do Apotheosis que já eram escuras.
- **Títulos das telas em cor de osso:** o jogo escreve em cinza escuro, que sumiria no metal. O shader de texto
  `rendertype_text` troca só essa cor, só na GUI. No AE2, que continua claro, o texto continua escuro (paleta dele).
- **Fonte:** volta a do vanilla. A do LAST DAYS tinha quase toda letra 1 px mais larga e cortava "Minecraft Realms".
  A tabela de larguras do painel de dias (`hud_dias.js`) passou para a fonte vanilla.
- **Sai o Apocalypse Gui.** O LAST DAYS sai na entrega 2.
- **Menu principal:** o panorama não espelha mais o soldado e a lua. A câmera do 1.20.1 olha 10° para baixo, e o
  `gen_menu.py` supunha 25°: a capa não enchia a tela e o resto era reflexo. Agora ela enche a altura, e em volta a
  cidade continua com céu, ruínas, fumaça e entulho desenhados pelo script. As 25 frases (splash) e as descrições
  dos packs passaram para o inglês, como todo texto que o jogador vê.
- **Céu:** laranja mais forte no amanhecer e no entardecer (`ATM_MORNING` 1,10/0,85/0,60 → 1,50/0,75/0,50 e
  `LIGHT_MORNING` 1,00/0,90/0,75 → 1,10/0,80/0,60 no perfil do Complementary). Meio-dia, noite e biomas não mudaram.

### Ammo Matrix agora se chama Round Assembler
- O nome muda em tudo o que o jogador vê: bloco, título da GUI, categoria e páginas do JEI, itens de receita ("Round
  Assembler Recipe: 9mm" etc.), tags, tooltips, quests dos capítulos 7 e 8 e mensagens dos comandos de teste.
- **Os ids não mudam** (`kubejs:ammo_matrix`, `kubejs:ammo_matrix_recipe_*`, tags, texturas, scripts e os comandos
  `/ammomatrix_*`): máquinas, itens e padrões do AE2 dos mundos existentes continuam valendo.
- As seções das versões anteriores deste changelog mantêm o nome antigo.

### W.I.T.H.E.R. War Drone (o Wither como robô voador)
Documentação: `docs/DRONE_WITHER.md`. Sem mod novo.
- **Wither liberado no Overworld** (exceção no In Control) e com invocação nova: **W.I.T.H.E.R. Drone Core** em cima de
  uma célula 3x3 de Steel Casing, 4 blocos de aço e 4 Encased Fans. O jeito vanilla (areia das almas) foi desligado.
- O núcleo pede chapas de aço, circuito elite, 2 Kits de Armeiro T4, 2 Núcleos Mutantes, Turbine Engine e um crânio de
  Wither Skeleton **ou** um circuito ultimate.
- **Wither Skeleton**: continua nascendo nas fortalezas do Nether (não estava bloqueado lá) e barrado no Overworld.
- **Drops**: Nether Star + circuitos e ligas elite/ultimate, upgrades, Tier Installer, Kits de Armeiro T3/T4, peças de
  arma do IE, pólvora, cápsulas e receitas do Round Assembler para calibres pesados; mais sorteios nos dias 100, 200 e 300.
- **Luta**: vida e armadura pela curva por dia; blindagem reativa limita o dano a 15 por segundo.
- **Visual**: modelo e textura próprios de drone militar enferrujado, nome e barra "W.I.T.H.E.R. War Drone", sons
  mecânicos do jogo e dos mods do pack. Capítulo 7: 2 quests opcionais em inglês.

### Mapa e exploração, fase B (item 231, PR #33)

No changelog do CurseForge da 26.12.6.0 (`docs/curseforge/changelogs/26.12.6.0.md`, seções do fim). Decisões do
dono na proposta (`docs/proposta-item231-mapa-exploracao.md`). Nenhum mod novo adiciona mob hostil; a dificuldade
por dias não mudou.

#### Mods (127 → 129 na 26.12.6.0; 124 → 126 por cima da 26.12.5.1)
- Entraram (CurseForge, 1.20.1 Forge, distribuição liberada):
  - **Ultimate Car Mod** 1.0.45 (`car-forge-1.20.1-1.0.45.jar`);
  - **Civilian Aviation** 1.0.3 e **SnAssets Library - Particles** 1.0.3 (helicópteros do Immersive Aircraft);
  - **Rationcraft** 1.3.7 e **Voidless Framework** 1.3.4 (enlatados e rações);
  - **Just Barricades** 1.0.0 (barricadas de madeira que os zumbis quebram);
  - **Nolando Apocalypse** 1.1.4 (11 estruturas: cidades, escola, presídio, posto, delegacia, avião caído...);
  - **Ambience Mini** 2.7.12 (trilha por situação);
  - só no cliente: **Sound Culling** 2.1.0.
- Resource packs (cliente): **CMG: Parade Protocol** 2.0.2 (build do Create 6) e **Tactical PDA** 1.3 (livro do FTB
  Quests). Ordem no `defaultoptions` na 26.12.6.0: ... Mekanism CTM, CMG, Tactical PDA, Ambiente, TZP,
  Interface, Menu (o Menu continua no topo).
- Saíram: **Day Count** 1.6.2 (e `config/daycount-client.toml`; o "Dia N" é do `hud_dias.js`), **TaCZ JS** 1.5.0,
  **Create: Enchantment Industry** 2.5.4b + **Create: Dragons Plus** 1.11.9 e **Create Slice & Dice** 3.6.0 +
  **Kotlin for Forge** 4.13.0. Nenhum script ou receita do pack usava esses mods.
- Saiu também o **TxniLib** 2.1.0 (cliente): nenhum mod o declara; o Modrinth o lista para o Sodium Dynamic Lights,
  mas um cliente de teste sem ele, com tocha na mão de noite e 48 zumbis em volta, rodou sem erro.

#### Carros (Ultimate Car Mod, `kubejs/server_scripts/veiculos.js`)
- Oficina com **Projeto: Oficina Mecânica** (catalisador; recompensa garantida da quest Combustíveis, também no
  sorteio e no airdrop) + aço e mecanismo de aço do TFMG.
- Carrocerias de metal com chapa de aço (a SUV com chapa pesada do TFMG), rodas de borracha do TFMG ou **Pneu Usado**,
  tanque com tanque de aço do TFMG, bateria de chumbo, capacitor e ácido sulfúrico.
- Motores na Mechanical Crafter: **Bloco de Motor Sucateado** (3 cilindros e caminhão) e **Módulo de Injeção
  Eletrônica** (6 cilindros e caminhão). As duas peças não têm receita: só loot.
- Combustível: gasolina (eficiência 100) e diesel (120) do TFMG (`defaultconfigs/car/fuel.toml`, tag
  `#car:gas_station`). A cadeia de biodiesel do UCM (prensa, reatores, gerador, cabos) saiu.
- `defaultconfigs/car-server.toml`: buzina não espanta mob (`horn_flee = false`). Teclas sem conflito: Alt+R liga,
  Alt+B buzina, Alt+I abre o carro.

#### Helicópteros (Civilian Aviation)
- **Dragonfly** (4 cores): Kit de Rotor Militar + motor + hélices + canos + casco + chapas de aço do IE.
- **Ranger** (14 cores): Dragonfly + Painel de Aviônica + hélice reforçada + componentes de aço.
- Removidas por regex as 18 receitas originais. O Painel Danificado conserta com circuito avançado + 2 componentes
  eletrônicos. Kit de Rotor: torre de rádio e base militar, airdrop (6%), elites tier 3+ (2%), minibosses e bosses do
  Apotheosis (15%) e 1 garantido na quest "Asas giratórias".
- Peças do Immersive Aircraft: casco e hélice com chapa de alumínio do TFMG, canos reforçados com cano de aço,
  hélice reforçada com componentes de aço do IE. Os aviões do Civilian Aviation ficam com as receitas dele.
- Stages novos: `veiculo` (dirigir um carro) e `helicoptero` (pilotar o Dragonfly ou o Ranger).

#### Comida (Rationcraft)
- Latas no grupo `comida_enlatada` (mercado, casa, restaurante, porão) e ração militar (grupo novo `racao`: ração,
  bolacha, salame, scho-ka-kola) na base militar e no esconderijo. As latas comem sem abridor.
- Bebidas e latas com caldo com hidratação do LSO (`kubejs/data/rationcraft/legendarysurvivaloverhaul/thirst`): copo
  de água crua igual à garrafa vanilla, água quente, chás, suco cítrico, chocolate, café.

#### Muralha e SecurityCraft
- **Just Barricades**: 6 lajes = 4 barricadas, 4 camadas; um zumbi encostado tira uma camada (chance de 1% por tick,
  era 2,5%); graveto conserta (25% de devolver). `config/just_barricades-common.toml`, nomes em pt-BR.
- **Reforçador do SecurityCraft só para portas, alçapões, portões de cerca e grades de ferro**
  (`startup_scripts/securitycraft_reforcador.js`: poda o mapa estático que as 3 rotas de reforço usam). Minas,
  sentinela, câmeras e o resto do SecurityCraft continuam; as receitas que pediam blocos reforçados que não dá mais
  para fazer (sentinela, câmera, teclado, IMS, lentes...) pedem o bloco comum (`server_scripts/securitycraft_receitas.js`).
- Reforçador nível 1: chapa e componente de aço do IE + **Projeto: Reforçador** (recompensa da quest Chapas de aço);
  níveis 2 e 3 partem do anterior.
- Quests da Fortaleza: "Muralha" virou **Barricadas** (16 barricadas, sem prometer bloco inquebrável), o Reforçador
  vem depois das chapas de aço do IE, e Minas e Artilharia passam a depender das barricadas. Quest nova: Portão
  reforçado.

#### Rejeitado no teste: Modern Mayhem
- O **[MM] Modern Mayhem** (conferi as quatro versões mais novas, 1.1.4 a 2.0.1) derruba o cliente na abertura: o mixin
  `GunHudOverlayMixin` procura `handleInventoryAmmo` no HUD do TaCZ, que não existe no TaCZ 1.2.0-hotfix2 do pack
  (o servidor não carrega esse mixin, por isso o teste headless passou). Saiu com a GeckoLib, que só ele usava; o
  grupo de loot `equip_militar` também saiu. O TaCZ não pode voltar para 1.1.x (o Apotheosis Modern Ragnarok é
  feito para o 1.2.0).

#### Rejeitados no teste de cliente: os três opcionais pesam na horda
- **ExtraSounds Next** 1.5.6, **CameraOverhaul** 2.1.2 e **EnhancedVisuals** 1.8.36 eram opcionais "se não pesarem
  nas hordas". Cliente de teste (1600x900, distância 10, noite na cidade do spawn, 48 zumbis em volta, uma rodada
  de cada): com os três, 234 FPS de média e p10 172 na horda; sem eles, 289 de média e p10 248 (−19% na média,
  −31% no p10). Parado na cidade não mudou (347 e 326). O servidor integrado ficou igual (20 TPS, mediana 14 ms).
  Saíram os três; não deu para medir um por um (o jogo do dono abriu e os testes pararam).

#### Nolando Apocalypse (3 consertos)
1. `structure_modifier` dos mobs extras (do mod nolandozombies, que não está no pack) desligado (`forge:none`).
2. As 8 tabelas que os GLMs dele acrescentam em todo baú (armas e munição do TaCZ de qualquer tier, itens de outro
   mod) ficaram vazias; as 26 tabelas de baú apontam para os tipos do pack (casa, apartamento, cofre, escritório,
   laboratório, esconderijo, posto e os novos `delegacia` e `destroco`). Os blocos de caixote de armas, pilha de
   munição e kit de primeiros socorros soltam arma T1, munição T1 e item médico.
3. As 11 estruturas entram no `avoidStructures` do Lost Cities (a cidade não corta a estrutura).
- Espaçamento (chunks): cidades grandes 140/90, distrito 120/80, Mirazad 120/80, escola 130/80, presídio e roda-gigante
  160/100; posto, delegacia, avião caído e estande de tiro mais comuns, 48/28. Spawners só de zumbi (55, já eram).

#### Loot (`scripts/gen_loot_estruturas.py`)
- Grupos novos: `bloco_motor`, `injecao`, `rotor`, `avionica`, `racao`; tipos novos: `oficina`
  (`lcmt:chests/factory_maintenance_kit`, o melhor para o Bloco de Motor), `delegacia` e `destroco`. Pneu Usado, kit
  de reparo e galão no grupo `veiculo`. Projetos Oficina e Reforçador no grupo `raro` (capítulo 3).
- Airdrop: pool nova com Kit de Rotor (6%), Painel de Aviônica (5%) e Painel Danificado (10%).

#### Ambientação
- **Ambience Mini** (`ambience_music/`): explorar (dia e menu), noite, combate e horda, com prioridade para a horda.
  Trilha CC0 do OpenGameArt, créditos em `ambience_music/CREDITOS_AUDIO.md`. A flag `horda` vem do
  `server_scripts/ambientacao.js` (noite de horda, das 18000 às 24000 do dia múltiplo de 7), que também toca a
  trombeta de invasão vanilla para todos no começo da horda.
- **AmbientSounds**: região "cidade morta" no pack "Apocalypse Survival - Ambiente" (vento entre prédios, corvos de
  dia e pássaros sinistros à noite perto de concreto, tijolo e vidro).
- **Sound Culling** no preset Balanced, sem cortar TaCZ, AmbientSounds, música e a trombeta (`config/soundculling.json`).

#### Correção no merge na 26.12.6.0
- `server_scripts/ambientacao.js`: a reescrita da fase B tirou a criação do placar `apoc_predios` (Lost Souls →
  stages `predios_1/5/15/30`). Em mundo novo o placar não existia e as quests de prédios limpos não andavam; voltou
  junto com a flag da horda.

#### Mundos existentes
- Estruturas do Nolando só em chunks novos. Blocos reforçados que já existem continuam reforçados; o reforçador só
  não reforça mais paredes. O "Cozinha automática" (Slice & Dice) sumiu do livro; itens dos mods removidos somem.

### Estatísticas do jogador: botão no inventário

Pedido do dono: um botão no inventário com todas as estatísticas do jogador, cada linha no formato
`[!] Nome da estatística  Valor` (com `%` quando for porcentagem), e o `[!]` explicando para que ela serve.
- **Onde:** botão de gráfico (20x18) no inventário e na tela do Curios, no lugar do livro de receitas do vanilla (ou ao
  lado dele, se estiver na tela). O inventário do criativo não tem o botão.
- **O que mostra:** 74 estatísticas em 7 categorias (Combat, Ranged, Defense, Body, Survival, Utility, Progress), com
  rolagem e um botão por categoria. Tudo em inglês. Valor verde = melhor que o valor base, vermelho = pior.
- **Botão antigo:** o de atributos do Apothic Attributes (10x10, em cima do boneco) foi desligado em
  `config/attributeslib.cfg` (`Enable Attributes GUI = false`), para não haver dois botões com a mesma função. Ele só
  mostrava atributos, sem unidade e com nomes técnicos, e não dá para acrescentar temperatura, sede, abates etc. nele.
  Os atributos dos mods continuam iguais: só a janela saiu. As fórmulas de combate do arquivo são as padrões do mod.
- **Caution, Noise e Light** só têm valor com o Amuleto de Alerta equipado, a mesma regra do painel do Mob Senses.
- **Days Survived** conta os dias do calendário desde a última morte (`apoc_vida` nos dados do servidor). Em mundos
  que já existiam, o começo da vida atual é estimado pela estatística do vanilla.
- **Como foi feito:** sem mod novo. `startup_scripts/estatisticas.js` (lista, textos e botão),
  `server_scripts/estatisticas.js` (valores; o cliente não conhece alguns atributos, como dano e repulsão),
  `client_scripts/estatisticas.js` (tela do LDLib), `scripts/gen_estatisticas_art.py` (texturas na paleta do pack
  Interface, sem depender dele). O autoteste do servidor confere que todas têm valor.

### Torre de Monitoramento: defesa automática de base com as armas do TaCZ
- **Máquina nova** `kubejs:torre_monitoramento`, **Monitoring Tower** (Multiblocked2 + KubeJS, sem jar novo;
  `docs/TORRE.md`): 4 suportes laterais (N, E, S, W), cada um com uma arma do TaCZ posta na GUI e desenhada no suporte (modelo 3D da própria
  arma), girando para o alvo, com recuo e som de tiro. Gasta FE o tempo todo (10 FE/t parada, 40 FE/t em combate,
  100 FE por tiro; buffer de 100k) e a munição da arma (balas soltas ou Ammo Box nos 4 slots de até 3 pilhas). Energia e itens
  entram só por cima e por baixo.
- **Só hostis**: nunca atira em jogador, pet, aldeão ou passivo (nem com eles na linha de fogo), nem através de
  blocos (raycast); face com bloco encostado fica "Obstructed". Varredura a cada 10 ticks.
- **Tiro de verdade do TaCZ** por um atirador falso por face: dano da arma, afixos e gemas do Apotheosis Modern
  Ragnarok (crítico, sangramento, fragilizar, ferida grave, dano de fogo...), revestimento de poção e durabilidade
  (TACZ: Durability) como na mão do jogador. Respeita carregador, tempo de recarga e ferrolho. RPG e
  lança-granadas não são aceitos na v1.
- **Upgrades** (um slot de cada), chips de circuito 32x32 com cor por tipo e marca de nível: **Range I–III**
  (+8/+16/+24 blocos, base 16), **Efficiency I–III** (15/30/45% das balas da recarga não saem do estoque) e **AI
  Targeting** (capítulo 7: prioridade Nearest / Strongest / Fastest / Armored), feitos da **Tower Upgrade Board**.
- **GUI** com estado de cada face, liga/desliga geral e por face no estilo do Ammo Refill Card (ícone de check /
  proibido em 3D, tooltip On/Off), redstone (Any / High / Low) e filtros de alvo (Zombie, Mutant, Other, Named),
  medida para a fonte do pack sem nada sobreposto.
- **Toda em inglês**, também com o jogo em pt_br: itens, GUI, estados, tooltips, Projeto, quests e página do JEI.
- **Dono**: só quem colocou e o time dele (FTB Teams) abrem e quebram (admin no criativo também).
- **Progressão**: receita com o novo **Blueprint: Monitoring Tower** (Projeto, catalisador), da quest "Tower
  blueprint" (Fortaleza, depois da 1ª arma; 4 quests novas), do sorteio de Projetos (`cap2_ok`) e do airdrop.
- **Teste 3 do dono**: a arma emperrada (TACZ: Durability, ex.: MG338 em 1/75) agora é destravada e recarregada
  sozinha (*Clearing jam*), e a torre faz recarga tática sem alvo; armas com superaquecimento não esquentam nem
  travam montadas; os setores das faces passaram de ±45° para **±60°** (a diagonal entre duas faces era ponto cego,
  agora as duas atiram); **Ammo** virou 4 slots verticais com até 3 pilhas cada e o total ao lado do slot; coluna
  de **Upgrades** com 4 slots ao lado do Ammo; upgrade novo **Auto Repair** (capítulo 5: repara com FE só o
  desgaste que a arma ganhou na torre, 100 FE por ponto, quest "Self-maintenance").
- **Correção** (`armas_eventos.js`): a ponte "Dano de projétil" do Apotheosis e o revestimento de poção das armas
  davam "redeclaration of var attacker" em todo acerto (`const` dentro do `try`) e nunca rodavam; agora usam `var`.
- `pack/index.toml`: o hash de `mob_senses_hud.js` estava desatualizado desde o PR #22.

### Amuleto de Alerta: o painel Caution / Noise / Light do Mob Senses não vem mais ligado
- **Item novo** `kubejs:amuleto_alerta` ("Amuleto de Alerta", `startup_scripts/amuleto_alerta.js`, textura de
  `scripts/gen_amuleto_art.py`): vai num slot de **Amuleto** (charm) do Curios (tag `curios:charm`). Só com ele
  equipado o painel do Mob Senses aparece; sem ele o painel fica escondido desde o primeiro quadro (antes ele vinha
  sempre). `mob_senses_hud.js` desliga o desenho do mod a cada quadro e só desenha o painel (escala 0,6, como na
  26.12.5.0) com o amuleto num slot do Curios. Funciona em multiplayer sem pacote próprio: o Curios já sincroniza os
  slots do jogador com o cliente dele. O `/mshud on|off`, o `enabled=` do cliente e o `allow_client_hud` do servidor
  continuam valendo. Se o desenho em escala falhar, cai para o painel original do mod, ainda só com o amuleto.
  Usa `var` dentro do evento (correção da 26.12.5.1, PR #19).
- **Slots**: o LSO dá 1 slot de Amuleto ao jogador; o pack soma mais 1 (`data/apocalypse/curios/slots/charm.json`,
  `operation: ADD`), para o amuleto não brigar com o Potion Charm do Apotheosis nem com o kit de primeiros socorros
  do LSO. **Só 1 Amuleto de Alerta por jogador** (`CurioEquipEvent` recusa o segundo).
- **Receita** (bancada, `server_scripts/amuleto_alerta.js`, id `apocalypse:amuleto_alerta`): 1 linha em cima,
  chapa de cobre + válvula eletrônica + chapa de cobre no meio, 1 redstone embaixo. Pede a prensa e a lixa do
  Create (capítulo 2): dá para ter antes ou logo depois da 1ª horda.
- **Apotheosis 7.4.8** (sem mod novo): o mod só aplica afixos e gemas na armadura e nas mãos. O script registra a
  categoria de saque `apocalypse:amuleto` (só este item, sem slot do vanilla: na mão não dá nada) e:
  - **raridade e afixos** na Mesa de Reforja e no saque do Apotheosis: 17 afixos de armadura passam a aceitar o
    amuleto (`scripts/gen_amuleto_apotheosis.py` grava as cópias em `kubejs/data/apotheosis/affixes/armor/`):
    atributos Abençoado (vida), Afortunado (sorte), Ferroforjado (armadura), Espiritual (cura recebida), Robusto
    (repulsão), Tocado pelo Aço (resistência) e Levado pelo Vento (velocidade); habilidades de redução de dano
    (explosão, físico, fogo, queda, magia) e de efeito ao levar dano (cegueira em quem bateu, resistência,
    vitalidade, velocidade, cura). Comum a mítico sem erro de "Failed to execute LootRule";
  - **sockets e gemas**: 14 gemas ganham um bônus de classe "Amuleto" igual ao bônus de armadura delas
    (`kubejs/data/apotheosis/gems/`); Terra, Realeza, Endersurge, Matamagos e Inferno (sem bônus de atributo) não
    entram no amuleto;
  - os atributos dos afixos e das gemas valem no slot do Curios (`CurioAttributeModifierEvent`, UUID estável por
    slot, aparecem no tooltip "Quando usado como Amuleto" e no painel de atributos do Apothic Attributes); as
    habilidades passam pelo `LivingHurtEvent` (o Apotheosis só lê armadura e mãos).
- **Quests**: "Amuleto de Alerta" no capítulo 2 (depois de "Válvula eletrônica") e "Barulho e luz" no Manual de
  sobrevivência explicam o painel, o slot, a receita e o Apotheosis (`scripts/gen_quests.py`; 267 quests).
- **Prévias**: `scripts/preview_amuleto.py` (projeção a partir de um print: painel antes, sem e com o amuleto; item,
  receita, slots e tooltip).
- **Teste** novo `zz_teste_amuleto.js` (servidor de teste): 50 verificações, 0 falhas (item, tag, receita, 2 slots,
  painel sem/com amuleto, 1 por jogador, categoria, afixos de comum a mítico, atributos entrando e saindo do slot sem
  vazar, nada na mão, gema Guardião encaixada dando armadura, Bloqueador reduzindo golpe físico, Ligeiro dando
  Velocidade). Suítes antigas sem falhas: progressão 136, Ammo Refill 123, CobbleGen 104, Lázaro 165; KubeJS 11/11
  startup e 29/29 server sem erros, também depois de `/reload`.

### Boneco de treino: MmmMmmMmmMmm (Target Dummy)
- **Mod novo:** MmmMmmMmmMmm 1.20-2.0.12 (CurseForge 225738, arquivo 7963208, `dummmmmmy-1.20-2.0.12-forge.jar`,
  CC0), `side = "both"`. Boneco de treino que se coloca no chão e mostra o dano de cada golpe e o DPS. Serve para
  comparar armas do TaCZ, encantamentos e afixos do Apotheosis sem gastar zumbi. O boneco não morre nem dá saque.
- **Dependência nova:** Moonlight Lib 1.20-2.16.40 (CurseForge 499980, arquivo 10493645,
  `moonlight-1.20-2.16.40-forge.jar`), `side = "both"`. O MmmMmmMmmMmm pede `moonlight [1.20-2.16.19,]`.
- **Receita** (a do mod, sem mudança): fardo de feno em cima de um suporte de armadura, na bancada.
- Mods: 128 → 130. Sem config nem quest próprias nesta etapa. A config do Apotheosis Modern Ragnarok já trazia
  `dummmmmmy:target_dummy` no `armor_squash_blacklist`.

### Snad: areia que faz cana-de-açúcar e cacto crescerem mais rápido
- **Mod novo:** Snad 20.1.0 (CurseForge 241344, arquivo 5432114, `Snad-20.1.0.jar`, de RoBrit / TheRoBrit, todos os
  direitos reservados), `side = "both"`. O sha1 é o mesmo no CurseForge e no Modrinth. Sem dependências além do
  Forge 47+ e do Minecraft 1.20.1. É a única versão Forge 1.20.1 do mod.
- **Blocos:** Snad (2 areias), Snad Vermelha (2 areias vermelhas) e Snad das Almas ("Suol Snad", 2 areias das almas),
  na bancada, sem forma. Cai como areia. A cada tick aleatório o bloco dá mais ticks de crescimento (`Growth Speed`
  da config) à coluna de planta em cima dele: cana-de-açúcar, cacto, bambu e o que mais aceitar areia; a Snad das
  Almas faz o mesmo com o fungo do Nether. Serve para fazenda de cana (papel do Ammo Matrix) e de cacto.
- **Tradução:** `kubejs/assets/snad/lang/pt_br.json` (`scripts/gen_ptbr.py`), porque o mod só traz inglês, polonês e
  chinês.
- **Conflitos:** nenhuma outra receita sem forma de 2 areias, 2 areias vermelhas ou 2 areias das almas nos 126 jars do
  pack, e nenhum script do KubeJS mexe em areia. As tags `*_plantable_on` do mod somam às do Immersive Engineering e do
  SecurityCraft (sem `replace`). Não adiciona mobs.
- Mods: 126 → 127. A config (`snad-common.toml`: `Growth Speed` e `Movement Speed` da Snad das Almas) fica no padrão
  do mod.

### Ajustes de HUD: Caution abaixo do FPS e fundo do painel de dias (teste do dono, 1920x1080)
- **Caution / Noise / Light** (`startup_scripts/mob_senses_hud.js`): o painel ficava em cima do contador
  "FPS | MIN | AVG" do Chloride. Agora desce para logo abaixo dele em qualquer escala de GUI, sem sair da borda
  esquerda. O FPS do Chloride fica a 12 px reais do topo (`verticalMargin` do `[overlay.fps]`), com a altura de uma
  linha de texto da GUI, e o painel começa 3 px de GUI abaixo.
- **Painel de dias** (`server_scripts/hud_dias.js`): o texto passava do fundo pela esquerda porque a tabela de
  larguras era a da fonte vanilla, e o LAST_DAYS (ligado por padrão) tem a fonte mais larga, com quase toda letra
  1 px a mais. A tabela agora é a da fonte do LAST_DAYS, medida no jogo e conferida em 10 linhas. O fundo envolve
  todas as linhas com a mesma margem (3 px de GUI) nos 4 lados, e a largura segue a linha mais longa. Se o jogador
  usa outra fonte, `client_scripts/hud_dias_cliente.js` mede as linhas com a fonte dele (canal `apoc_hud`) e corrige
  só a largura do fundo no cliente. Nada de variáveis do Painter: uma variável que o cliente não definiu derruba o
  jogo ao desenhar.
- **"Dia X" e o painel**: o "Dia X" ia em 0,30 da altura e encostava nas coordenadas do minimapa em 1280x720. Agora vai
  em 0,325 da altura, e o painel fica logo abaixo dele. Os dois descem junto com o minimapa quando há ícone de efeito
  no canto superior direito: o Xaero desce o minimapa 26 px de GUI por fila de efeitos (bons e ruins).
- Testado em servidor dedicado + cliente em 1920x1080 e 1280x720, com escala de GUI 1, 2, 3, 4 e automática, com efeito
  bom, com efeito bom e ruim, no dia 123 (linhas mais largas) e com o LAST_DAYS desligado.

### Texturas "Cidade morta" no lugar do visual medieval — `docs/proposta-texturas-apocalipse.md`
- **Por quê:** o Ashen 16x se descreve como "a medieval-fantasy take on Minecraft". Ele trocava 98% dos blocos e a GUI
  (moldura de pedra entalhada), e o mundo ficava com cara de castelo, não de fim do mundo. O dono escolheu a opção A
  da proposta (prévias e comparação em `dist/preview-texturas-apocalipse/`).
- **Resource packs ligados por padrão** (`config/defaultoptions/options.txt`, só em instalação nova), de baixo para
  cima:
  1. Motschen's Better Leaves 9.6
  2. **LAST DAYS 32x** (trocado depois pelo Apocalypse Survival - World, item 243, no começo desta versão; CurseForge 53922, arquivo 4629817, CC BY-NC-SA): pack pós-apocalíptico completo.
     Concreto vira chapa rebitada, vidro ganha tela de arame, madeira escura e podre, pedra e terra sujas, mobs e
     sons novos e trilha sonora própria (mantida a pedido do dono).
  3. Mekanism CTM (Fusion) 1.1
  4. **Apocalypse Gui 1.0.0** (trocado depois pelo Apocalypse Survival - Interface, item 243, no começo desta versão; CurseForge 1283450): GUI de concreto manchado de sangue e musgo, com telas do
     vanilla, TaCZ, Legendary Survival Overhaul, Sophisticated e Curios.
  5. Apocalypse Survival - Ambiente (grama e folhas secas)
  6. Tissou's Zombie Pack 2.7 (os zumbis continuam dele, com textura e som)
  7. Apocalypse Survival - Menu (da 26.12.5.1, no topo: só a tela de título, panorama, logo e frases)
- **Saem:** Ashen 16x, Realistic Woods, Fusion Connected Glass, Fusion Connected Blocks e Fusion Block Transitions.
  Os três do Fusion desenhavam vidro, blocos e grama no estilo vanilla limpo por cima do LAST DAYS. O mod Fusion fica,
  por causa do Mekanism CTM. Resource packs: 9 → 6. Mods: sem mudança.
- **Arquivo de 1.19:** o LAST DAYS só tem arquivo marcado para 1.19 (pack_format 9). Ele carrega normalmente na
  1.20.1 e está em `incompatibleResourcePacks` no `options.txt`: sem isso, o Minecraft o tiraria da lista na
  primeira abertura e mostraria o aviso de versão. O packwiz aceitou o arquivo, e o `manifest.json` do export do
  CurseForge o referencia como os outros (arquivo aprovado no CF e com distribuição liberada).
- **Shader, perfil "céu poluído"** (`shaderpacks/ComplementaryUnbound_r5.10.1.zip.txt`), valores conferidos contra as
  listas do `lib/common.glsl` do r5.10.1:
  - Neblina no máximo (`ATM_FOG_MULT` 0,80 → 0,95) e mais perto (`ATM_FOG_DISTANCE` 70 → 45).
  - Cores lavadas: saturação 0,80 → 0,65 e vibração 0,85 → 0,70.
  - Céu de dia amarelado de poeira (`ATM_NOON` 1,10/0,95/0,75), nascer do sol cor de ferrugem
    (`ATM_MORNING` 1,10/0,85/0,60) e sol mais fraco (`LIGHT_NOON_I` 0,85 → 0,80).
  - Nuvens cor de fuligem (`CLOUD_R/G/B` 75/75/80 → 85/80/65).
  - Poças na chuva (`RAIN_PUDDLES=1`).
- **Correção no Ambiente:** o modelo de vitória-régia do LAST DAYS aponta a partícula para uma textura que não existe
  no pack (`item/custom_items/lily_pad`), e quebrar uma vitória-régia soltaria partículas roxas e pretas. O Ambiente,
  que fica acima dele, traz `models/block/lily_pad.json` com o mesmo modelo e a partícula em `block/lily_pad`.
- **Teste no jogo** (cliente de teste com o pack, Forge 47.4.32 e mundo de teste): os 6 packs carregam nessa ordem,
  sem aviso de versão nem pack removido, e o shader compila. Prints reais da cidade do Lost Cities de dia, na chuva
  (tempestade do Weather2) e à noite, do inventário e do HUD estão em `dist/preview-texturas-apocalipse/real/`.
- **Desempenho:** blocos em 32x usam cerca de 4 vezes a memória de vídeo do atlas de blocos (+100 a 200 MB). Na
  estimativa, o FPS fica de 0 a 5% abaixo da 26.12.5.0. A RAM sugerida continua 8 GB.
- **Instalação existente:** como antes, o defaultoptions só vale em instância nova. Em instância já existente,
  ligue os packs em Opções → Pacotes de recursos na ordem da lista no topo desta versão. O perfil novo do shader vem em `shaderpacks/ComplementaryUnbound_r5.10.1.zip.txt`; se o
  visual continuar o antigo depois do update, confira esse arquivo e recarregue com F6.

## 26.12.5.1 — beta (24/12/2026)

Hotfix (branch `hotfix/26.12.5.1`): Immersive Vehicles removido a pedido do dono (aviões continuam, Immersive Aircraft),
menu principal refeito no estilo da capa do modpack e mapa e exploração, fase A do item 231 (veja abaixo).

### Mods (128 → 124)
- Saíram o **Immersive Vehicles (MTS)** 25.0.0 e os 3 content packs que só existem por causa dele: **Official Content
  Pack** V30, **Trin Civil Pack V4** 4.5.0 ("tcp V4") e **Trin Part Pack** 2.29.0. Nenhum outro mod dependia deles.
- `config/mtsconfig.json` (combustíveis do TFMG nos motores do MTS) removido.

### Receitas (`kubejs/server_scripts/projetos.js`)
- Saíram as receitas de parafusos e vela de ignição do MTS feitas com peças do TFMG. O motor do Immersive Aircraft
  continua pedindo vela e ferro fundido do TFMG.

### Quests (capítulo 4 · Estradas Mortas, agora "Aviões e expedições")
- Saíram as quests do Immersive Vehicles: Oficina de veículos, Bancos e chave inglesa, Pé na estrada e Posto de
  gasolina (10 → 6 quests). A linha do Immersive Aircraft passa a depender direto de Combustíveis (capítulo 3), e a
  Expedição (2.000 blocos) passa a depender do Primeiro voo. A Caixa industrial que vinha em "Pé na estrada" foi para
  o Biplano. As quests que ficaram mantêm o ID, então o progresso delas continua valendo nos mundos existentes.
- O stage `veiculo` (`progressao.js`) não é mais dado. "O sinal do Laboratório Zero" agora sugere levar um avião.

### Menu principal no estilo da capa (resource pack "Apocalypse Survival - Menu")
- Pack novo em `resourcepacks/Apocalypse Survival - Menu`, gerado por `scripts/gen_menu.py` a partir de
  `art/apocalypse-survival-cover.png`. Fica no topo da ordem do `defaultoptions`, então vence o logo, o panorama e as
  frases de qualquer outro pack (o LAST DAYS da 26.12.6.0 traz um logo verde "LAST DAYS MINECRAFT REALMS", panorama
  verde e frases em inglês de outro mapa).
- **Logo**: o título "APOCALYPSE / SURVIVAL" recortado da capa, com contorno e sombra, e "— WASTELAND —" em ferrugem
  no lugar do "Java Edition".
- **Panorama**: a capa (lua vermelha, soldado no blindado, fábricas em chamas, horda) aparece sem distorção ao abrir
  o menu; em volta, a mesma cidade mais escura, céu de fuligem e chão de entulho. Escurecimento no alto e no pé da
  tela para o logo e os botões lerem bem.
- **Frases** (splash): 25 frases do tema em português, em laranja.
- `panoramaScrollSpeed:0.0` no `defaultoptions`: em instalação nova o fundo fica parado, igual à capa. Quem quiser o
  giro liga em Opções → Acessibilidade → Velocidade do panorama (Panorama Scroll Speed).
- Sem mod novo. O "Merry X-mas!" de 24/12 (e o "Happy new year!" de 1/1 e o "Spooky" de 31/10) é fixo no código do
  Minecraft e não sai por resource pack.
- `index.toml`: corrigido o hash desatualizado de `kubejs/startup_scripts/mob_senses_hud.js` (vinha do PR #19).

### Mundos existentes
- Veículos do MTS no mundo, itens `mts:` em inventários e baús e blocos colocados (bancadas, bomba de combustível,
  decoração) somem ao carregar o mundo. Ao abrir o mundo, o Forge pode avisar que há conteúdo de mods ausentes.

### Mapa e exploração, fase A (item 231)

Sem mod novo: configs, datapack (`kubejs/data`) e KubeJS. Detalhes em `docs/MAPA.md`, loot em
`docs/LOOT_ESTRUTURAS.md` e teste em `docs/TESTE_SERVIDOR.md`. Spawners e estruturas mudam só em chunks novos; o
loot vale para baús ainda não abertos.

#### Zonas de risco (`dificuldade.js`, `config/incontrol/areas.json` e `spawn.json`)
- Distância de (0,0), o maior entre |x| e |z|: **Z0** até 400 (vida e dano ×0,8; metade dos spawns naturais de zumbi
  negada pelo In Control, sem tocar nas hordas), **Z1** até 1.200 (normal), **Z2** até 2.500 (vida ×1,15, dano ×1,1,
  +5 p.p. de elite) e **Z3** depois (vida ×1,35, dano ×1,2, +10 p.p. de elite e tier +1). Multiplica o que o dia já
  dá; tudo numa constante (`DIF_ZONAS`) e no `areas.json`, fácil de mudar.

#### Estruturas só com zumbis
- Lost Cities: spawners das cidades agora são de zumbi, husk, zumbi aldeão e crawler (antes esqueleto, aranha, blaze
  e bruxa). Structory: sem aldeões, illagers, bruxa e creeper nos pools; spawners de aranha da mansão viram ar.
  Big Lost City: os spawners já eram de zumbi (os 2 creepers fixos do armazém são barrados pelo In Control).
- Qualquer outro spawner que não seja de zumbi (masmorras e minas do vanilla, spawners de pillager de outros mods,
  todos embaixo da terra) vira spawner de zumbi quando o chunk carrega (`startup_scripts/spawners_zumbi.js`), inclusive
  em mundos existentes. Achado pelo teste automatizado.

#### Loot por tipo de prédio (`scripts/gen_loot_estruturas.py`)
- 14 tipos (casa, apartamento, porão, escritório, cofre, mercado, loja, fábrica, laboratório, posto, restaurante,
  túnel, esconderijo, militar) com comida, água, remédios do LSO e do lrtactical, ferramentas, sucata, peças, munição
  e armas descarregadas do TaCZ, combustível do TFMG, peças de avião e Projetos.
- As tabelas do Lost Cities, LCMT, Big Lost City, Structory, Cinch's e Radio Towers apontam para esses tipos; saíram
  totem, maçã encantada e diamante. O Lost Cities escolhe o tipo pela part e pelo andar (posto, restaurante e cabana
  do LCMT, túnel de trem, porão, andares altos).
- Portões: arma e munição T2 com o capítulo 3; T3 com o capítulo 5 e dia 180; T4 nunca em baú. O Apotheosis
  continua pondo afixo e gema no loot das tabelas `chests/`.

#### Configs
- **Immersive Aircraft**: arquivo completo (`"version": 1`); combustível só gasolina, diesel e querosene do TFMG.
- **Sons**: Sound Physics com menos raios e limite de gemidos/passos de zumbi por tick; Presence Footsteps com
  volume 65 e no máximo 20 entidades com passos.
- **Lootr**: baús de loot com a textura do resource pack (`vanilla_textures`).
- **Logo do menu** próprio no pack "Apocalypse Survival - Ambiente" (o do LAST DAYS sai achatado no 1.20.1). O pack
  "Apocalypse Survival - Menu", acima na ordem, tem prioridade; este logo fica de reserva se o Menu for desligado.
- **Simple Hearts**: coração podre e pedaço só quando o jogador mata o zumbi.

#### Teste automatizado
- `scripts/teste_servidor.py` (servidor sem janela, RCON, bateria e relatório), `test-kit/` com o autoteste
  `zz_selftest.js` e a bateria; `scripts/sync_server.py` agora limpa `kubejs/` e `config/` do servidor antes de copiar.

## 26.12.5.0 — beta (23/12/2026)

Release com a Ammo Matrix, a ambientação e a campanha (branch `release/26.12.5.0`). Inclui todas as correções da 26.12.4.1 (Cast Iron sem Blaze Burner, Large Gunpowder Pile no Osmium Compressor, tutorial WASD desligado, GUI Scale 3 e a guarda contra o crash do The Hordes); veja a seção 26.12.4.1 abaixo.

### Ammo Matrix (substitui a Matriz de Munição) — `docs/AMMO_MATRIX.md`
- **Mods** (CurseForge, Forge 1.20.1), 91 → 93: **Multiblocked2** 1.0.40 (`multiblocked2-1.20.1-1.0.40.jar`, projeto
  1104057, máquinas data-driven com energia FE, traits de itens e GUI própria) e **LDLib** 1.0.52.a (projeto 626676,
  dependência). O Custom Machinery não tem versão para 1.20.1 (só 1.16/1.18/1.19/1.21), por isso o MBD2.
- **Máquina Ammo Matrix** (`ldlib/assets/mbd2/machine/ammo_matrix.sm`, gerado por `scripts/gen_ammo_matrix_sm.py`):
  bloco no estilo do Inscriber do AE2 em preto e amarelo (prensa animada nas faces laterais; ver abaixo), GUI com grid 3x3, slot da
  Ammo Matrix Recipe, seta de progresso, saída, barra de FE e, na aba da esquerda, os slots de Speed e Energy Upgrade
  com símbolo no fundo (">>" e raio) que some quando há upgrade no slot. Receita: placas de
  aço, processador de engenharia (AE2), Gun Smith Table, revestimento de aço e circuito básico (Mekanism), mecanismo
  de precisão (Create).
- **Animação de prensa** (`scripts/gen_ammo_matrix_art.py`, prévias com `scripts/preview_prensa.py`): nas quatro faces
  laterais, uma janela com uma prensa. Trabalhando, o martelo desce, estampa um disco de latão no molde, o cartucho
  (latão com ponta de cobre) cresce e a esteira leva a bala para fora enquanto o próximo disco entra (14 quadros,
  1,4 s por batida); a lâmpada pisca vermelha na batida e os anéis do topo acendem. Parada (ociosa ou esperando
  energia/espaço na saída): prensa em cima, janela vazia, lâmpada apagada. É uma textura animada do vanilla
  (`ammo_matrix_press_on.png.mcmeta`) no modelo de bloco: o atlas anima uma vez para todas as máquinas, sem
  renderer por bloco nem GeckoLib (o pack não tem), então muitas máquinas lado a lado não pesam (todas batem no
  mesmo ritmo). Som: um "tchac" de pistão baixinho em loop enquanto trabalha (`machineSound` do estado working do
  MBD2, volume 0,2); sem partículas. O estado waiting volta ao modelo parado e sem som.
- **Energia**: base = Advanced Crushing Factory do Mekanism sem upgrades: 5 processos × 50 J/t = 250 J/t = 100 FE/t,
  com a velocidade reduzida em 40% (200 ticks / 0,6 = 333 ticks = 16,65 s por lote; 33.300 FE por lote).
  Buffer de 400.000 FE (cabe o lote mais caro, com 8 Speed Upgrades: 33 ticks × 10.000 FE/t).
- **Upgrades**: Speed Upgrade e Energy Upgrade do próprio Mekanism, até 8 de cada, com as fórmulas do Mekanism
  sobre a nova base (ticks = 333 × 10^(−s/8); FE/t = 100 × 10^((2s − e)/8)), em
  `kubejs/server_scripts/ammo_matrix_maquina.js`. Ex.: 8 Speed = 33 ticks a 10.000 FE/t; 8 Energy = 333 ticks a
  10 FE/t; 8 + 8 = 33 ticks a 1.000 FE/t.
- **Ammo Matrix Recipe**: 32 itens, um por munição (TaCZ + Daffa's Arsenal; o LesRaisins não tem munição). Nível pelo
  tier da primeira arma que usa a munição: papel (nível 1), lixa, lixa vermelha e lixa azul (níveis 2–4), todos com
  ponto vermelho. Texturas com volume (`scripts/gen_ammo_matrix_art.py`, prévias com
  `scripts/preview_receitas.py`): luz em cima/à esquerda, sombra e espessura embaixo/à direita, canto dobrado mostrando
  o verso, contorno escuro e selo vermelho com brilho; o nível 1 tem linhas de texto e as lixas têm grão crescente
  (2 e 3 nas cores das lixas do Create, 4 azul). Nome e tooltip pelo lang (pt_br e en_us): nível e material,
  "Produz N× munição por lote", código de cor do corante e para que serve. Bancada (nenhuma usa munição): papel + botões de madeira e, nos níveis altos, lixas do Create,
  processador lógico/de engenharia do AE2 e circuito avançado do Mekanism, com 1 corante no centro — o código de cor
  da munição dentro do nível, que torna cada receita única.
- **Receitas da máquina**: Ammo Matrix Recipe no slot de receita + materiais no grid em qualquer ordem; a Ammo Matrix
  Recipe é **consumida a cada lote** (a máquina é reutilizável, a receita é componente do craft; o slot aceita até
  16). Materiais iguais aos da antiga Matriz (100–125% da Gun Smith Table).
- **JEI**: categoria própria "Ammo Matrix" (ícone e catalisador = a máquina) com o layout da GUI: slot da receita
  (consumida), grid com os materiais, seta, saída com a quantidade, barra de energia e tempo/FE por lote. As 32
  receitas aparecem em "receita" da munição e em "usos" da Ammo Matrix Recipe e dos materiais. A quantidade da saída
  fica numa plaquinha abaixo do slot (o número no slot cobria o rótulo do calibre da TaCZ) e a seta usa
  `ProgressTexture` explícita (o construtor com `ResourceTexture` da `ProgressWidget` corta a imagem ao meio).
  Tooltip dos slots: o JEI 15.75 pede o tooltip com `getTooltip(builder, ingrediente, player, flag)`, que o renderer
  do LDLib 1.0.52.a não implementa, e os slots saíam sem tooltip (a saída só com "Recipe By"); o próprio LDLib
  passa a desenhar o tooltip completo de cada slot (`setShouldRenderTooltips`), e as receitas da máquina usam ids
  `kubejs:ammo_matrix/...` (mesmo namespace da categoria, sem "Recipe By"). R/U e favoritos seguem pelo slot do JEI.
- **Nomes no JEI**: as tags `kubejs:ammo_matrix_recipes` e `kubejs:ammo_matrix_recipes/nivel_1..4` têm nome na aba
  "Item Tags" ("Ammo Matrix Recipes — Nível 1 (Papel)" etc.) em `assets/kubejs/lang/en_us.json` e no novo `pt_br.json`
  (o JEI 15 do Forge lê `tag.item.kubejs.ammo_matrix_recipes/nivel_1`, com a barra; a forma com ponto vai junto para
  outros visualizadores). Tooltip das Ammo Matrix Recipes sem id cru ("Receita da Ammo Matrix: 50× 9mm por lote",
  nível e corante); páginas de informação no JEI para a máquina e as Ammo Matrix Recipes
  (`client_scripts/ammo_matrix_jei.js`); dicas da categoria em português ("Energia", "Tempo", "Sai N munições por
  lote"). São as únicas tags criadas pelo pack.
- **Automação**: funis, pipes e o Pattern Provider do AE2 (padrão de processamento com 1 Ammo Matrix Recipe + os
  materiais) abastecem por qualquer lado: a Ammo Matrix Recipe vai para o slot de receita (o grid recusa) e os
  materiais para o grid. A saída ejeta para baixo (Pattern Provider embaixo da máquina devolve a munição à rede) e
  aceita extração por qualquer lado.
- A saída das receitas da máquina usa ingrediente NBT estrito (`strongNBT`): o `outputItems` do MBD2 perderia o
  `AmmoId` da munição.
- Tipo de receita `kubejs:ammo_matrix` registrado também no Forge (tipo + serializer) pelo registrador do próprio MBD2:
  o `createRecipeType` do KubeJS no MBD2 1.0.40 só registra no registro interno e as receitas não carregavam.
- **Removido**: a Matriz de Munição (`kubejs:matriz_municao`), as 32 receitas dela na bancada, `municao_ae2.js`,
  `docs/MUNICAO_AE2.md` e `scripts/gen_municao_ae2.py` (virou `scripts/gen_ammo_matrix.py`). Matrizes que já existiam em
  mundos somem ao carregar.
- `scripts/sync_server.py` também copia `pack/ldlib` para o servidor de teste.

### Ambientação
Weather2, Mob Senses, Lost Souls, Big Lost City, Radio Towers e perfil apocalipse do Lost Cities (18 mods; total
111). Detalhes em `docs/curseforge/changelogs/26.12.5.0.md`.

### Campanha e progressão — `docs/PROGRESSAO.md`
- **Livro de quests novo** (`scripts/gen_quests.py`, IDs determinísticos): capítulos 0–8 (223 quests; 0–10 = 253) + Manual de
  sobrevivência. O progresso das quests da 26.12.4 é zerado (capítulos antigos removidos). Recompensas sem armas
  prontas (peças, Projetos, munição, gemas, upgrades, tabelas de saque `reward_tables/`).
- **Stages automáticos** (`kubejs/server_scripts/progressao.js`): prédios limpos (placar `apoc_predios` do Lost Souls),
  cidade (API do Lost Cities), torres (painel de rádio), airdrop, expedição, dias, veículo/avião, elites, afixados,
  miniboss/boss do Apotheosis, `capN_ok` e `lazaro_liberado` (para os capítulos 9–10 da `feature/boss-final`).
- **Projetos** (`startup_scripts/progressao_itens.js`, `server_scripts/projetos.js`, arte em
  `scripts/gen_projetos_art.py`): 7 blueprints catalisadores (`keepIngredient`, funcionam em autocraft do AE2) e Kits de
  Armeiro T2–T4 (1 por arma T2–T4 na Gun Smith Table, `scripts/gen_tiers.py`). Rotas: quest garantida, redesenho,
  cópia, prédio limpo, miniboss, boss, airdrop.
- **Gates entre mods**: carcaça de aço do Mekanism (componente do IE), Inscriber (liga reforçada), controlador ME
  (circuito avançado + Projeto), fábricas e instaladores Elite/Ultimate (Núcleo Mutante).
- **Apotheosis**: bosses/minibosses não-zumbis do Overworld desligados (datapack em `kubejs/data/apotheosis/`);
  minibosses novos Carniceiro e Alfa Mutante.
- **Curva até o dia 400** (`dificuldade.js`): depois do dia 150, +4% vida, +2% dano, +0,18 armadura a cada 10 dias;
  teto no dia 400 (+250% / +125% / +12). Elites: tabelas novas nos dias 200 e 300. Hordas: +4 a cada 7 dias depois do
  dia 125, teto 300 no dia 370; mutantes grandes nas hordas a partir dos dias 200 e 300. In Control: fases
  `apoc_dia120` e `apoc_dia200`.
- **Tier do mundo por progresso** (`tier_mundo.js`): max(tier pelo dia 0/30/90/180/300, tier pelo capítulo 3/5/7/8).
  Mundos antigos podem cair de tier.
- HUD (`hud_dias.js`) usa a curva e o tier novos. Airdrop: pool de Projetos (12%).

### Projeto Lázaro: capítulos 9 e 10, chefe final e Último Amanhecer — `docs/LAZARO.md`
- **Livro**: capítulos 9 Projeto Lázaro (18 quests) e 10 Paciente Zero (11 quests); total 253 quests, 8 tabelas de saque
  (nova: `lazaro`).
- **Itens** (`startup_scripts/lazaro_itens.js`, arte em `scripts/gen_projetos_art.py`): Kit de Coleta, 6 amostras de
  tecido, Painel de Amostras, Soro Bruto, Antígeno Lázaro, Vacina Protótipo, Amostra-Mãe, Cultura Viral, Cura
  Definitiva, Sinalizador do Amanhecer, Troféu Lázaro, Protocolo Tier 6.
- **Cadeia** (`server_scripts/lazaro_receitas.js`): amostras por classe de mutante com o kit → painel (Misturador do Create, 2 de cada) → Câmara de
  Injeção Química (HCl) → Câmara de Reação Pressurizada → Combinador → vacina (tira `hordes:infected`, 20 min de
  `hordes:immunity`). Triangulação pelas 3 torres de rádio → bússola com as coordenadas do Laboratório Zero (por seed,
  3.500–4.000 blocos do spawn).
- **Laboratório Zero**: template NBT `apocalypse:laboratorio_zero` (33×16×33, `scripts/gen_laboratorio_zero.py`)
  colocado pelo KubeJS quando alguém chega a 48 blocos.
- **Paciente Zero** (`server_scripts/lazaro.js` + `startup_scripts/lazaro_eventos.js`): mutant zombie do Mutant
  Monsters com 12.000 de vida virtual, teto de 60 por golpe e 150 por segundo, barra de boss, fora da curva e das
  elites, sem revivência, 3 fases (lacaios; imune até 4 pústulas morrerem + onda; fúria com infecção nível 3),
  coleira, revanche 1 dia depois. Calibrado no servidor com 8 armas T4: 40–87 de dano/s depois dos tetos
  (2,5–5 min de tiro sozinho, 80 s no mínimo em grupo).
- **Cura Definitiva**: Amostra-Mãe catalisadora (volta no autocraft do AE2); 128 doses → Sinalizador.
- **O Último Amanhecer**: 3 noites seguidas de horda do The Hordes (10 ondas de 30 + mutantes grandes) com o dono
  online, vivo e a até 128 blocos da base; sem dormir; falhou, a contagem zera. Vitória: imunidade permanente
  (stage `imune_permanente`), prefixo [Lázaro], troféu e Protocolo Tier 6.
- **NG+ tier 6** ("Abismo", sorte +10): +40% vida, +20% dano, +3 armadura sobre a curva, elites em 40%.

### Recarga da Ammo Box e Ammo Refill Card — `docs/AMMO_REFILL.md`
- **Recarga na bancada** (`server_scripts/ammo_box_receita.js`): receita sem forma no 2x2 do inventário e na mesa de
  trabalho: Ammo Box (ferro, ouro ou diamante; criativa não) + 1 a 8 pilhas de `tacz:ammo` do mesmo calibre → a mesma
  box com o `AmmoCount` somado (Level, cor e o resto da NBT ficam). Box vazia recebe o calibre das balas; calibre
  diferente, calibres misturados ou box cheia: sem resultado. Capacidade do TaCZ (pilha × 3 × (nível + 1)); o que
  passa da capacidade **fica no slot da bancada** (ação de ingrediente própria que ajusta as pilhas antes de o vanilla
  tirar 1 de cada; nenhuma bala se perde). Só na mesa e no 2x2: em outros menus de crafting (terminal de crafting do
  AE2, upgrade de crafting da mochila, Mechanical Crafter) a receita não dá resultado. JEI: uma receita de exemplo
  (box vazia + 9 mm) e página de informação da Ammo Box; as 8 receitas genéricas ficam escondidas.
- **Ammo Refill Card** (`startup_scripts/ammo_refill.js`, `server_scripts/ammo_refill.js`): upgrade do Wireless
  Terminal e do Wireless Crafting Terminal do AE2 (`UpgradeCardItem` do próprio AE2, registrado com `Upgrades.add`,
  1 por terminal). A cada 2 s, com o terminal no inventário e dentro do alcance (`rangeCheck` do AE2: Wireless Booster,
  Infinity Booster Card e Dimension Card valem), recarrega as Ammo Boxes que caíram abaixo do disparo puxando munição
  da rede ME até o alvo, sem passar da reserva. Energia: extração normal da rede + bateria do terminal (50 AE por
  recarga + 1 AE por bala). Mensagem na barra de ação com som; sem munição: aviso (no máximo a cada 30 s) e, se ligado,
  pedido de autocraft (1 job por calibre, 1 box de quantidade, intervalo de 60 s). Box vazia recebe o calibre da arma
  na mão.
- **Tela de configuração** (Shift + clique direito no terminal com o card, ou clique direito com o card na mão): menu
  de baú do KubeJS com uma **HUD moderna** desenhada pelo título (fonte `kubejs:ammo_refill`, um fundo por estado da
  rede, texturas de `scripts/gen_ammo_refill_art.py`; prévias antes x depois em `dist/preview-ammo-refill/hud-moderna/`,
  revisadas em 3 rodadas de crítica). Tema escuro com o amarelo da Ammo Matrix só no que está escolhido; selo do estado
  da rede (Rede OK / Fora de alcance / Sem rede / Sem terminal); botões do AE2 para liga/desliga (VALID/INVALID),
  aviso e autocraft; Boxes em controle segmentado (inventário + hotbar / só hotbar / só o calibre da arma na mão);
  barras com paradas clicáveis para disparo (10/25/50/75%), encher (50/75/100%) e reserva (0/64/256/1k); até 6
  calibres em chips (clique numa bala, box ou arma na cópia do inventário). Poços semitransparentes mantêm o realce
  do mouse. A configuração fica na NBT do card. O inventário do jogador é devolvido na hora (o `openChestGUI` do
  KubeJS tira os itens até a tela fechar; um crash com a tela aberta perderia tudo).
- **Receita do card** (capítulo 8): Wireless Receiver, Calculation e Engineering Processor, Advanced Card e Iron Ammo
  Storage do TaCZ.
- **Quests**: capítulo 2 "Recarga na bancada" e "Ammo Storage" (opcional; ensina o clique com a box no bloco do TaCZ);
  capítulo 8 "Refil automático" (opcional, depois de "Sem fio"). Livro: 253 quests.
- **Texturas do AE2** (card, fundo da tela e botão liga/desliga) são derivadas das do AE2 (CC BY-NC-SA 3.0, créditos
  ao time do Applied Energistics 2).
- Testes: `zz_teste_ammo_refill.js` (78 verificações: receita, card, tela).

### AE2: Wireless Universal Terminal (AE2WTLib) e Circuit Slicer (ExtendedAE)
- **Mods** (CurseForge, Forge 1.20.1), 111 → 113 (114 arquivos no manifest, com o resource pack): **AE2WTLib** 15.3.3 (`ae2wtlib-15.3.3-forge.jar`, projeto 459929,
  arquivo 7251206; pede AE2 [15.4.10,16), o pack tem 15.4.12) e **Cloth Config API** 11.1.165 (projeto 348521,
  dependência obrigatória do AE2WTLib). Architectury 9.2.14 e Curios 5.14.1 já estavam no pack. Os dois são `both`.
- **Wireless Universal Terminal**: junta os terminais sem fio (crafting, pattern access e pattern encoding) num item
  só, com troca pelo botão na tela; Quantum Bridge Card (alcance infinito por uma Quantum Network Bridge) e Magnet
  Card. Atalhos do AE2WTLib (restock, ímã, guardar a mão) e os de abrir terminais vêm sem tecla, então não há
  conflito com as teclas padrão do pack.
- **Slot Curio** (`kubejs/data/apocalypse/curios/entities/terminal_sem_fio.json`): o jogador ganha o slot genérico
  `curio` do Curios, onde o AE2WTLib deixa pôr os terminais sem fio.
- **Ammo Refill Card** no WUT e nos terminais de padrões (`startup_scripts/ammo_refill.js` pelo
  `UpgradeHelper` do AE2WTLib); o ciclo (`server_scripts/ammo_refill.js`) acha o terminal também no slot Curio e aceita
  o Quantum Bridge Card como alcance.
- **Circuit Slicer** (`expatternprovider:circuit_cutter`, o "slicer"): já vinha no ExtendedAE 1.4.22 do pack.
  Corta blocos em circuitos impressos com 100 mB de água (diamante/ouro/silício: 9 por bloco; certus: 4). Custo
  mantido: a receita do mod gasta as 4 prensas do Inscriber (mais um sky stone tank e um stonecutter), então ele só
  vem depois de achar e copiar as prensas; o Slicer não monta processadores, e o Inscriber continua necessário para
  isso. A proporção de material é a mesma do Inscriber; o que muda é a velocidade.
- **Quests** (capítulo 8, opcionais): "Terminal universal" (depois de "Sem fio") e "Circuit Slicer" (depois de
  "Prensas" e "Processadores"). Livro: 255 quests.
- **Testes**: `zz_teste_ammo_refill.js` cobre o WUT (4 slots com 2 terminais, card, refil no inventário e no slot
  Curio, bateria, fora de alcance, tela) e confere que as receitas novas (AE2WTLib, Circuit Slicer, card) não colidem
  com nenhuma outra na grade.

### Ajustes de HUD e quests (teste do dono, GUI Scale 3)
- **HUD "Apocalypse Survival"** (`kubejs/server_scripts/hud_dias.js`): o placar lateral (scoreboard sidebar, com os
  números vermelhos 4/3/2/1) virou um painel do Painter do KubeJS, 30% menor (escala 0,7), no mesmo lugar (direita,
  40% da altura), com as mesmas linhas e cores, fundo escuro e faixa do título. Nova linha
  **"Dificuldade: N.N"** (dourado) com a dificuldade do Improved Mobs (`DifficultyData`, tipo GLOBAL). O objetivo
  `apoc_hud` antigo é removido do mundo ao carregar. O "Dia N" embaixo do minimapa continua igual.
- **Contador "Difficulty 0.0"** do canto superior esquerdo vinha do **Improved Mobs** (overlay
  `improvedmobs.overlay.difficulty`): desligado em `config/improvedmobs/client.toml` (`Show Difficulty = false`);
  o valor agora aparece dentro do HUD.
- **HUD do Mob Senses** (Caution/Noise/Light) 40% menor (`kubejs/startup_scripts/mob_senses_hud.js`): o mod não
  tem opção de escala (só posição, x/y, opacidade, `compact` e estilo `minimal`), então o script, só no cliente,
  desliga o desenho próprio do mod e chama o mesmo `StealthHudOverlay.drawHud` com escala 0,6, respeitando
  `enabled`, F1, F3, espectador e o bloqueio do servidor. Suporta a âncora padrão (canto superior esquerdo). Se der
  qualquer erro, o script se desliga e devolve o HUD original do mod.
- **Quest "Cantil"** (capítulo 1): pedia `legendarysurvivaloverhaul:canteen_empty`, que não existe no LSO 2.4.7
  ("Missing Item"); agora pede `legendarysurvivaloverhaul:canteen` (`scripts/gen_quests.py`). Varredura de todo o
  livro (tarefas, recompensas e ícones de 978 objetos, 361 ids de item): era o único id quebrado.
- **Teste novo** em `zz_teste_progressao.js`: todos os ids de item do livro existem no registro (e acusou o
  `canteen_empty` antes da correção); HUD sem sidebar, com a linha de dificuldade, e larguras do texto.
- Prévia antes/depois na resolução do print (1920x1009, GUI 3): `scripts/preview_hud_ajustes.py <print.png>`
  (gera `dist/preview-hud/`).

### Texturas, shader e desempenho — `docs/proposta-texturas-desempenho.md`
- **Mods novos (14), 113 → 127.** Os de desempenho:
  - **Só no cliente:** Chloride 2.0.3, BadOptimizations 3.0.1, Dynamic FPS 3.11.4, Fusion 1.3.18 (texturas
    conectadas) e Oculus Flywheel Compat 2.0.3.
  - **Cliente e servidor:** AllTheLeaks 1.1.6, Packet Fixer 3.3.2, Clumps 12.0.0.4, Let Me Despawn 1.26.11.1
    (+ Almanac 1.26.11.1), FastSuite 5.1.2, FastWorkbench 8.0.4, FastFurnace 8.0.2 e Chunky 1.3.146.
  - Versões, motivos e conflitos estão na proposta.
- **Resource packs ligados por padrão** (`config/defaultoptions/options.txt`, só em instalação nova), de baixo para
  cima:
  1. Ashen 16x
  2. Realistic Woods 1.1
  3. Motschen's Better Leaves 9.6
  4. Fusion Connected Glass 1.0.1
  5. Fusion Connected Blocks 1.1.0
  6. Fusion Block Transitions 1.0.3
  7. Mekanism CTM (Fusion) 1.1
  8. **Apocalypse Survival - Ambiente** (novo, do próprio pack)
  9. Tissou's Zombie Pack 2.7 (no topo)
- **"Apocalypse Survival - Ambiente"** (`resourcepacks/Apocalypse Survival - Ambiente/`, gerado por
  `scripts/gen_ambiente_colormaps.py`):
  - **Colormaps:** grama e folhagem secas, cor de palha, oliva sujo e sálvia acinzentada, no lugar do verde vivo.
  - **Por que um pack próprio:** o colormap do Ashen só funciona com o Polytone, que não está no pack.
  - **Packs externos avaliados e recusados:**
    - Urban Decay (Modrinth): All Rights Reserved e conversão total, que brigaria com o Ashen.
    - Rust Aesthetic: só GUI.
    - Wasteland Warfare: armaduras 512x.
- **Shader ligado por padrão:**
  - **Configs:**
    - `config/oculus.properties`: `enableShaders=true`.
    - `shaderpacks/ComplementaryUnbound_r5.10.1.zip.txt`: Complementary Unbound r5.10.1 com perfil "fim de mundo".
  - **Visual:**
    - Céu encoberto, com nuvens 1,4x mais densas e mais escuras.
    - Neblina mais perto (início em 70, em vez de 100).
    - Saturação 0,80, contraste 1,15 e sombras dessaturadas.
    - Luz de dia amarelo-poeira, noite azulada (85% da luz).
    - Chuva 1,5x mais visível, água turva, sem arco-íris e poucas estrelas.
  - **Leve:** MakeUp Ultra Fast 9.6b vem junto como alternativa (F7, escolher, Aplicar). Para desligar: F7 →
    Shaders OFF.
  - **Custo:** o Complementary custa de 40% a 60% do FPS e pede uma GTX 1060 / RX 580 ou melhor para ~60 FPS com
    10 chunks.
  - Os valores foram conferidos contra as listas do `lib/common.glsl` do shader.
- **Opções padrão** (instalação nova): render 10, simulação 8, Fancy (o Better Leaves precisa), distância de
  entidade 1.0, biome blend 1 e FPS máximo 120.
- **Dynamic FPS** (`config/dynamic_fps.json`): 15 FPS fora de foco, sem cortar o som, `download_natives` desligado.
- **Manifest:** `recommendedRam` 8192 (`scripts/cf_manifest.py --recommended-ram 8192`). Os 2 shaders e os 8
  packs vão como arquivos do CurseForge no manifest (137 arquivos); o Ambiente e as configs vão em overrides.
- **Correção (bug antigo):** `keepIngredient` dos 7 Projetos devolvia **todos** os ingredientes, na bancada e no
  Molecular Assembler do AE2.
  - **Causa:** `'kubejs:projeto_' + id` vira ConsString no Rhino e o KubeJS monta um filtro vazio.
  - **Correção:** `projetos.js` agora usa `Ingredient.of(...)`.
  - **Testes:** novos testes conferem que só o Projeto volta e que ele fica na grade ao pegar pela saída do
    FastWorkbench.
- **Prévias** (mockup 2D com as texturas reais; o shader é aproximado, sem cliente): `scripts/preview_ambiente.py`
  gera `dist/preview-ambiente/`.
- **Testes:**
  - Progressão 136/0, Ammo Refill 123/0 e Lázaro 165/0.
  - KubeJS 24/24 scripts sem erro e ids das quests válidos.
  - O servidor dedicado sobe com os 9 mods de servidor; os 5 só de cliente não vão para o servidor.

### Coordenadas acima da hotbar desligadas (teste do zip -6)
- O texto colorido "X | Y | Z" acima da hotbar é o overlay de coordenadas do **Chloride** (entrou com os mods de
  desempenho). Desligado em `config/chloride-client.toml` (`[overlay.coords] mode = "OFF"`); o minimapa do Xaero já
  mostra as coordenadas. O resto do arquivo são os padrões do mod.
- O contador "FPS | MIN | AVG" do canto superior esquerdo é o overlay de FPS do mesmo Chloride (`[overlay.fps]
  mode = "ADVANCED"`) e continua ligado.
- Em perfil já existente o arquivo do perfil pode continuar valendo: desligar em Opções → Vídeo → Chloride →
  Overlay → Coordenadas (Off), ou usar um perfil novo.

### Mineração infinita: CobbleGen + Create — `docs/COBBLEGEN.md`
- **Mod novo:** CobbleGen 5.4.12+1.20.1 (CurseForge 581293, arquivo 9826853; cliente e servidor). 127 → 128 mods.
  Sem mod de upgrades (o "Cobblegen Upgrades" não existe para 1.20.1): os tiers são feitos na própria config do mod.
- **Tiers pelo bloco embaixo do bloco gerado** (`config/cobblegen.json5`, gerado por `scripts/gen_cobblegen.py`):
  - T0 sem modificador: pedregulho / pedra / basalto (cap. 2).
  - T1 bloco de ferro: + andesito, diorito, granito, tufo (cap. 2).
  - T2 bloco de latão: + deepslate (cap. 2, latão).
  - T3 bloco de aço do TFMG: + calcita (cap. 3).
  - T4 bloco de aço do IE: + pedra-negra, também no gerador de basalto (cap. 5).
  - T5 bloco de ósmio: + pedra do Fim (cap. 7).
- **Cadeia do Create:** broca → crushing wheels → 5 sedimentos novos (Cinza basáltica, Cascalho profundo, Pó calcário,
  Areia negra, Pó de pedra do Fim; 1 + 10% de chance de outro) → Bulk Washing → pepitas, pós e minérios moídos
  (`crushed_raw_*`). Com as receitas que o Create já tem (cascalho, areia, areia vermelha, tufo, diorito) saem todos os
  materiais básicos: ferro, ouro, cobre, zinco, carvão, redstone, lápis, quartzo, glowstone, sílex, argila, chumbo,
  estanho, níquel, alumínio/bauxita, prata, lítio, ósmio, urânio, certus, enxofre e salitre do TFMG, diamante e
  esmeralda. Os raros têm chance baixa (diamante 0,8%, esmeralda 0,6%, urânio 2%) e só saem do T5.
- JEI: o CobbleGen mostra os geradores com o modificador; páginas de informação nos sedimentos e nos 5 blocos
  modificadores. Shipado também `config/cobblegen-meta.json5` (padrões do mod) para o servidor não acusar erro na
  primeira subida.
- **Quests:** capítulo opcional **Mineração infinita** (10 quests, todas opcionais) depois do Ventilador, com um passo
  por tier preso ao capítulo do material do modificador.
- **Testes** (servidor dedicado):
  - CobbleGen 104/0: itens, receitas de crushing e lavagem (entrada única, saídas e chances), receitas do Create usadas,
    e o gerador de verdade com 200 amostras por tier (só sai o que a escada permite e tudo aparece; terra embaixo = só
    pedregulho; lava fonte + água continua obsidiana).
  - Progressão 136/0, Ammo Refill 123/0 e Lázaro 165/0; KubeJS 26/26 sem erro; ids das quests válidos (265 quests).
  - **TPS:** 16 geradores reais (broca a 256 RPM, um modificador diferente em cada) + 16 linhas de crushing wheels com
    túnel de lavagem, ~1 pedra/s por linha, por 150 s: tick médio 2,5 ms (0,7 ms parado), **TPS 20**. Saíram todos
    os materiais da tabela, inclusive 4 diamantes e 3 esmeraldas.

### Proposta C.3: gates e piso por capítulo
- Peças de veículo do TFMG: parafusos e vela do MTS, motor do Immersive Aircraft (vela, ferro fundido).
- Create: Mechanical Crafter mais caro (tubos de elétrons + mecanismo de precisão → 2); Brass Casing com chapa de latão.
- AE2: componentes de 64k/256k pedem processadores de engenharia.
- IE: Escavadeira só monta com o Projeto: Escavadeira (8º Projeto; quest Sondagem, redesenho, cópia, sorteio, airdrop).
- Piso da curva por capítulo concluído (cap. 2 = dia 20 … cap. 10 = dia 250).

## 26.12.4.1 — beta (22/12/2026)

Hotfix: só correções (branch `hotfix/26.12.4.1`), sem a Ammo Matrix (que vai para a 26.12.5.0).

### Quests/JEI
- Armas da TaCZ nas quests e no JEI com `GunId` (corrige o ícone roxo e preto). (PR #5)

### Cast Iron do TFMG sem Blaze Burner — `kubejs/server_scripts/ferro_fundido.js`
- A única receita do Cast Iron Ingot do TFMG era Compacting do Create **com calor** (Blaze Burner), e o blaze só existe
  nas fortalezas do Nether. Duas receitas novas, sem calor e um pouco mais caras:
  - **Mixing do Create sem calor**: 1 lingote de ferro + 2 carvões (ou carvão vegetal) + 1 areia → 1 Cast Iron Ingot.
    A areia (o silício do ferro fundido) deixa a combinação diferente do aço do Create Big Cannons (Mixing aquecido,
    2 ferros + 1 carvão).
  - **Metallurgic Infuser do Mekanism**: 1 pó de ferro + 20 de carbono → 1 Cast Iron Ingot (lingote de ferro + carbono
    já é o Enriched Iron).
- Bloco e pepitas de Cast Iron do TFMG sem mudança.

### Large Gunpowder Pile no Osmium Compressor — `kubejs/server_scripts/polvora.js`
- Receita alternativa do Large Gunpowder Pile (Create TaCZ Auto) no Osmium Compressor do Mekanism: **6 pólvoras** (a
  mesma quantidade do Compacting original do Create) + **Oxigênio** no lugar do Osmium.
- O Compressing do Mekanism sempre exige um gás de entrada (não aceita receita sem gás nem com 0); o Oxigênio está no
  mínimo que o tipo aceita (1 mB por tick, 200 mB por operação sem upgrades). Sai do Electrolytic Separator com água,
  ou de pederneira (flint) direto no slot de gás do compressor (1 flint = 10 mB, 20 por pilha). Não fica mais barata
  que a original: mesma pólvora, mais o gás e a energia.

### Crash do The Hordes — `kubejs/server_scripts/hordas_guarda.js`
- O The Hordes 1.6.3j derrubava o servidor ("Ticking entity", NPE em `HordeEvent.registerEntity`) quando um mob de
  horda se convertia (zumbi → afogado na água, Immortal → Zap do Rotten Creatures, husk → zumbi) com a horda do dono
  ativa e o dono offline: o mixin em `Mob.convertTo` procura o dono na lista de jogadores e passa `null`. Com o mob
  salvo no mundo, o servidor caía de novo logo depois de cada boot.
- Guarda: mob de horda cujo dono não está online perde a ligação com a horda (vira mob comum) ao entrar no mundo,
  inclusive ao carregar do disco; quando um jogador sai, os mobs carregados da horda dele também. Testado no servidor
  com um zumbi de horda na água, horda ativa e dono offline: sem a guarda, crash na conversão e de novo 45 s depois do
  boot; com a guarda, o mesmo mundo sobe e o zumbi vira afogado sem crash.

### Opções padrão
- **Tutorial de movimento desligado** (o aviso "Use W A S D para se mover" ao entrar no mundo):
  `config/defaultoptions/options.txt` com `tutorialStep:none`, aplicado pelo Default Options só quando o jogador ainda
  não tem `options.txt` (instalação nova); quem já joga não tem as opções sobrescritas. Nenhum outro mod do pack mostra
  tutorial de controles ao entrar (o Immersive Vehicles só entrega o manual na primeira entrada).
- **GUI Scale padrão 3** (`guiScale:3` no mesmo `config/defaultoptions/options.txt`), também só em instalação nova.

## 26.12.4.0 — beta (22/12/2026)

Versão de teste local (não publicada no CurseForge).

### Mods
Adicionados (CurseForge, Forge 1.20.1), 88 → 91 mods:
- **ExtendedAE** 1.20-1.4.22 (`ExtendedAE-1.20-1.4.22-forge.jar`, projeto 892005): versões estendidas de pattern provider, interface, barramentos, molecular assembler etc. Exige AE2 ≥ 15.4.1 (o pack tem 15.4.12), GuideME (já no pack) e Glodium.
- **Glodium** 1.20-1.5 (projeto 957920): biblioteca do ExtendedAE.
- **AEInfinityBooster** 2.1.2 (`aeinfinitybooster-forge-2.1.2-mc1.20.1.jar`, projeto 559313): Infinity Range Booster (alcance infinito no mesmo mundo) e Dimension Card (acesso sem fio entre dimensões). Exige AE2 ≥ 15.4.0.
- Applied Mekanistics continua igual (sem conflito: os três só dependem do AE2).

### 1. Loot de armas pelos mobs (`kubejs/server_scripts/loot_armas.js`, tabela em `docs/LOOT.md`)
- Monstros mortos por jogador podem dropar os materiais das receitas de armas/munição/acessórios, por classe do mob:
  zumbi comum = T1 (5%), mutante médio / elite T1–2 / mob afixado do Apotheosis = T1–T2, mutante grande / elite T3 /
  miniboss do Apotheosis = T2–T3, elite T4–5 / boss do Apotheosis = T3–T4 (boss épico ou acima: T4 em 60%).
- Chances crescem com o dia do mundo até ×1,5 no dia 140. O Núcleo Mutante continua em `drops.js` e também entra no pool T4.
- Feito com `EntityEvents.death` do KubeJS (o mesmo do `drops.js`), sem LootJS: não precisou de dependência nova.
- O Apotheosis marca bosses e minibosses no persistentData do **Forge** (`ForgeData`); no KubeJS `entity.persistentData`
  é outro compound, por isso o script lê o NBT da entidade.

### 2. Tier do mundo do Apotheosis a cada 7 dias (`kubejs/server_scripts/tier_mundo.js`)
- O Apotheosis do pack é o **7.4.8** (1.20.1): **não tem World Tiers** (só no 8.x / 1.21). O Apotheosis Modern Ragnarok
  também não tem. A versão do Apotheosis não foi trocada.
- Equivalente: no 7.x tudo o que sorteia raridade usa a **sorte** do jogador (raridade dos itens afixados, qual boss nasce
  e a raridade dele, minibosses, gemas). O script imita os 5 tiers do Apotheosis 8 com sorte por dia do mundo:

| Tier | Dias | Sorte | Mythic | Epic | Rare |
|---|---|---|---|---|---|
| 1 Refúgio | 0–6 | +0 | 4% | 9% | 15% |
| 2 Fronteira | 7–13 | +2 | 7% | 11% | 15% |
| 3 Ascensão | 14–20 | +4 | 10% | 12,5% | 16% |
| 4 Cume | 21–27 | +6 | 12% | 14% | 16% |
| 5 Pináculo | 28+ | +8 | 14% | 15% | 16% |

- O tier sobe na virada do dia 7, 14, 21 e 28, o mesmo dia da horda. Aviso no chat e título na tela para todos, mensagem
  ao entrar no servidor, e uma linha nova no sidebar: "Tier N Nome (sorte +X)".
- Limite do próprio Apotheosis: os bosses de superfície do Overworld têm raridade fixa entre uncommon e rare (`max_rarity`
  nos JSON dos bosses); a sorte muda a chance entre essas duas. Bosses épicos e míticos só no Nether e no End. Itens
  afixados, gemas e minibosses usam a tabela completa acima.
- A sorte é um modificador transitório (`apoc_tier_sorte`) reaplicado a cada 2 s e ao renascer. Também melhora um pouco o
  loot vanilla que usa "quality" (baús, pesca).

### 3. Matriz de Munição (AE2) (`kubejs/startup_scripts/armas_eventos.js`, `server_scripts/municao_ae2.js`, `receitas_ae2.js`)
- Item novo **Matriz de Munição**: placas de aço, processadores de cálculo e de engenharia do AE2, mecanismo de precisão e uma
  Gun Smith Table.
- Na bancada comum: matriz + materiais da Gun Smith Table → lote de munição. A matriz **não é gasta** (`keepIngredient`).
  Por ser receita de crafting comum, funciona em **padrão de crafting do AE2** (Pattern Encoding Terminal → Molecular
  Assembler / pattern provider do ExtendedAE).
- 32 receitas, uma por calibre do TaCZ e do Daffa's Arsenal, geradas por `scripts/gen_municao_ae2.py` (tabela em
  `docs/MUNICAO_AE2.md`). Os materiais vêm em escala, com blocos e "monte grande de pólvora" para caber na grade. Nunca saem
  mais baratos que a Gun Smith Table (100–125% do custo) e o lote respeita a pilha máxima da munição. Calibres pesados
  continuam com aço; a .50 BMG gasta 1 vara de blaze por lote de 7.

### 4. Receitas dos addons
- Infinity Range Booster: 3 wireless boosters, 2 olhos do fim, 1 Núcleo Mutante e 3 ligas reforçadas do Mekanism (era nether
  star + netherite).
- Dimension Card: 2 Infinity Boosters, 4 ligas atômicas, 2 singularidades quânticas entrelaçadas e 1 nether star (eram 4
  cartões + 4 nether stars).
- ExtendedAE com as receitas do próprio mod (inscriber e processadores do AE2).

### Teste de servidor
Forge 47.4.32, Java 21, mundo novo, 91 mods (81 no servidor; os client-only ficam de fora):
- Subiu até "Done" (16,9 s), sem crash. ExtendedAE 1.4.22, Glodium 1.5 e AEInfinityBooster 2.1.2 carregaram. KubeJS: 2/2
  scripts de startup e 12/12 de servidor (11 do pack + 1 de teste), 0 erros; `/reload` também sem erros. Receitas: 205
  adicionadas, 169 removidas, 0 falhas.
- Matriz de Munição: as 32 receitas batem na grade, saem com o NBT certo (`{AmmoId:"tacz:9mm"}`) e devolvem a matriz.
  **Molecular Assembler de verdade** (célula de energia criativa + assembler + baú, padrão codificado com
  `PatternDetailsHelper` e empurrado com `pushPattern`): o AE2 decodificou o padrão vendo a matriz como item que volta, e o
  baú recebeu 50 balas 9mm + a Matriz de Munição.
- Infinity Booster, Dimension Card e Matriz de Munição com 1 receita cada (as originais dos cartões removidas).
- Loot (handler chamado direto em mobs reais, com classe, tier do Champions e marcas do Apotheosis lidas das entidades):
  1000 zumbis comuns → 6,0% com drop T1; 300 zombie brutes (classe 2) → T1 25% / T2 10%; 200 Mutant Zombies (classe 3) →
  T2 32% / T3 17%; elites T3 (classe 3) e T5 (classe 4); minibosses → classe 3; 100 bosses de superfície → classe 4,
  T3 52% / T4 37%; 100 bosses épicos do Nether → classe 4 "raro", T4 59% (alvo 60%). Simulação de 20 000 rolagens por
  classe bate com a tabela (ex.: classe 4 no dia 140: T3 90% / T4 52%).
- Tier do mundo com `/time set`: dia 0 → tier 1 (sorte 0), dia 7 → 2 (+2), 14 → 3 (+4), 21 → 4 (+6), 28 → 5 (+8), dia 70
  continua 5. Aviso no chat a cada subida, HUD com "Tier N Nome (sorte +X)". A sorte foi conferida num FakePlayer.
- Não testado (precisa de cliente): o kill pelo evento com jogador real (o FakePlayer não consegue dar dano pelo KubeJS;
  o evento é o mesmo `EntityEvents.death` do `drops.js`), o autocraft completo pelo terminal do AE2 com CPU de crafting,
  o título/sidebar na tela e o ícone da matriz.

### Correções
- `armas_eventos.js` (revestimento de poção): `gun.hasTag()` no KubeJS é o teste de *tag de item*, não de NBT, e
  `getTag()` não existe no ItemStack do KubeJS. A checagem passou a usar `gun.nbt`.

## 26.12.3.0 — beta (21/12/2026)

Dificuldade bem mais forte e progressiva com o **dia do mundo** (`floor(dayTime / 24000)`, o mesmo número do HUD e do The Hordes). Tudo é calculado no momento em que o zumbi nasce: um zumbi que nasceu no dia 20 continua com a força do dia 20.

### Curva de dificuldade por dia
Valores para um jogador sozinho. A horda nunca passa de 250 zumbis vivos ao mesmo tempo por jogador (`hordeSpawnMax`): com o total da noite acima disso, uma onda só nasce inteira se o jogador for matando. "Vida/Dano/Armadura" valem para todo zumbi e mutante que nasce naquele dia (natural, horda, spawner do In Control, `/summon`, conversão), não só os da horda.

| Dia da horda | Zumbis por onda | Total na noite (6 ondas) | Vida | Dano | Armadura | Elites (chance, tiers) | Spawn noturno extra |
|---|---|---|---|---|---|---|---|
| 7 | 28 | 168 | +0% | +0% | +0 | 1% (T1) | — |
| 14 | 36 | 216 | +10% | +5% | +0,5 | 4% (T1) | — |
| 21 | 44 | 264 | +20% | +10% | +1 | 4% (T1) | — |
| 28 | 52 | 312 | +20% | +10% | +1 | 4% (T1) | — |
| 35 | 60 | 360 | +30% | +15% | +1,5 | 8% (T1–2) | fase 30 |
| 42 | 68 | 408 | +40% | +20% | +2 | 8% (T1–2) | fase 30 |
| 49 | 76 | 456 | +40% | +20% | +2 | 8% (T1–2) | fase 30 |
| 56 | 84 | 504 | +50% | +25% | +2,5 | 8% (T1–2) | fase 30 |
| 63 | 92 | 552 | +60% | +30% | +3 | 12% (T1–3) | fases 30 + 60 |
| 70 | 100 | 600 | +70% | +35% | +3,5 | 12% (T1–3) | fases 30 + 60 |
| 77 | 108 | 648 | +70% | +35% | +3,5 | 12% (T1–3) | fases 30 + 60 |
| 84 | 116 | 696 | +80% | +40% | +4 | 12% (T1–3) | fases 30 + 60 |
| 91 | 124 | 744 | +90% | +45% | +4,5 | 16% (T1–4) | fases 30 + 60 |
| 98 | 132 | 792 | +90% | +45% | +4,5 | 16% (T1–4) | fases 30 + 60 |
| 105 | 140 | 840 | +100% | +50% | +5 | 16% (T1–4) | fases 30 + 60 |
| 112 | 148 | 888 | +110% | +55% | +5,5 | 16% (T1–4) | fases 30 + 60 |
| 119 | 156 | 936 | +110% | +55% | +5,5 | 16% (T1–4) | fases 30 + 60 |
| 126 | 160 | 960 | +120% | +60% | +6 | 20% (T1–5) | fases 30 + 60 |
| 133 | 160 | 960 | +130% | +65% | +6,5 | 20% (T1–5) | fases 30 + 60 |
| 140 | 160 | 960 | +140% | +70% | +7 | 20% (T1–5) | fases 30 + 60 |
| 147 | 160 | 960 | +140% | +70% | +7 | 20% (T1–5) | fases 30 + 60 |
| 154 | 160 | 960 | +150% | +75% | +7,5 | 20% (T1–5) | fases 30 + 60 |

Entre as hordas a escala dos atributos e das elites anda em degraus de 10 dias:

| Dias | Vida | Dano | Armadura | Elites | Spawn noturno (In Control) |
|---|---|---|---|---|---|
| 0–9 | +0% | +0% | +0 | 1%, só T1 | vanilla |
| 10–29 | +10% a +20% | +5% a +10% | +0,5 a +1 | 4%, só T1 | vanilla |
| 30–59 | +30% a +50% | +15% a +25% | +1,5 a +2,5 | 8%, T1 75 / T2 25 | + regra "dia 30" |
| 60–89 | +60% a +80% | +30% a +40% | +3 a +4 | 12%, T1 55 / T2 30 / T3 15 | + regras "dia 30" e "dia 60" |
| 90–119 | +90% a +110% | +45% a +55% | +4,5 a +5,5 | 16%, T1 45 / T2 30 / T3 17 / T4 8 | idem |
| 120–149 | +120% a +140% | +60% a +70% | +6 a +7 | 20%, T1 40 / T2 28 / T3 18 / T4 10 / T5 4 | idem |
| 150+ | **+150% (teto)** | **+75% (teto)** | **+7,5 (teto)** | 20%, T1–T5 | idem |

Exemplos medidos no servidor de teste: zumbi vanilla 20 de vida / 3 de dano / 2 de armadura → dia 75: 34 / 4,05 / 5,5 → dia 150: 50 / 5,25 / 9,5. Mutant Zombie (Mutant Monsters) 150 → 255 de vida no dia 75. O bônus de dano é `multiply_base`, então também multiplica a arma que o Improved Mobs dá ao zumbi. As elites somam por cima os modificadores do Champions (até +35% vida, +50% dano e +2 armadura no T5, mais os afixos).

### 1. Hordas (The Hordes)
- **Tamanho por dia via script de dados**: `config/hordes/data/hordes/horde_data/scripts/tamanho_por_dia.json` usa `hordes:set_spawn_amount` com degraus por dia: `20 + 8 × (dia ÷ 7)` zumbis por onda, teto de 160 por onda a partir do dia 126. Dia 70 = **100 por onda**.
  - Por que script e não só a config: a fórmula do mod é linear, não composta (`spawnAmount × (1 + (dia ÷ 7) × (multiplicador − 1))`). Com 1,15 a horda do dia 70 teria 50 por onda, não ~100. Além disso o mod calcula com o dia da horda *anterior* (atraso de uma horda); o script usa o dia atual. `hordeSpawnMultiplier = 1.4` ficou na config como reserva, com a mesma curva.
  - A horda tem 6 ondas (`hordeSpawnDuration 6000 ÷ hordeSpawnInterval 1000`).
- `hordeSpawnMax` 160 → **250** (por jogador, zumbis da horda vivos ao mesmo tempo). Testado estável (ver Teste de servidor).
- **Multiplayer**: cada jogador tem a própria horda. `hordeMultiplayerScaling` 0,8 → **0,75**: para cada outro jogador a até 25 blocos com horda ativa, a onda de cada um é multiplicada por 0,75. Grupo de 2 recebe 1,5× a horda de um jogador sozinho, grupo de 3 ou 4 cerca de 1,7×, em vez de 2×, 3× ou 4×. Jogadores separados continuam recebendo hordas completas cada um.
- Notificações do The Hordes, horário (meia-noite do dia múltiplo de 7) e sono bloqueado não mudaram.

### 2. Força dos zumbis por dia (KubeJS)
- `kubejs/server_scripts/dificuldade.js`, evento `EntityEvents.spawned`: para os 28 zumbis e mutantes liberados no In Control, aplica modificadores permanentes `apoc_dif_vida`, `apoc_dif_dano` e `apoc_dif_armadura` uma vez só (marca `apoc_dif` e `apoc_dif_dia` no persistentData) e enche a vida.
- **Improved Mobs**: `Health Increase Multiplier` e `Damage Increase Multiplier` zerados, para não somar duas escalas de vida e dano. O resto da dificuldade do IM continua (velocidade, resistência a knockback e a magia, equipamento e encantamento, quebrar e roubar blocos). A dificuldade do IM também segue o dia do mundo (conta o `dayTime`, e `Punish Time Skip` soma pulos de tempo).

### 3. Elites (Champions-Unofficial)
- O mod só tem chance global (era 10%) e pesos de tier fixos. `defaultconfigs/champions-server.toml`: `spawnChance = 0.0`; o KubeJS também força 0 ao carregar e a cada 10 s (cobre mundos que já têm `serverconfig`).
- Quem cria as elites agora é o `dificuldade.js`, só para zumbis e mutantes, com chance e tier pela tabela acima, chamando a API do mod (`ChampionsApi.getTierByLevel` + `ChampionsRegistries.builder().trySpawn`). Os afixos vêm dos arquétipos do mod (`zombie_line` para zumbis vanilla, `modded_mob` para os outros mods). Zoglin fica sem elite (nenhum arquétipo cobre).
- **Bug encontrado no Champions 20.1.1.6**: `isChampion()` responde true para qualquer mob (o dado vazio tem o tier `minecraft:tier_1`). Por isso o spawn natural de elites do próprio mod nunca acontecia no pack. O script checa `getChampion()`, que só existe com tier válido.

### 4. Spawn noturno mais denso (In Control)
- `config/incontrol/phases.json`: fases `apoc_noite` (18h–5h do jogo, `dayTime` 13000–23000), `apoc_dia30` e `apoc_dia60`.
- `config/incontrol/spawner.json`, duas regras extras no Overworld e no Lost Cities, a 24–64 blocos de um jogador, só em lugar escuro (regras normais de spawn de monstro, então base iluminada continua protegida) e passando pelo `spawn.json`:
  - noite + dia 30+: zombie, husk, zombie villager, crawler, swampy; grupos de 2–4; até 14 por tipo perto do jogador, 50 por tipo no mundo, para de spawnar com 140 hostis no mundo;
  - noite + dia 60+ (soma com a anterior): zombie, husk, zombie player, crawler, split head, spitter, zombie brute; grupos de 3–6; até 20 por tipo perto, 70 por tipo no mundo, para com 190 hostis.
  - Os tetos de hostis seguram o TPS: durante uma horda grande o spawner extra para sozinho.
- **Contador de dias do In Control sincronizado com o dia do mundo**: o In Control conta só as viradas de dia que ele vê (não acompanha `/time set`), e o `mindaycount` do spawner tem um bug (condição com OU que nunca filtra). O `dificuldade.js` acerta o contador a cada 10 s (`DataStorage.setDaycounter`), e as fases usam esse contador. Isso também alinha a regra antiga "mutantes grandes só a partir do dia 20" com o "Dia N" do HUD.

### 5. HUD
- O sidebar ganhou uma terceira linha: "Zumbis: +X% vida +Y% dano", com o bônus do dia (mesma curva). "Dia X" e "Próxima horda: dia Y" continuam iguais.

### Teste de servidor
Forge 47.4.32, Java 21, mundo novo:
- Subiu até "Done" (16,0 s), sem crash. KubeJS 7/7 scripts de servidor, 0 erros (dois erros de Rhino com `const` dentro de `try` foram corrigidos durante o teste). The Hordes carregou `hordes:tamanho_por_dia`; In Control leu `phases.json` e `spawner.json` sem erro; `serverconfig/champions-server.toml` do mundo novo veio com `spawnChance = 0.0`.
- `/time set` para o dia 75: `/incontrol days` = 75, fases `apoc_noite apoc_dia30 apoc_dia60` ativas. `/summon`: zumbi 20 → 34 de vida, dano 3 → 4,05, armadura 2 → 5,5; crawler, swampy, mutant zombie (dos dois mods) com os mesmos percentuais. Elites: 18 de 120 (15%, alvo 12%), só T1–T3.
- Dia 150: zumbi 50 de vida, 5,25 de dano, 9,5 de armadura (tetos). Elites: 31 de 151 (20,5%, alvo 20%), T1–T5; numa segunda leva, 59 de 243.
- **TPS com horda simulada**: 250 zumbis do dia 150 (mistura de zombie, husk, crawler, swampy, spitter, zombie player e zombie brute, cerca de 24% elites) correndo atrás de aldeões e depois amontoados: tick médio de 6,7–8,2 ms, **TPS 20** o tempo todo (o limite de 20 TPS é 50 ms). Por isso `hordeSpawnMax` ficou em 250.
  - Sem jogador conectado não dá para rodar `/hordes start` (a horda é por jogador) nem o spawner do In Control (só roda com jogador online). A simulação usou `/summon` com IA normal. Para ela o mundo precisou tickar sem jogador, então o `pauseEventServer` do The Hordes foi desligado só no servidor de teste.
- Não testado (precisa de cliente): o tamanho real das ondas com `/hordes start`, o spawner noturno, a terceira linha do sidebar na tela (o scoreboard foi conferido pelo console).

## 26.12.2.0 — beta (21/12/2026)

### Mods
Adicionados (CurseForge, Forge 1.20.1):
- **Apotheosis Modern Ragnarok: Zero** 8.0.1 (ponte Apotheosis ↔ TaCZ).
- **[TACZ Addons] Daffa's Arsenal** 4.0.0: gun pack com 58 armas, 7 munições e 13 acessórios, todos com receita na Gun Smith Table.
- **[TACZ] LesRaisins Tactical Equipements** 0.4.4: armas brancas, granadas (frag, flash, fumaça, molotov), escudo e consumíveis médicos, também na Gun Smith Table. Tem integração opcional com o AMR.
- **Mutants and Zombies** 2.1.0 + **Advanced Wall Climber API** 1.0.3 (dependência): crawler, blister, split head, spitter, zombie brute, rotten mutant, mutant zombie e mutant brute.
- **Default Options** 18.0.5 + **Balm** 7.3.44 (dependência): teclas padrão do pack.

Removidos:
- **Born in Chaos** (só tinha mobs fora do tema).
- **GeckoLib**: só o Born in Chaos usava; nenhum outro jar referencia `software/bernie/geckolib`.

### Apotheosis nas balas
O AMR cria as categorias de loot `shotgun`, `full_auto`, `semi_auto` e `bolt_action` para as armas TaCZ (inclusive as do Daffa's Arsenal). Com isso as armas:
- recebem raridade, afixos e sockets;
- podem ser reforjadas na Reforging Table e encantadas;
- aceitam gemas via Sigilo de Socketing.

O que **funciona** nas balas:
- Crítico do Apothic Attributes (chance e dano).
- Roubo de vida e overheal.
- Dano de fogo e de gelo.
- Perfuração de armadura.
- Afixos de arma do AMR:
  - armor pierce, adrenalinic, large capacity, lightweight, eldritch, studious, armor squash, frugality, head explode, magical shot;
  - os por categoria: bleeding, grievous, sundering, crit, fire, cold, life steal.
- Bônus de arma injetados nas gemas existentes (ballast, brawlers, breach, combatant, guardian, lightning, lunar, samurai, slipstream, solar, tyrannical, warlord, earth, royalty, blood lord) e as gemas próprias do AMR.
- **Novo nesta versão:** o atributo `attributeslib:projectile_damage` (Dano de projétil) multiplica o dano base de cada tiro. O AMR não fazia isso; a ponte é `kubejs/startup_scripts/armas_eventos.js`, no evento `EntityHurtByGunEvent$Pre`.

O que **não funciona**:
- Velocidade de flecha e tempo de puxar do arco: não existem em arma de fogo.
- Os afixos `clip_expansion` e `magnum` do AMR 8.0.1. Os JSON usam tipos que o próprio AMR não registra (`ammo_capacity`, `damage_bonus`); o log mostra "Failed parsing affixes" para esses dois e os outros 108 afixos carregam. É bug do mod, não do pack.

`config/apotheosis_modern_ragnarok-common.toml` desliga a injeção de armas prontas em baús e na arqueologia, porque furaria os tiers. Armas com afixo vêm de fabricar e reforjar.

### Poções nas balas (revestimento)
Não existe addon para isso. Munição TaCZ não guarda NBT (o carregador só conta balas), então o efeito vai na arma:
- **Arma TaCZ + poção** (comum, splash ou persistente) na bancada devolve a mesma arma, com todos os acessórios, "revestida" com 12 tiros. A lore mostra o efeito e os tiros restantes.
- Cada acerto aplica o efeito da poção no alvo:
  - efeitos com duração: duração da poção ÷ 8, entre 2 s e 10 s, mesmo nível;
  - efeitos instantâneos: meia potência.
- Escopeta gasta uma carga por bala que acerta. Cada poção custa uma garrafa.
- Zumbis são mortos-vivos: **Cura instantânea fere** e Dano instantâneo cura.
- A receita é `apocalypse:revestimento/*` e o efeito fica em `startup_scripts/armas_eventos.js` (`EntityHurtByGunEvent$Post`).

### Tiers das armas
`scripts/gen_tiers.py` lê as receitas originais dentro dos jars e gera `kubejs/server_scripts/tiers_armas.js`. São 128 armas e 29 acessórios, cada um com uma receita `apocalypse:tier/...`, e a receita original é removida. A tabela completa está em `docs/TIERS.md`.

| Tier | Armas | Materiais (porte P1; P2/P3 multiplicam a parte de metal) |
|---|---|---|
| T1 (20) | pistolas, revólveres simples, escopetas de bomba e de cano duplo, lever-action | 8 lingotes de ferro, 2 chapas de latão, 2 ligas de andesito |
| T2 (54) | submetralhadoras, fuzis de assalto (5.56, 5.45, 7.62x39, .300 BLK…) | 6 lingotes de aço, 2 chapas de latão, mecanismo de precisão, mecanismo de aço (TFMG) |
| T3 (39) | fuzis de batalha e DMRs (.308, .30-06), snipers de ferrolho, escopetas automáticas, magnums, lança-granadas, metralhadoras leves | placas e lingotes de aço, componentes de aço e eletrônico do IE, cano de arma do IE, mecanismo de aço |
| T4 (15) | snipers .338/.50, metralhadoras .308/.338, minigun, RPG, pistolas .500 do Daffa | placas de aço, componentes de aço e canos do IE, liga reforçada e circuito avançado do Mekanism, **Núcleo Mutante** |

Acessórios fortes:
- Miras de 4× a 6×: placa de aço + componente eletrônico do IE.
- Supressores: aço + componente de aço do IE.
- Miras de 8× ou mais e a térmica: liga infundida, circuito avançado, componente eletrônico avançado e **Núcleo Mutante**.

As ópticas originais (vidro, ametista, glowstone, redstone) continuam na receita. Variantes feitas a partir de outra arma (upgrade) pagam metade do tier.

**Núcleo Mutante** (`kubejs:nucleo_mutante`, item novo):
- Cai sempre de Mutant Zombie (dos dois mods), Mutant Brute (2), Immortal e Dead Beard (2).
- Chance de 60% no Rotten Mutant e de 25% no Zombie Brute.
- Chance de 3% em qualquer zumbi morto por jogador numa noite de horda.

Munição pesada que agora exige aço: .308, .338 e .50 BMG (já exigiam), mais .500 Magnum e .500 do Daffa's Arsenal.

FTB Quests: cada capítulo ganhou a quest do seu tier.
- Create: arma T1.
- TFMG: mecanismo de aço (T2).
- IE: cano de arma (T3).
- Mekanism: liga reforçada e Núcleo Mutante (T4).

### Mobs: só zumbis e mutantes
`config/incontrol/spawn.json` vale no Overworld e no `lostcities:lostcity`; Nether e End ficam vanilla. As regras são avaliadas em ordem:
1. Mutantes grandes, Immortal e Dead Beard: proibidos até o dia 20 (`maxdaycount: 20`).
2. Zumbis liberados (spawn normal):
   - vanilla: zombie, zombie villager, husk, drowned, zombie horse, zombified piglin, zoglin;
   - The Hordes: zombie/drowned/husk player;
   - Rotten Creatures: burned, frostbitten, swampy, undead miner, mummy, zombie lackey, zap, immortal, dead beard;
   - todos os Mutants and Zombies;
   - mutant zombie e mutant zombie villager do Mutant Monsters.
3. Qualquer outro hostil é negado: esqueleto, aranha, creeper, bruxa, enderman, slime, guardião, pillager, phantom, os minions do Rotten Creatures (scarab, skeleton lackey, hunter wolf, glacial hunter) etc. Spawners de dungeon também ficam inertes.

Outros ajustes:
- Gamerules `doInsomnia false` (sem phantoms) e `doPatrolSpawning false`, aplicadas pelo KubeJS ao carregar o mundo.
- `config/mutantmonsters-common.toml`: peso 0 para mutant creeper, enderman e skeleton (em todas as dimensões); mutant zombie mantido.
- `defaultconfigs/mutantszombies-server.toml`: mutant zombie 14→4, rotten mutant 12→4, mutant brute 5→2 (spawn natural).
- Improved Mobs: entradas do Born in Chaos removidas. Champions continua igual (afixos em qualquer hostil).
- Drops que vinham de mobs removidos:
  - fio, slime, pólvora e osso já tinham receitas no Create, IE e Mekanism;
  - olho de aranha ganhou mistura no Create (carne podre + cogumelo vermelho + açúcar);
  - pérola do End continua vindo dos endermen do Nether e do End.

Tabelas do The Hordes: `default`, `mixed_mobs`, `skeletons` e `illagers` têm a mesma tabela só de zumbis; `drowned` tem drowned e drowned player. A escala por dia (7–14, 21–35, 42–63, 70+) continua no `hordes-common.toml`.

| Dias | Entram na horda |
|---|---|
| 0+ | zombie, husk, zombie villager, swampy, burned, frostbitten, mummy, zombie lackey |
| 21+ | zombie player, undead miner, zap, crawler, blister, split head, spitter, zombie brute |
| 42+ | rotten mutant, mutant zombie (dos dois mods), mais zombie brute; o zombie vanilla perde peso |
| 70+ | mutant brute, immortal, dead beard |

### HUD
- **Minimapa do Xaero no canto superior direito**: `config/xaerohud.txt` usa o mesmo posicionamento do preset "top right" do Xaero.
- **Contador de dias logo abaixo do minimapa, à direita**: o Day Count só aceita coordenadas absolutas e não tem âncora à direita. Por isso o overlay dele foi desligado (`dayCountEnabled = false`) e o "Dia N" é desenhado pelo Painter do KubeJS (`hud_dias.js`), alinhado à direita, em `y = 0,30 × altura da tela`.
- Premissa: minimapa com tamanho e escala automáticos (padrão do Xaero). Pelo código do Xaero, a altura do minimapa é cerca de 0,24 × a altura da tela em qualquer escala de GUI (2, 3 ou auto), e as linhas de coordenadas somam cerca de 0,04. Quem aumentar o minimapa nas opções do Xaero pode ver o contador encostar nele.
- O sidebar com "Dia X / Próxima horda" continua igual.

### Teclas
As teclas vão pelo **Default Options** (`config/defaultoptions/keybindings.txt`) e não por um `options.txt` nas overrides:
- O Default Options muda a tecla *padrão*: "Redefinir" volta para a tecla do pack.
- Só reconfigura quem ainda está na tecla original. Um `options.txt` nas overrides apagaria as teclas e opções do jogador a cada atualização.

Conflitos encontrados lendo as teclas padrão nos jars de todos os mods, e as correções:

| Tecla | Conflito | Correção |
|---|---|---|
| R | recarregar (TaCZ) × recarregar shaders (Oculus) × desmontar (Immersive Aircraft) | Oculus → **F6**; desmontar aeronave → X |
| O | interagir (TaCZ) × seleção de shaders (Oculus) | Oculus → **F7** |
| B | mochila (Sophisticated Backpacks) × novo waypoint (Xaero) × modo das botas (Mekanism) × boost (Immersive Aircraft) × botão (TFMG) | waypoint → J; botas → Ctrl+B; boost → Caps Lock; TFMG → seta → |
| G | modo de tiro (TaCZ) × Curios × modo do peito (Mekanism) | Curios → Alt+G; peito → Ctrl+G |
| H | inspecionar (TaCZ) × saúde do corpo (LSO) × HUD (Mekanism) | LSO → Alt+H; HUD → Ctrl+H |
| V | corpo a corpo (TaCZ) × modo do capacete (Mekanism) × marcha + (TFMG) | capacete → Ctrl+V; marcha + → seta ↑ |
| C | rastejar (TaCZ) × salvar barra (vanilla) × interação da mochila × modo da carreta (CBC) × marcha − (TFMG) | barras salvas vanilla (só criativo) sem tecla; mochila → Alt+C; CBC → Alt+V; marcha − → seta ↓ |
| Z | acessórios/refit (TaCZ) × ampliar minimapa (Xaero) | Xaero → Ctrl+Z |
| U | waypoints (Xaero) × histórico de mortes (Corpse) | Corpse → Alt+U |
| I | depurar mob (In Control) × ligar motor (TFMG) | In Control sem tecla |
| J | pernas (Mekanism) | pernas → Ctrl+J (J fica para o waypoint do Xaero) |

Ficam como estão:
- O zoom e o corpo a corpo do TaCZ, ambos no V, são do próprio TaCZ (zoom só mirando).
- As teclas da câmera do SecurityCraft só valem dentro da câmera.
- O S do ímã do IE e o W/S/Space do Immersive Aircraft acompanham o movimento, por design desses mods.
- Ultimine (`` ` ``), Xaero (Y, M, U), JEI e Jade (teclado numérico) não conflitavam.

### Teste de servidor
Forge 47.4.32, Java 21, mundo novo:
- Subiu até "Done" (17,2 s), sem crash.
- KubeJS: 2/2 scripts de startup e 7/7 de servidor, 0 erros.
- In Control leu o `spawn.json` sem erro.
- `/summon` funcionou com todos os IDs usados nas regras e tabelas: Mutants and Zombies (8), Rotten Creatures (9), `mutantmonsters:mutant_zombie` e `hordes:zombie_player`, `drowned_player`, `husk_player`.
  - Os outros zumbis do The Hordes (pillager, vindicator etc.) não existem como entidade e ficaram fora das tabelas.
- Receitas: 157 `apocalypse:tier/*` carregadas e as originais removidas; os revestimentos, as 5 munições de aço e o olho de aranha também carregaram.
- Gamerules confirmadas. TPS 20 e 3,0 GB de 6 GB.
- Erros no log que já existiam antes desta versão: tag `forge:buckets/sulfuric_acid` do TFMG e receita `large_gunpowder_recipe_2` do Create: TaCZ Automation (JSON malformado no mod).
- Não testado (precisa de cliente/jogador): o efeito das poções e do Dano de projétil nos tiros, a posição visual do HUD e as teclas na tela de controles.

## 26.12.1.0 — beta (21/12/2026)

Adicionados (CurseForge, Forge 1.20.1):
- **FTB Ultimine** 2001.1.8, usando o FTB Library e o Architectury que já estavam no pack. Tecla padrão mantida (`` ` ``). `defaultconfigs/ftbultimine/ftbultimine-server.snbt`: `max_blocks = 64` e `exhaustion_per_block = 20` (custo de fome ligado).
- **Controlling** 12.0.2 + **Searchables** 1.0.3 (dependência obrigatória), ambos só no cliente. A tela de atalhos ganha busca, filtro de conflitos e atalhos sem tecla.
- **Tree Harvester** 11.2 + **Collective** 9.7 (Serilum), para cortar a árvore inteira. Config em `config/serilum/treeharvester.json`:
  - quebrar um tronco com machado derruba a árvore inteira (`treeHarvestWithoutCrouching = true`); agachado quebra só um tronco;
  - `automaticallyFindBottomBlock = true`: a árvore cai mesmo cortando pelo meio;
  - folhas somem logo depois (`enableFastLeafDecay`, `amountOfLeavesBrokenPerTick = 16`, o máximo do mod) e soltam os drops normais de decaimento (mudas, gravetos, maçãs);
  - a muda é replantada no lugar do tronco de baixo (`replaceSaplingOnTreeHarvest = true`);
  - continuam os padrões: exige machado, gasta durabilidade e fome por tronco, não quebra o machado e ignora árvores feitas por jogador.
  - `config/serilum/collective.json`: verificador de atualização desligado.
- FTB Ultimine × Tree Harvester: `kubejs/server_scripts/tags.js` coloca `#minecraft:logs` em `ftbultimine:excluded_blocks`. Troncos nunca são ultiminados e o corte de árvore fica só com o Tree Harvester, com ou sem a tecla do Ultimine. Para o resto (minério, pedra, terra) o Ultimine funciona normalmente.

Por que Tree Harvester e não FallingTree: o FallingTree 4.3.6 (1.20.1) derruba a árvore e quebra folhas, mas não tem opção de replantar a muda (exigiria outro mod). O Tree Harvester faz as três coisas sozinho; só depende do Collective, que é uma lib.

Teste de servidor: subiu até "Done" (15,2 s; carga total 38,8 s), sem crash, KubeJS sem erros, configs do Tree Harvester e do Ultimine carregadas sem reset. `execute if block` confirmou `oak_log` em `#ftbultimine:excluded_blocks` e pedra fora. TPS 20 e 1,4 GB de 6 GB com o servidor ocioso. O corte da árvore em si não foi testado em jogo (precisa de jogador).

## 26.12.0.0 — beta (21/12/2026)

Primeira release. Ver `docs/RELATORIO-26.12.0.0.md`.
