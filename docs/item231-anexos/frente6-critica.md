# Crítica da Frente 6: auditoria de propósito dos mods atuais

Crítico independente, 24/12/2026. Só leitura: nada foi alterado no repo.

## Método

- **Estado do repo**: `origin/release/26.12.6.0` (a mais nova; contém `hotfix/26.12.5.1` e `feature/caution-charm`), com conferência em
  `origin/hotfix/26.12.5.1`, `feature/caution-charm` e `origin/feature/remover-immersive-vehicles` (onde está o commit `70556bd`).
  Observação: `hotfix/26.12.5.1` e `release/26.12.6.0` **ainda têm os 4 arquivos do MTS** (128 `.pw.toml`); só a branch
  `feature/remover-immersive-vehicles` tem 124. A base "124" da pesquisa vale só depois do merge dessa branch.
- **Uso**: `git grep` por namespace, classe e nome em `pack/` (kubejs, config, defaultconfigs, ftbquests), `scripts/` e `docs/`.
- **Jars**: os 139 jars únicos de `tools/jarcache` das worktrees irmãs (barreleye, cetus, grunt). Os 128 jars do pack estão todos lá.
  Script próprio leu `mods.toml` (inclusive jar-in-jar), procurou referências de classe e string em todos os arquivos e
  descompactou os `.nbt`.
- **Versões**: `api.cfwidget.com/<projectID>` para os 128 mods (lista de arquivos 1.20.1 + Forge) e API do Modrinth (`/version`, `/projects`).
  Changelog do AMR pelo endpoint público `curseforge.com/api/v1/mods/<id>/files/<fileId>/change-log`. Baixei o AMR 8.1.1, o Spoiled 2.2.2 e
  o Just Barricades 1.0.0 do CDN do CurseForge (pasta própria `f6c/dl_*`) e comparei com o 8.0.1.
- **Não deu para verificar**: `allowModDistribution` (a API oficial do CF exige chave; o endpoint do site devolve 403). Todos os
  candidatos estão no CurseForge, então podem entrar no manifest; o campo só afeta launchers de terceiros.

## Tabela de vereditos

