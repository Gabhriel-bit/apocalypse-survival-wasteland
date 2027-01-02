# Apocalypse Infected (`infectados`)

Mod próprio do pack, para Minecraft 1.20.1 com Forge. Troca o desenho e a animação dos zumbis que já existem.

- **Não cria** entidades, itens nem blocos.
- **Não muda** vida máxima, loot, dias de aparição nem hordas. Os especiais também mantêm dano, velocidade e habilidades.
- **Acrescenta** zonas de acerto: o corpo reage no lugar atingido.
- **No zumbi comum**, partes podem cair e isso muda a luta:
  - cabeça: cai quando os golpes nela somam 40 % da vida máxima, e ele morre;
  - perna: 50 % mais lento sem uma, 62 % sem as duas, e passa a se arrastar;
  - antebraço: bate 35 % mais fraco sem um, 60 % sem os dois;
  - explosão forte: arranca até dois membros.
- **Tiro na cara dos especiais**: o TaCZ conta como cabeça 25 cm acima e abaixo dos olhos do mob. Com o corpo novo, encurvado, a cara
  ficava fora dessa faixa. Agora os olhos ficam à altura da cara desenhada, em todos menos no Crawler. Vida e dano não mudam.
  O Mutant Brute, com 3,4 m de largura, tem além disso uma caixa própria para o TaCZ (`pack/kubejs/server_scripts/cabeca_do_mutant_brute.js`).
- **Sem o mod**, os zumbis voltam a ser os de antes. Cada zumbi guarda só dois números (quem ele é e o que perdeu), que o jogo ignora.
- **Entrada em servidores**: corrige uma falha do próprio Minecraft com Forge. Às vezes o cliente parava de escutar o servidor logo ao entrar,
  ficava em "conectando" e caía aos 30 segundos (`mixin/ConexionQueLee.java`).

Precisa estar no cliente e no servidor.

## Mapa da Terminal tática

O pacote `mapa` desenha o minimapa e o mapa grande da Terminal tática, item registrado pelos scripts do pack. Fica neste mod porque ler o terreno e desenhar por script pesaria demais.

- Só roda no cliente. O item, a pilha, as marcas e a receita ficam em `pack/kubejs/server_scripts/mapa_tatico.js`.
- Lê a superfície dos chunks que o jogo já carregou, no máximo 0,6 ms por tick. Não mostra criaturas, jogadores nem cavernas.
- As marcas aparecem só nos dois mapas, nunca no mundo.
- O explorado fica em `saves/<mundo>/tactical_map/` ou, num servidor, em `tactical_map/` na pasta do jogo. Apagar a pasta só apaga o mapa.
- Com a terminal ligada, o minimapa do Xaero some só na tela de quem a usa, pelo efeito que o próprio Xaero traz. Nada do Xaero é alterado.
- As imagens saem de `scripts/gen_mapa_tatico.py`.

## Opções do jogador

Ficam em `config/infectados-client.toml`: `enabled`, `detail` (HIGH, MEDIUM, LOW), `blood` (FULL, LOW, OFF), `glow`, os limites de membros e manchas no chão, `mapGrid` (quadrícula do mapa) e `minimapRange` (alcance do minimapa: 0, 1 ou 2).

## Regras do servidor

Ficam em `config/infectados-common.toml`:

- `limbLoss` (`true`): com `false`, o zumbi comum só reage ao golpe e não perde partes.
- `headDamage` (`0.4`): quanto dano na cabeça a derruba, em relação à vida máxima. Com 1 ou mais, mirar na cabeça não dá vantagem.

## Quem aparece onde

Os arquivos em `src/main/resources/data/infectados/infectados/lugares/` ligam cada construção às profissões que saem nela. Um datapack pode trocá-los.

## Compilar

Precisa do JDK 21 em `JAVA_HOME` (o código sai para Java 17) e de Python 3.13 com `numpy==2.5.5` e `pillow`.

```sh
python mods-propios/infectados/gerador/gera.py
```

O comando faz tudo:

1. gera `infectados.bin` (malhas e animações) e `infectados.png` (textura), que não ficam no git;
2. confere os dois com o SHA-256 esperado, escrito em `gera.py`;
3. compila e roda os testes automáticos.

O jar fica em `build/libs/`. Toda a arte é original e feita por código.
