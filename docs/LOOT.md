# Loot de armas dos mobs (26.12.4.0)

Script: `kubejs/server_scripts/loot_armas.js`. Vale para qualquer monstro morto por jogador (arma TaCZ,
corpo a corpo, flecha). Os itens são os materiais das receitas de armas, munição e acessórios
(`docs/TIERS.md`), então caem direto nas receitas que já existem. O Núcleo Mutante continua caindo dos
mutantes como antes (`drops.js`); aqui ele também aparece no pool T4.

## Classe do mob

A classe é a maior entre as três fontes:

| Fonte | Classe 1 | Classe 2 | Classe 3 | Classe 4 |
|---|---|---|---|---|
| Tipo do mob | zumbis vanilla, Rotten Creatures comuns, crawler/blister/split head/spitter, zombie players do The Hordes, qualquer outro hostil | zombie brute, rotten mutant, mutant zombie (Mutants and Zombies) | mutant brute, Mutant Zombie (Mutant Monsters), immortal, dead beard | — |
| Elite do Champions | — | tier 1–2 | tier 3 | tier 4–5 |
| Apotheosis | — | mob que nasceu com item afixado | miniboss | boss / invasor de superfície (qualquer raridade) |

## Chance por morte

Cada linha rola separado. As chances crescem com o dia do mundo: ×1,0 no dia 0 até ×1,5 no dia 140
(linear, teto de 95%).

| Classe | Rolagens (dia 0) | Dia 70 | Dia 140+ |
|---|---|---|---|
| 1 | T1 5% | T1 6,3% | T1 7,5% |
| 2 | T1 25% + T2 12% | T1 31% + T2 15% | T1 37,5% + T2 18% |
| 3 | T2 35% + T3 20% | T2 44% + T3 25% | T2 52,5% + T3 30% |
| 4 | T3 60% + T4 35% | T3 75% + T4 44% | T3 90% + T4 52,5% |
| 4, boss do Apotheosis épico/mítico/ancestral (só Nether e End; os do Overworld vão até rare) | T3 60% + **T4 60%** | T3 75% + T4 75% | T3 90% + T4 90% |

## Pools (um item sorteado por rolagem, peso entre parênteses)

| Pool | Itens |
|---|---|
| T1 Sobrevivência | 2–4 lingotes de ferro (3), 1–2 chapas de latão (3), 1–3 ligas de andesito (3), 2–5 lingotes de cobre (2), 2–4 pólvoras (2) |
| T2 Oficina | 1–3 lingotes de aço TFMG (4), 1 mecanismo de aço (3), 1 mecanismo de precisão (2), 2–3 chapas de latão (1) |
| T3 Indústria | 1–3 chapas pesadas de aço (3), 1–2 componentes de aço IE (3), 1 componente eletrônico (2), 1 cano de arma IE (2), 1–2 mecanismos de aço (1) |
| T4 Arsenal pesado | 1–2 ligas reforçadas (3), 1–2 ligas infundidas (2), 1 circuito avançado (2), 1 componente eletrônico avançado (2), 1 Núcleo Mutante (2) |

## Balanceamento

Um zumbi comum dá, em média, 1 material T1 a cada 20 mortes no início (1 a cada 13 no dia 140): uma horda
de ~170 zumbis no dia 7 rende uns 8 drops T1, o que ajuda a primeira arma mas não substitui a mineração.
Uma arma T3 pede 8 chapas, 8 lingotes de aço e 4–6 peças do IE; os drops T3 vêm de mutantes grandes,
elites T3+ e bosses, que são raros. As peças T4 dependem de elites T4–T5 (a partir do dia 90) e de bosses
do Apotheosis.