| Item da pesquisa | Recomendação da pesquisa | Veredito do crítico | Motivo |
|---|---|---|---|
| **Day Count** 1.6.2 | REMOVER | **APROVADO** | `pack/config/daycount-client.toml` tem `dayCountEnabled = false`. `hud_dias.js` só o cita em comentário. Nenhum jar declara `daycount` (as 7 ocorrências de "daycount" no In Control são o contador interno dele, `mindaycount`/`maxdaycount`, sem relação com o mod). Ao remover: apagar o toml e a linha de `docs/curseforge/descricao.md`:134. |
| **TxniLib** 2.1.0 | REMOVER (após teste) | **APROVADO COM RESSALVA** | Nenhum `mods.toml` a declara e nenhum arquivo dos 139 jars cita `txnilib`, `toni/lib` ou `toni.lib` (o código dela fica em `toni/lib/*`; o SDL usa só `toni/sodiumdynamiclights/*`). **Mas** o Modrinth registra a TxniLib como dependência **required** do Sodium Dynamic Lights 2.0.2 (junto com o Sodium Options API). Ou seja, a afirmação da pesquisa de que o SDL "não a exige" vale para o código e não para os metadados. Ressalva: abrir um cliente sem ela antes de tirar, e aceitar que o CF possa mostrar aviso de dependência. |
| **Doomsday Decoration** 1.2.3 | REMOVER ou integrar | **APROVADO COM RESSALVA: decidir depois da Frente 2** | Os fatos procedem: 0 receitas, 1.145 blockstates, nenhuma estrutura usa os blocos (o `laboratorio_zero.nbt` só tem `minecraft:`; nenhum `.nbt`/JSON dos outros jars cita `doomsday_decoration`). Os únicos dados são `loot_tables` dos próprios blocos e um GLM `block_drop_control`, que só controla o drop deles. **Conflito entre frentes**: a Frente 2 propõe montar delegacia, hospital, farmácia, mercado e quartel com props do Doomsday (`policecar_*`, `medical_bed`, `sandbag*`, `hesco`…), e a Frente 4 usa os blocos dele no `block_nearby` do TAM. Se a Frente 2 for adiante, ele fica. Se não, remover (o jar tem 7.255 arquivos e já gera ruído no log: "Missing textures in model doomsday_decoration:", filtrado em `debug_instancia.py`). |
| **TaCZ JS** 1.5.0 | AVALIAR | **APROVADO** (pode sair) | Nenhum script usa os grupos `TaCZServerEvents`/`TaCZClientEvents`/`TaCZStartupEvents` nem o binding `TaCZJSUtils`. Os scripts usam `Java.loadClass('com.tacz…')` e `ForgeEvents.onEvent('com.tacz…')` direto (`ammo_box_receita.js`, `ammo_refill.js`, `armas_eventos.js`), e isso não depende do TaCZ JS. Nenhum jar o exige. O jar não tem `data/`. Foi pedido do dono (RELATORIO-26.12.0.0, linha 14), então a remoção precisa do aval dele. |
| **Kotlin for Forge** 4.13.0 | AVALIAR junto com o S&D | **APROVADO COM RESSALVA** | Hoje só o Slice & Dice o exige (`mandatory=true`), e só ele tem classes `kotlin/jvm` (Mob Senses: 0). **Mas** outras frentes propõem mods que o exigem (Modrinth, `required`): **True Adaptive Music** (Frente 4), **TaCZ Tweaks** (Frente 4), **Superb Warfare** e **Valkyrien Skies** (Frente 3). Não remover antes de fechar as Frentes 3 e 4. |
| **Create Slice & Dice** 3.6.0 | AVALIAR (sai com o KFF ou entra o FD) | **APROVADO COM RESSALVA** | Sem o Farmer's Delight o Slicer não tem **nenhuma** receita (a pesquisa diz "quase"). As receitas condicionais ao FD ficam desligadas. Sobram o Sprinkler e o fertilizante de `create:tree_fertilizer`. A quest não se chama "Slicer", e sim **"Cozinha automática"** (`D1A9289F3D44A2E3`, opcional, `engrenagens.snbt`:340). **A pesquisa não viu** que a quest "Água automática" (`2647F1E8A7FD0210`) depende dela. Remover o S&D exige tirar essa dependência e ajustar `scripts/gen_quests.py`, que gera o capítulo. |
| **Create: Enchantment Industry** 2.5.4b | AVALIAR, tendendo a remover | **APROVADO, com motivo mais forte** | Nada em quests nem no KubeJS (confirmado). **A pesquisa não viu o principal**: o CEI 2.5.4b tem integração direta com o Apotheosis. Ele traz o **Affix Augmentor**, que sobe o nível dos afixos do Apotheosis gastando "Apotheotic Essence" (receita condicional a `apotheosis` + módulo adventure, com nether star), o **Blaze Composer**, que compõe afixos com *Brass/Crystal/Apotheotic Affix Template* por sequenced assembly, o Blaze Forger e estantes de latão com Eterna/Quanta/Arcana. Isso mexe nos afixos que o AMR põe nas armas TaCZ (regra intocável do pack) e fura o balanço do tier do mundo. A Printer copia livros encantados (`enableEnchantedBookPrinting`). Se ficar: remover no KubeJS as receitas `affix_augmentor`, `blaze_composer` e `*_affix_template` e desligar a impressão de livros. |
| **Create: Dragons Plus** 1.11.9 | AVALIAR com o CEI | **APROVADO** | Só o CEI o exige (`mandatory=true`). Nenhum outro jar o cita. Sai junto. |
| **Mekanism Tools** 10.4.16 | AVALIAR (fora das quests) | **APROVADO COM RESSALVA** | Confirmado: não aparece em quests nem no KubeJS. **A pesquisa não viu**: o `mekanism_tfmg_compat` 1.2 sobrescreve 7 receitas do Mekanism Tools (ferramentas e pepita de aço com `tfmg:heavy_plate`), então ele está parcialmente integrado ao aço do TFMG. Se sair, essas 7 receitas viram erro de parse no log (só ruído). O `debug_instancia.py` já filtra "Failed to parse recipe 'mekanismtools:'". |
| **Simple Hearts** 2.2 | AVALIAR o balanço | **APROVADO COM RESSALVA** (fatos certos, escala exagerada) | Confirmado: o jar sobrescreve `data/minecraft/loot_tables/entities/zombie.json` sem `killed_by_player`. Pool 1 com peso total 112: rotten heart 2 (1,79%), rotten heart piece 4 (3,57%), ferro 1 (0,89%), batata venenosa 4, pena 1. Pool 2: cenoura ~1%. Nenhuma quest o usa, e `receitas.js`:113 removeu o heart container do LSO por causa dele. **"Dezenas de corações por noite de horda" está errado**: na tabela `default.json` do The Hordes, `minecraft:zombie` é 49% do peso até o dia 41 e 21% depois. Uma horda de 160 a 300 dá ~1,3 a 2,4 rotten hearts e ~2,6 a 4,8 pieces, ou seja, uns 2 a 3,6 corações podres. O coração **permanente** (container) pede 3 heart pieces (3 rotten hearts + 12 glowstone) + **2 netherite** + 4 ouro, e o gargalo é o netherite. O risco real: (a) o heart piece dá coração **temporário** e é barato; (b) drop sem jogador, que permite farm com sentinela, canhão ou mina; (c) o Eternal Heart (+5 corações) em barracos subterrâneos em qualquer bioma (raridade 1/30). Refazer a tabela em `kubejs/data/minecraft/loot_tables/entities/zombie.json` é factível. |
| **SecurityCraft** 1.10.2.1 | AVALIAR o balanço | **APROVADO COM RESSALVA** | Confirmado: as receitas do reforçador são as originais (lvl1: diamante + laser block + vidro + redstone + graveto; lvl2 e lvl3 pedem blocos reforçados e nether star). Não há gate de stage nem KubeJS. A primeira quest da Fortaleza diz literalmente "O reforçador universal do SecurityCraft deixa blocos indestrutíveis para zumbis." Ressalva: é uma **escolha de design explícita do dono**, não um descuido, e a decisão é dele. A config do SC (`allowBreakingNonOwnedBlocks`, `nonOwnedBreakingSlowdown`) só afeta jogadores, não mobs. Não testei se o Improved Mobs ignora blocos com dureza −1 (é o esperado). |
| **AMR 8.1.1** | testar e subir | **APROVADO COM RESSALVA** | Existe: CF file **10544485**, `apotheosis_modern_ragnarok-forge-1.20.1-tacz1.2.0_hotfix-8.1.1.jar`, 23/12/2026, Forge 1.20.1 (a 8.1.0, file 10531718, é de 22/12). As dependências são as mesmas da 8.0.1 (`tacz [1.2.0,)`, `apotheosis [7.4,)`, lrtactical opcional). **Ele NÃO corrige `clip_expansion` nem `magnum`**: os JSON são idênticos byte a byte aos da 8.0.1, e os tipos `apotheosis_modern_ragnarok:ammo_capacity` e `damage_bonus` continuam sem registro no código. Mudanças reais: (1) afixo novo **`background_reload`** (recarrega a arma no coldre; épico 7,5 a 10 s, mítico 3 a 5 s, ancestral 1 a 1,5 s; em todos os tipos de arma); (2) o gunsmithlib jar-in-jar sobe de 7.0.1 para **7.3.0** ("tacz1.2.0_hotfix"). O gunsmithlib é a camada que liga afixos, gemas e poções às balas, então testar poção, gema e afixo nas balas antes de subir. O afixo novo tira a tensão de recarregar sob pressão. Se não for desejado, sobrescrever o JSON em `kubejs/data/apotheosis_modern_ragnarok/affixes/all_gun/special/background_reload.json`. |
| **ModernFix 5.29.0** | subir | **APROVADO** | CF file 10532219, 22/12/2026. Changelog: menos tempo de registro de blocos e itens em packs grandes (1.20.1), opções documentadas, novos toggles. O que passou a vir ligado por padrão é só da 26.1.2. Já existe a **5.29.1** no Modrinth (24/12), que o cfwidget ainda não mostra no CF. O ritmo de lançamentos é de dias, então fixar a versão. |
| **Collective 9.8** | subir | **APROVADO** | CF file 10554874, 23/12/2026. A única correção é de mobs de spawner substituídos (irrelevante aqui). O Tree Harvester pede `[9.1,)`. Risco baixo. |
| **Fusion 1.3.18.1** | subir | **APROVADO** (sem ganho) | CF file 10557449, 23/12/2026. A única correção é para Domum Ornamentum, que não está no pack. Subir não muda nada, e não subir também não. |
| **Spoiled** 2.2.2 (lacuna) | opção com mod | **APROVADO COM RESSALVA** | CF 364918, file 8665655, `Spoiled-forge-1.20.1-2.2.2.jar`, 16/08/2026 (release no CF, beta no Modrinth), MIT, ambos os lados, dependências só opcionais (JEI, Curios, CraftTweaker). A configuração é por dados: receita `spoiled:spoil_recipe` + tag `spoiled:foods`, que por padrão só cobre comida vanilla e estraga em 1 dia, então dá para ajustar no KubeJS (`event.custom`). Ressalvas, não testadas: o NBT de validade por stack pode fragmentar o AE2 e as mochilas; a classe `RandomizableContainerBlockEntityAccessor` indica que ele mexe em baús de loot (testar com o Lootr). Não achei conflito com o LSO nem com o Mob Senses. |
| **Farmer's Delight** 1.3.4 (lacuna) | opção com mod | **APROVADO COM RESSALVA** | CF 398521, file 8765179, `FarmersDelight-1.20.1-1.3.4.jar`, 29/08/2026, MIT, sem dependências. Ressalvas: o efeito **Nourishment** segura a fome e alivia a pressão do LSO; as bebidas do FD não entram na sede do LSO sem config; ele injeta loot em baús vanilla (vilas desligadas, efeito pequeno); não verifiquei se o S&D 3.6.0 (11/2025) cobre o FD 1.3.x. Só faz sentido se o objetivo for a cozinha ou se o S&D ficar. |
| **Simple Voice Chat** 2.6.28 (lacuna) | servidor | **APROVADO COM RESSALVA** | CF 416089, file 10250537, 12/12/2026. É **beta também no CF**, não só no Modrinth. ARR, mas hospedado no CF, então pode ir no manifest. As dependências opcionais (Cloth Config, Sound Physics) já estão no pack. **Confirmado no jar do Mob Senses**: `MobSensesVoicePlugin` + `META-INF/services/de.maxhenkel.voicechat.api.VoicechatPlugin`, ou seja, zumbis ouvem a voz. Exige a porta UDP 24454 aberta no servidor. Em single player não acrescenta nada. |
| **Just Barricades** 1.0.0 (lacuna) | avaliar | **APROVADO COM RESSALVA** | CF 1275383, file 6587146, 28/05/2025, MIT. Dependências: só forge e minecraft (TaCZ opcional, pela tag `tacz:interact_key/whitelist`). Conferido nas classes: `BarricadeBlock` com `HEALTH` em camadas e as configs `zombie_break_chance`, `repair_after_zombie`, `player_can_break_completely` e `drop_repair_item_chance`. O teste de quebra usa `Monster`, então vale para todos os zumbis de mod. O pathfinding passa pela barricada, de propósito. Ressalvas: uma só versão, projeto pequeno (~41 mil downloads no CF); com 160 a 300 zumbis a chance de quebra precisa ser calibrada; testar junto com a quebra de blocos do Improved Mobs. |
| **Ultimate Car Mod** 1.0.45 (lacuna) | perguntar ao dono | **APROVADO COM RESSALVA** | CF 267458, file 7141961, 23/10/2025, beta, ARR mas no CF (manifest ok). Dependências só opcionais (TOP, Ultimate Plane Mod, Jade, JEI). Ressalva: o dono tirou o MTS de propósito (`70556bd`), então só entra com aval explícito dele. O combustível do TFMG fica com a Frente 3 (não verifiquei). |
| Atualizações (varredura dos 128 mods) | "todos os outros na última" | **APROVADO** | O cfwidget confirma que só AMR, Collective, Fusion e ModernFix têm arquivo 1.20.1 Forge mais novo que o do pack. Confirmados também: Weather2 parado em 07/04/2024, Presence Footsteps só com beta de 07/01/2024, Simple Hearts parado em 21/12/2024, Mob Senses criado em 06/11/2026. |

