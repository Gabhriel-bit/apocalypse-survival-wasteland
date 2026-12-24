# Torre de Monitoramento (26.12.6.0)

Torre de defesa de base: um bloco com **4 suportes laterais (N, L, S, O)**, cada um com uma arma do TaCZ que o
jogador coloca na GUI. A torre gasta **FE** o tempo todo, usa a **munição da própria arma** (balas soltas ou Ammo
Box) e atira **sozinha** em mobs hostis no setor de cada face. Nunca atira em jogador, pet, aldeão ou animal
passivo, nem através de blocos. Proposta aprovada: `docs/proposta-torre-monitoramento.md`.

Feita como as outras máquinas do pack (sem jar novo): **Multiblocked2 + KubeJS + geradores Python**.

| Arquivo | O que faz |
|---|---|
| `ldlib/assets/mbd2/machine/torre_monitoramento.sm` | máquina do MBD2: slots, FE, GUI fixa (gerado por `scripts/gen_torre_sm.py`) |
| `kubejs/startup_scripts/torre_monitoramento.js` | constantes (`global.TORRE`), itens de upgrade, peças do modelo, parte dinâmica da GUI, travas de segurança |
| `kubejs/server_scripts/torre_monitoramento.js` | varredura, mira, disparo, munição, energia, dono, receitas, `/torre_info` |
| `kubejs/client_scripts/torre_monitoramento.js` | desenho (base, cúpula, garfos, LEDs e a arma de cada face), animação de mira, recuo e som |
| `scripts/gen_torre_art.py` | texturas, modelos das peças e textura da GUI |

## Como funciona

- **Faces e setor.** Cada face cobre ±45° na horizontal, de 60° para cima a 35° para baixo, a partir do pivô do
  suporte. O suporte gira 180°/s; a face só atira com a mira a até 3° do alvo.
- **Face obstruída.** Bloco com colisão encostado na lateral (inclusive cabo, cano, vidro) desliga a face:
  não detecta nem atira ("Obstruída", LED vermelho). Energia e itens entram **só por cima e por baixo**.
- **Linha de visão.** Raycast de bloco (colisão) do pivô até o peito e até os olhos do alvo; vidro e folhas
  bloqueiam. A face também não atira se houver um protegido (jogador, pet, aldeão, passivo) na linha de fogo;
  depois de 2 s sem linha de fogo ela troca de alvo.
- **Alvos.** Só `Enemy` (hostil). Nunca: jogador, mob com dono (lobo, gato...), aldeão, passivo, mob com nome
  (opcional na GUI). Filtro na GUI: zumbis, mutantes, outros hostis, com nome.
- **Varredura** a cada 10 ticks (fase diferente por torre) e até 8 raycasts por face; o alvo travado é revalidado a
  cada 5 ticks. Torre ociosa (sem alvo, sem recarga, armas em repouso) não faz nada fora da varredura.
- **Disparo de verdade do TaCZ.** Cada face tem um `FakePlayer` ("[Torre]") que segura a **mesma pilha** do slot.
  A torre o posiciona na boca do cano, aponta e chama `IGunOperator.shoot`: a bala é a da arma (dano, dispersão
  de mira, penetração, efeitos), passa pelos eventos do TaCZ e do Apotheosis Modern Ragnarok e gasta durabilidade
  (TACZ: Durability) como na mão do jogador. Recarga e ferrolho seguem os tempos da arma (o FakePlayer não
  "tica", então a torre conta o tempo). Os atributos da arma (afixos, gemas) valem no atirador.
- **Recusadas na v1:** armas explosivas (RPG, lança-granadas: "Não aceita") e armas que usam munição de
  inventário/dummy.
- **Mobs não miram no atirador falso** (`LivingChangeTargetEvent`) e uma trava no `EntityHurtByGunEvent$Pre`
  cancela qualquer dano da torre num protegido.

## GUI

Inventário da torre: 4 slots de arma (com a letra da face, estado e botão liga/desliga de cada face), 9 slots de
munição, 3 slots de upgrade (IA, Alcance, Eficiência), barra de FE e inventário do jogador. Botões: liga/desliga
geral, prioridade (só com IA), redstone (ignorar / liga com sinal / desliga com sinal) e os 4 filtros. Linhas de
estado: alvo atual e consumo de FE/t.

**Dono:** quem coloca vira dono. Só o dono e o time dele (FTB Teams) abrem a GUI ou quebram a torre; admin (op)
no criativo também.

## Energia, munição e upgrades

| | Valor |
|---|---|
| Buffer | 100.000 FE (entrada até 5.000 FE/t, por cima/baixo) |
| Espera | 10 FE/t (+5 FE/t por nível de Alcance) |
| Combate | 40 FE/t |
| Por tiro | 100 FE |

