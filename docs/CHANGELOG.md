# Changelog — Apocalypse Survival

## 26.12.1.0 (21/12/2026)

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

## 26.12.0.0 (21/12/2026)

Primeira release. Ver `docs/RELATORIO-26.12.0.0.md`.