## Correções à pesquisa

1. **AMR 8.1.1 não corrige `clip_expansion`/`magnum`.** Os JSON de afixo não mudaram e os tipos `ammo_capacity`/`damage_bonus` seguem sem
   registro. O changelog real é: 8.1.0 traz o afixo "background reload"; 8.1.1 corrige a raridade ancestral e a estabilidade desse afixo.
   Não mencionado na pesquisa: o gunsmithlib jar-in-jar sobe de 7.0.1 para 7.3.0.
2. **CEI**: o risco não é só a Printer. O CEI 2.5.4b tem Affix Augmentor, Blaze Composer e templates de afixo que operam sobre os
   afixos do Apotheosis, inclusive nas armas do AMR.
3. **TxniLib**: "o SDL 2.0.2 não a exige" vale para o código, mas o Modrinth a lista como dependência **required** do SDL 2.0.2.
4. **Slice & Dice**: a quest é "Cozinha automática" (não "Slicer"), e a quest "Água automática" depende dela. Sem o FD o Slicer tem
   **zero** receitas.
5. **Simple Hearts**: "dezenas de corações por noite de horda" está errado: são uns 2 a 3,6 corações podres por horda, e o coração
   permanente pede 2 netherite. O heart piece dá coração **temporário**, não "vida máxima" permanente.
