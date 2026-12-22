# Projeto Lázaro (capítulos 9 e 10, 26.12.5.0)

Objetivo final comum da campanha (proposta D1 + D2 com o rádio da D3): pesquisar a cura nos mutantes, achar o
Laboratório Zero pelo rádio, matar o Paciente Zero e sintetizar a Cura Definitiva.

Arquivos:
- `kubejs/startup_scripts/lazaro_itens.js`: itens (texturas de `scripts/gen_projetos_art.py`).
- `kubejs/startup_scripts/lazaro_eventos.js`: `LivingDamageEvent` (vida virtual do chefe, infecção da fase 3) e o
  gate da escavadeira do IE.
- `kubejs/server_scripts/lazaro.js`: amostras, vacina, coordenadas, arena, chefe, Último Amanhecer, NG+.
- `kubejs/server_scripts/lazaro_receitas.js`: receitas (bancada + Mekanism).
- `kubejs/server_scripts/hordas_guarda.js`: guarda contra um crash do The Hordes (ver abaixo).
- `kubejs/data/apocalypse/structures/laboratorio_zero.nbt`: arena (gerada por `scripts/gen_laboratorio_zero.py`).
- Quests: `scripts/gen_quests.py` (capítulos `projeto_lazaro` e `paciente_zero`, tabela de saque `lazaro`).

## Capítulo 9: Projeto Lázaro (18 quests, 3 opcionais)

Libera com `lazaro_liberado` (capítulos 7 e 8 concluídos).

1. **Kit de Coleta** (HDPE ×5, tesoura, 2 frascos, circuito básico; 48 usos). Com o kit no inventário, mutantes
   mortos pelo jogador podem deixar uma amostra (gasta 1 uso):

   | Amostra | Mobs | Chance |
   |---|---|---|
   | Rastejante | `mutantszombies:crawler` | 25% |
   | Cuspidor | `mutantszombies:spitter` | 25% |
   | Bolhoso | `mutantszombies:blister_zombie` | 25% |
   | Cabeça Partida | `mutantszombies:split_head_zombie` | 25% |
   | Brutamontes | `zombie_brute` 35%, `mutant_brute` 60% | |
   | Mutante Gigante | `mutant_zombie` (os dois mods) 100%, `rotten_mutant` 60% | |

2. **Painel de Amostras**: Misturador do Create (bacia, sem calor), **2 de cada** uma das 6 amostras + HDPE + 2
   frascos (15 itens não cabem na bancada; automatizável).
3. **Soro Bruto**: Câmara de Injeção Química, painel + 2 mB/t de cloreto de hidrogênio → 4. (HCl: Infusor Químico com
   hidrogênio + cloro, do Separador Eletrolítico com água e com salmoura da Planta de Evaporação Térmica.)
4. **Antígeno Lázaro**: Câmara de Reação Pressurizada, soro + 250 mB de água + 200 mB de oxigênio → antígeno (+100 mB
   de hidrogênio), 200 ticks.
5. **Vacina Protótipo**: Combinador, antígeno + 2 frascos → 2. Clique direito: tira `hordes:infected` e dá
   `hordes:immunity` por 20 min (cooldown de 2 s).
6. **Triangulação**: precisa de `torre_3` (3 painéis de rádio do capítulo 1). A quest dá o stage `lab_sinal`; o
   script entrega a **bússola do sinal** (lodestone apontando para o laboratório, coordenadas na descrição) e o stage
   `lab_coordenadas` (= `cap9_ok` pela quest).

Coordenadas do Laboratório Zero: por mundo (seed), a **3.500–4.000 blocos** do spawn, fora de oceano e rio; ficam em
`apoc_lab_x/z` do servidor (as mesmas para todos os jogadores).

## Capítulo 10: Paciente Zero (11 quests, 1 opcional)

### Arena