| Upgrade | Efeito | Receita |
|---|---|---|
| Alcance Mk I / II / III | +8 / +16 / +24 blocos (base 16) | luneta + vidro; Mk I + 2 componentes eletrônicos + luneta; Mk II + processador de engenharia + circuito avançado |
| Eficiência Mk I / II / III | 15% / 30% / 45% das balas da recarga não saem do estoque | pólvora + mecanismo de aço; Mk I + 2 componentes de aço + componente eletrônico; Mk II + 2 ligas reforçadas + circuito avançado |
| IA | libera a prioridade: mais próximo / mais vida / mais rápido / mais armadura | placa + 2 circuitos avançados + liga infundida + núcleo mutante (capítulo 7, Mekanism) |

A Eficiência é aplicada na recarga (probabilística por bala), até 75%. Para um upgrade novo do mesmo tipo basta o
item e uma entrada em `global.TORRE.UPGRADES`; um tipo novo pede também um slot no `.sm`.

**Receita da torre** (bancada, `apocalypse:torre/torre_monitoramento`): chapa de aço, observador e chapa em cima;
mecanismo de aço, **Projeto: Torre de Monitoramento** (não é gasto) e mecanismo de aço no meio; chapa, mecanismo
de precisão e chapa embaixo. O projeto vem da quest "Planta da torre" (Fortaleza, depois da 1ª arma), da tabela
de projetos e do airdrop.

## Diagnóstico

`/torre_info <x y z>` (op): estado de cada face, arma, alvo, mira, reserva de munição, último resultado do TaCZ,
energia, upgrades e dono.

## Testes (servidor dedicado + cliente, 24/12/2026)

Roteiro em `tools/teste_server/kubejs/server_scripts/zz_teste_torre.js` (fora do git, `/torre_teste ...`).

- **Cenário** (`montar`): torre com Glock (N), M4A1 com afixos (L), escopeta db_long (S) e RPG-7 (O); Alcance Mk I,
  Eficiência Mk I e IA. Em 30 s: matou 2 zumbis, 1 husk e o zumbi mutante (150 de vida); **0 acertos** em lobo
  domesticado, aldeão, vaca, no zumbi atrás do aldeão, no zumbi atrás da parede e no zumbi fora do alcance; RPG-7
  "Não aceita". Munição e durabilidade (`Damage`) gastas na pilha da arma.
- **Face obstruída** (`obstruir`): pedra encostada na face O e cabo universal do Mekanism na face L: as duas ficam
  "Obstruída" e não atiram.
- **Afixos do Apotheosis Modern Ragnarok** (`afixos`, M4A1 ancient contra um zumbi de 2000 de vida e 10 de
  armadura): **funcionaram** crítico (`crit_chance`/`crit_damage`, 7,0 → 13,3 em ~28% dos tiros), **sangramento**
  (`attributeslib:bleeding`, com o dano do sangramento), **fragilizar** (`sundering`), **ferida grave**
  (`grievous`) e **dano de fogo** (`fire_damage` → efeito `fire_dot`). Não medidos: `armor_squash` (sem efeito
  visível no teste), `life_steal` (o atirador falso não perde vida) e `eldritch` (só com mira ADS do jogador; não
  apareceu). Gemas não foram testadas.
- **Desempenho**: 20 torres ociosas ≈ 0,03 ms/tick cada; 20 torres em combate total (80 armas atirando, ~110
  acertos/s) 8,8 ms/tick, servidor a 20 TPS.
- **Cliente** (entrando no servidor dedicado): as 4 armas aparecem nos suportes com o modelo 3D do TaCZ, apontam
  para fora da própria face e giram para o alvo; LEDs por estado; GUI com estado de cada face, munição, upgrades,
  botões e energia; quem coloca vira dono e outro jogador recebe "Esta torre é de ..." ao tentar abrir.

### Achados do teste (Rhino/KubeJS deste pack)

- O The Hordes (`pauseEventServer = true`) congela o mundo sem jogador online: a torre também para (não é bug).
- `Math.PI` é `undefined`; `Vec3.x()`/`.x` não resolvem (use `vec.get(Axis)`); `setYRot`/`setXRot` e o `moveTo`
  de 5 argumentos não existem (use `setRotation` do KubeJS); `level.getGameTime()` não existe (use
  `server.getTickCount()`); `level.dimension()`/`entity.level()` dão "not a function" (use `getDimension()`,
  `getLevel()`); `getUUID()` → `getUuid()`.
- `LabelWidget(x, y, texto)` e `SoundPlayManager.playClientSound(..., SoundData, ...)` são ambíguos no Rhino.
- O texto de `LabelWidget` passa por `String.format`: `%` vira "Format error" (use `%%`).