6. **Mekanism Tools**: não está "solto". O compat Mekanism×TFMG reescreve 7 receitas dele com aço do TFMG.
7. **Doomsday Decoration**: "remover" choca com a Frente 2 (prédios próprios com props do Doomsday) e com a Frente 4 (TAM). A decisão
   depende delas.
8. **Kotlin for Forge**: não é "só do S&D" se a Frente 4 (TAM, TaCZ Tweaks) ou a Frente 3 (Superb Warfare, VS2) entrar.
9. **Provisioner's Delight**: a pesquisa diz que ele "só aparece no Modrinth" e por isso não serve. **Errado**: ele está no CurseForge
   (projeto 1552289, `provisionersdelight-0.9.31.jar`, 17/09/2026, Forge 1.20.1). Por ser ARR **no CF**, pode entrar no manifest. Ele
   exige o Farmer's Delight.
10. **Simple Voice Chat**: também é beta no CurseForge, não só no Modrinth.
11. **Base de 124 mods**: o `70556bd` só está em `feature/remover-immersive-vehicles`. `hotfix/26.12.5.1` e `release/26.12.6.0`
    ainda têm o MTS (128).
12. O comentário de `pack/config/daycount-client.toml` diz "para voltar ao contador do Day Count, use `dayCountEnabled = false`".
    O certo seria `true`. Some junto com o arquivo se o Day Count sair.