Quando alguém com `lab_coordenadas` chega a 48 blocos, o KubeJS coloca o template (`place template`, 33×16×33)
sobre o terreno (piso 1 bloco abaixo da superfície) e preenche o vão embaixo com pedregulho de ardósia. Laboratório
em ruína: piso de concreto com faixa de perigo, paredes quebradas com grades, 4 entradas, 4 pilares, bancadas e o
tanque de contenção quebrado no centro. Colocado uma vez por mundo (`apoc_lab_colocado`).

### O chefe

`mutantmonsters:mutant_zombie` com marca `apoc_pz`. Fora da escala por dia e do sorteio de elites (`apoc_dif`),
sem revivência (`Lives: 0`), persistente, barra de boss (vermelha, 10 marcas, escurece a tela) para quem está a 80
blocos. Nasce quando alguém que ainda não venceu entra a 16 blocos do centro.

| | |
|---|---|
| Vida | **12.000 virtual** (a entidade tem 1.000; a virtual é mapeada nela, por isso o teto de 1.024 não importa) |
| Teto por golpe | **60** (depois da armadura) |
| Teto por segundo | **150** somados em 20 ticks, de todos os jogadores |
| Dano | 22 por golpe (fases 1–2); fase 3 com Força II e Velocidade II |
| Coleira | volta ao centro se sair a mais de 40 blocos |
| Fase 1 (100–66%) | 2 rastejantes + 1 cuspidor a cada 15 s (até 10 lacaios) |
| Fase 2 (66–33%) | **imune** até as 4 Pústulas (bolhosos brilhantes) morrerem; onda de 10 (zumbi, brutamontes, rastejante, zombie player) |
| Fase 3 (33–0%) | fúria; cada golpe dá `hordes:infected` nível 3 por 2 min; 6 mutant brutes + cuspidores |
| Revanche | 1 dia do jogo depois da última morte, agachado a 3 blocos do centro (para quem perdeu a Amostra-Mãe ou quer de novo) |

Na morte, a Amostra-Mãe vai para todos a até 96 blocos e para quem matou; stage `paciente_zero`. Durante a animação de
morte (~5 s) não nasce outro chefe.

**Calibragem (servidor de teste, `zz_teste_lazaro.js`).** As balas do TaCZ disparadas pelo jogador de teste saem
(`shoot` devolve SUCCESS), mas nenhuma entidade de bala aparece: o jogador de teste não está no mundo. Então cada arma
dispara pelos números do gunpack (dano a ≤10 m, chumbos, rpm, pente, recarga vazia) e cada bala é um golpe de jogador
de verdade no chefe, passando pelo `LivingDamageEvent` e pelos tetos. 30 s de tiro, com recargas:

| Arma (T4) | Bruto/s | Depois dos tetos/s | Tiro contínuo para 12.000 |
|---|---|---|---|
| `tacz:m95` | 58 | 40 | 300 s |
| `tacz:hm50b` | 93 | 66 | 182 s |
| `tacz:ai_awp` | 50 | 50 | 240 s |
| `tacz:fn_evolys` | 83 | 81 | 149 s |
| `tacz:pkm` | 67 | 67 | 180 s |
| `daffas_arsenal:mg338` | 101 | 87 | 138 s |
| `daffas_arsenal:migraine3` | 107 | 74 | 163 s |
| `daffas_arsenal:southeastmomssecretweapon2` | 572 | 70 | 171 s |

Armadura do chefe: 0 (o `apoc_dif` tira ele da curva por dia). Os snipers pesados batem no teto por golpe
(75 e 70 → 60); as metralhadoras de 20–15 de dano e a escopeta (16 chumbos) batem no teto por segundo enquanto
atiram, e a média cai pelas recargas. Tiro na cabeça (×1,6–2,5) e afixos do Apotheosis sobem o bruto, mas os tetos
seguram. Leitura: **sozinho, 2,5–5 min de tiro** só na vida, mais a fase 2 (4 pústulas + onda de 10) e a fase 3
(lacaios e infecção); em grupo, no mínimo 80 s de tiro (teto de 150/s). Números mantidos: 12.000 / 60 / 150.

