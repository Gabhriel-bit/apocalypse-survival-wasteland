# Teste automatizado no servidor (item 231, fase A)

Servidor dedicado sem janela + driver Python só com a biblioteca padrão (`scripts/teste_servidor.py`) + autoteste em
KubeJS (`test-kit/kubejs/server_scripts/zz_selftest.js`). Nada disso vai para o pack: `test-kit/` fica fora de
`pack/` e o servidor fica em `test/server` (ignorado no git).

## Uso

```
# 1ª vez nesta worktree: copia o Forge 47.4.32 instalado de outro servidor de teste (sem mundo e sem mods)
python -I scripts/teste_servidor.py --preparar "C:/Users/<você>/Documents/modpacks/apocalypse-survival/test/server"

# rodada completa num mundo novo (jars em tools/jarcache e tools/packjars; scripts/fetch.py baixa)
python scripts/gen_loot_estruturas.py
python -I scripts/teste_servidor.py --mundo-novo

# outros jars, sem pregen, ou outra bateria
python -I scripts/teste_servidor.py --jars "D:/jars;D:/jars2" --pregen 0 --bateria test-kit/bateria.txt
```

- **Antes de ligar**, o driver confere se o jogo do dono (java/javaw de uma instância do CurseForge) está aberto e,
  se estiver, não liga (código 2). `--forcar` ignora, mas não é recomendado.
- **Portas**: 25631 (jogo, só 127.0.0.1) e 25632 (RCON, senha aleatória por rodada). Mude com `--porta` e
  `--porta-rcon` se outro worker estiver usando.
- **The Hordes**: o `sync_server.py` desliga o `pauseEventServer` só no servidor de teste. Sem jogador, ele para o
  mundo e nada agendado roda (nem o autoteste automático).
- **Processo**: prioridade baixa (BELOW_NORMAL), `-XX:ActiveProcessorCount=4`, `-Xmx6G` (`--xmx`).
- **Saída**: `test/reports/<versão>-<data>.md` e `.json`, e código 0 só se a bateria, o autoteste e os logs passarem.

## O que é conferido

1. **Boot**: tempo até o `Done (` e o RCON no ar.
2. **Autoteste** (`/kubejs custom_command apoc_selftest`; também roda sozinho 10 s depois de carregar):
   - mods carregados e todos os itens usados pelo loot novo existem;
   - todas as tabelas novas e sobrescritas carregam (nenhuma vira `LootTable.EMPTY`);
   - rolagens com um jogador falso: nenhum tipo dá totem, maçã encantada ou diamante; sem capítulo não sai arma T2+;
     `armas_t2`/`municao_t2` só com `cap3_ok`; `armas_t3` não sai antes do dia 180 mesmo com `cap5_ok`; armas com
     `GunId` e modo de tiro; munição com `AmmoId`; consumíveis do lrtactical com `ConsumableId`;
   - **Apotheosis**: arma do TaCZ tem categoria de loot, os afixos do Apotheosis Modern Ragnarok estão registrados,
     há gemas, e uma arma afixada recebe afixos do AMR e continua com o `GunId`;
   - **revestimento de poção** (balas com poção): arma + poção na bancada casa a receita e a saída tem `ApocPotion`;
   - **zonas**: `difZona` nas bordas, a caixa `apoc_z0` do In Control bate com a Z0 do `dificuldade.js`, e um zumbi
     de verdade em Z0 e em Z3 nasce com a zona e a vida certas;
   - **In Control**: um esqueleto invocado não entra no Overworld;
   - **Immersive Aircraft**: a config carregada e o arquivo em disco continuam com os combustíveis do TFMG.
3. **Bateria** (`test-kit/bateria.txt`): `loot insert` em baús com as tabelas novas e as dos outros mods; `/place
   structure` da mansão e da ruína do Structory, do assentamento e do armazém do Big Lost City; depois
   `apoc_selftest_estruturas` procura spawners que não sejam de zumbi e mobs proibidos em volta; `forge tps`, spark e
   pregen curto com o Chunky (raio 400 por padrão), e a procura de spawners de novo em volta de 0,0 (cidade do LC).
   Antes disso, `apoc_selftest_drone` (~12 s) confere o W.I.T.H.E.R. War Drone: receitas, invocação nova e vanilla,
   escala, blindagem, drops, Nether Star, Wither Skeleton no Nether e os outros hostis barrados no Overworld.
   E `apoc_selftest_fornos` (~22 s) põe um jogador falso para clicar nos fornos do Iron Furnaces: os 6 augments e as 13
   trocas pelo Upgrade, sem perder itens, augments, energia, nome nem direção.
   E `apoc_selftest_carne` (~58 s) monta as máquinas das 13 receitas da carne podre (os multiblocos do IE se formam com o
   martelo), põe a carne pela entrada e conta a saída: chances em 512 carnes, fluidos em mB, Spider Eye, Cultura Viral e o
   Mixer só com carne, que não pode fazer nada.
   E `apoc_selftest_infeccao` (~1 s) mata um jogador infectado e um sem infecção: os itens têm de ficar no corpo do Corpse,
   sem zumbi. Depois liga a opção antiga na memória para provar que o teste enxerga o zumbi.
   E `apoc_selftest_agua` (~32 s) põe 4 garrafas de água na fogueira comum e na de almas, com um jogador de teste clicando:
   saem 4 purificadas depois de 30 s, e outra poção não entra.
   E `apoc_selftest_fornos_niveis` (~13 s) funde os minérios do vanilla, Create, IE, Mekanism e TFMG nos 9 níveis de forno,
   compara os lingotes e mede os ticks por item, com e sem o augment Speed.
4. **Logs**: `[ERROR]` do KubeJS fora da lista `CONHECIDOS` do `scripts/debug_instancia.py` = falha; o `latest.log` é
   separado em crash, dependência, mixin, loot, worldgen, Lost Cities, In Control, receita e desempenho.

## O que o servidor não testa

- Spawn natural e hordas (sem jogador por perto não há spawn natural; o −50% da Z0 só dá para ver jogando).
- Render: logo, texturas do Lootr, sons (Sound Physics, Presence Footsteps). São configs do cliente.
- O tiro de verdade com bala de poção (o autoteste confere a receita e o NBT, não o acerto).