## Riscos

- **AMR 8.1.1**: o gunsmithlib 7.3.0 é a ponte de afixos, gemas e poções para as balas, e a regra intocável depende dele. Teste mínimo
  antes de subir: bala com poção, gema em socket, afixo de crítico e de roubo de vida, e o
  `EntityHurtByGunEvent` de `armas_eventos.js`. Decidir se o afixo `background_reload` fica.
- **CEI enquanto não sair**: qualquer jogador com nether star pode subir os afixos das armas além do teto do tier do mundo. Isso
  passa por cima da curva de `tier_mundo.js`.
- **Remoções em cadeia**: S&D sai → quest dependente travada se a dependência não for editada; Mekanism Tools sai → 7 receitas com erro
  de parse (ruído); Day Count, Doomsday, TaCZ JS e TxniLib saem → atualizar `docs/curseforge/descricao.md` (lista de mods),
  `kubejs/assets/doomsday_decoration/lang`, `scripts/gen_ptbr.py` e a regra de ruído de `debug_instancia.py`.
- **Dependências entre frentes**: Doomsday (Frentes 2 e 4) e Kotlin for Forge (Frentes 3 e 4) não podem ser decididos só pela Frente 6.
- **Simple Hearts + SecurityCraft**: sentinelas, minas e IMS matam zumbis sem jogador e mesmo assim sai rotten heart e ferro. Com o
  reforçador, dá para montar uma farm passiva e segura. Esse é o ponto de balanço mais concreto dos dois mods.
- **Lacunas**: o Spoiled pode fragmentar o AE2 e mexer em baús do Lootr (não testado); o Just Barricades tem uma só versão e um só
  autor; o Ultimate Car Mod contraria a decisão recente de tirar veículos terrestres; o Simple Voice Chat exige porta UDP e só tem
  função em servidor.
- **Não verificado pelo crítico**: o custo em horda de Presence Footsteps, Sound Physics, Weather2 e Dynamic Lights; o ferro fundido
  duplicado TFMG×CBC (o `unify.json` não tem `cast_iron`, e os dois mods têm `cast_iron_*`, então é plausível); o comportamento do
  Improved Mobs com bloco de dureza −1; `allowModDistribution` de qualquer candidato.