### Cura Definitiva

- Cultura Viral: Amostra-Mãe (fica) + 7 carnes podres + Núcleo Mutante → 4. Câmara de Injeção Química: cultura +
  HCl → 2 Soros Brutos (a fonte de soro depois do chefe; o painel de amostras continua valendo).
- Cura Definitiva: Amostra-Mãe (fica) + 4 antígenos + 2 HDPE + 2 circuitos elite → 4 doses. Uma dose: tira a infecção e
  dá 2 dias do jogo de imunidade. A Amostra-Mãe volta também no autocraft do AE2 (padrão de crafting).
- Quest "Síntese em escala": **128 doses** (32 crafts = 128 antígenos, 64 circuitos elite, 64 HDPE) → Sinalizador do
  Amanhecer.
  Reposição do sinalizador: 6 doses + 2 tochas de redstone + para-raios.

### O Último Amanhecer

Clique direito com o Sinalizador no Overworld: a base fica onde o jogador está. Nas 3 noites seguintes
(13.000–23.000):
- horda do The Hordes para quem acendeu (10.000 ticks), 10 ondas de 30 (`spawnWave`) + 2 mutantes grandes por onda;
- o dono do evento tem que ficar online, no Overworld e a até 128 blocos da base a noite toda; se morrer, sair ou
  se afastar, a noite não conta e a contagem volta a zero (recomeça na noite seguinte);
- não dá para dormir enquanto o evento está ativo.

Ao amanhecer da terceira noite seguida: stages `amanhecer_ok` e `imune_permanente`, troféu, Protocolo Tier 6, time
`apoc_lazaro` com prefixo "[Lázaro] " e título. `imune_permanente` mantém `hordes:immunity` sem fim (reposto a cada 2 s).

### NG+ (tier 6)

Protocolo Tier 6: agachar + clique direito liga `apoc_ng_plus` no mundo (não desliga). Tier do Apotheosis 6
"Abismo" (sorte +10); zumbis com +40% de vida, +20% de dano e +3 de armadura além da curva; elites 40% (tiers
10/20/25/25/20%). Ver `docs/PROGRESSAO.md`.

## Guarda das hordas (`hordas_guarda.js`)

Bug do The Hordes 1.6.3j achado no teste: quando um mob de horda se converte (zumbi → afogado, Immortal → Zap,
husk → zumbi) e o dono da horda está offline com a horda ativa, `HordeEvent.registerEntity` recebe `null` e o
servidor cai ("Ticking entity"). No servidor de teste caiu no próprio boot, com um Immortal da horda salvo no mundo.
A guarda solta da horda (vira zumbi comum) todo mob de horda cujo dono não está online, ao entrar no mundo (inclui
carregar do disco), e os mobs carregados de quem sai do servidor.

## Testes (servidor de teste)

`/kubejs custom_command teste_lazaro` (`test/server/kubejs/server_scripts/zz_teste_lazaro.js`, fora do pack):
receitas (bancada e tipos do Mekanism), originais removidas, gates da C.3, escavadeira, amostras e chance, kit,
vacina, coordenadas e bússola, piso e NG+, guarda das hordas, arena no terreno de verdade (chunks forçados), chefe
(atributos, barra, DPS por arma, tetos, fases, pústulas, infecção, coleira, morte, Amostra-Mãe, revanche) e o Último
Amanhecer (API do The Hordes, 3 noites com uma falha no meio, vitória, imunidade permanente).

Só dá para ver no cliente: livro e textos, barra de boss, títulos, aparência da arena, texturas, bússola, a luta de
verdade com armas (mira, recuo, animações do mutante) e o Último Amanhecer com hordas reais em volta de um jogador.
