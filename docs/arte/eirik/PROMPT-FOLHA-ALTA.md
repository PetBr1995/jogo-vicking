# Prompt: folha do Eirik em alta resolução

Objetivo: refazer a folha `folha-12-quadros.png` (hoje o viking tem só ~60 px de altura por quadro)
com o viking em **~250 px de altura por quadro**, para ficar nítido no jogo.

## Formato que o jogo usa

5 animações, 12 quadros cada: parado, andar, correr, pulo e ataque.
Gere cada animação em **2 imagens de 6 quadros** (quadros 1-6 e 7-12). Uma imagem com 12 quadros
fica larga demais para a maioria das ferramentas.

| Item | Valor |
|---|---|
| Quadro | **512 × 512 px** |
| Imagem de 6 quadros | 3072 × 512 px |
| Se a ferramenta limitar a ~2048 px | 4 quadros por imagem: 2048 × 512 px (3 imagens por animação) |
| Fundo | transparente (PNG com alpha) |
| Viking | ~55% da altura do quadro (~280 px), pés no mesmo ponto em todos os quadros |

## Anexe

1. `docs/arte/eirik/folha-12-quadros.png` (a folha atual: é a referência de estilo e personagem).

## Prompt base

```
Gere uma SPRITE SHEET em pintura 2D de um viking barbudo ruivo de perfil, virado para a direita,
com poder de TROVÃO.

REFERÊNCIA ANEXA: copie exatamente o personagem da folha anexa: o mesmo elmo de ferro, a barba
ruiva, a capa escura, o machado, os olhos ciano brilhantes, o contorno escuro grosso, as cores e
o estilo de pintura, e o mesmo estilo dos raios azuis e ciano ao redor do corpo.
Quero a MESMA arte, só em ALTA RESOLUÇÃO e com mais detalhe (rosto, barba, elmo, costura da capa,
textura do metal).

FORMATO DA GRADE:
- [N] quadros lado a lado em UMA linha, cada quadro com 512 x 512 px, sem espaço entre eles.
- Fundo TRANSPARENTE (PNG com alpha), sem sombra no chão.
- O viking ocupa cerca de 55% da altura do quadro, com folga em volta para os raios e os golpes.
- Os PÉS do viking sempre no mesmo ponto, no mesmo nível em todos os quadros, e o corpo no
  centro do quadro (exceto no pulo, onde ele sobe e desce).
- NADA pode passar da borda do quadro nem invadir o quadro vizinho: raios, arco do machado e poeira
  ficam DENTRO do quadro.
- Mesmo ângulo de câmera, mesma escala e mesma iluminação em todos os quadros.
- Sem texto, sem legenda, sem numeração, sem repetir quadros.

LINHA PEDIDA: [ANIMAÇÃO]
```

## [ANIMAÇÃO] (troque [N] por 6)

**Parado, quadros 1-6**
```
PARADO (idle), quadros 1 a 6 de 12 de um ciclo em loop: o viking de pé respirando, o machado
pendendo ao lado, pequenos raios azuis estalando ao redor do corpo e dos olhos.
```
**Parado, quadros 7-12**
```
PARADO (idle), quadros 7 a 12 de 12 do mesmo ciclo: continua a respiração e os estalos de raio.
O quadro 12 volta suavemente à pose do quadro 1.
```

**Andar, quadros 1-6**
```
ANDANDO, quadros 1 a 6 de 12 de um ciclo em loop: passos calmos de perfil, capa balançando,
raios pequenos correndo pelo corpo e pelo machado.
```
**Andar, quadros 7-12**
```
ANDANDO, quadros 7 a 12 de 12 do mesmo ciclo. O quadro 12 leva ao quadro 1 sem salto.
```

**Correr, quadros 1-6**
```
CORRENDO, quadros 1 a 6 de 12 de um ciclo em loop: corpo inclinado para a frente, capa voando
para trás, machado atrás, raios longos puxados para trás como rastro elétrico.
```
**Correr, quadros 7-12**
```
CORRENDO, quadros 7 a 12 de 12 do mesmo ciclo. O quadro 12 leva ao quadro 1 sem salto.
```

**Pulo, quadros 1-6**
```
PULO, quadros 1 a 6 de 12: 1) parado, 2) agachar juntando energia, 3) impulso e subida com
raios saindo dos pés, 4) subindo, 5) quase no topo, 6) topo do pulo.
```
**Pulo, quadros 7-12**
```
PULO, quadros 7 a 12 de 12: 7) começando a cair, 8) caindo de cabeça com a capa para cima e
raios para cima, 9) quase tocando o chão, 10) IMPACTO no chão com explosão de raios, 11) raios
se dissipando no chão, 12) levantando de volta à pose parada.
```

**Ataque, quadros 1-6 (primeiro golpe)**
```
ATAQUE, quadros 1 a 6 de 12 (primeiro golpe): 1) preparar o machado atrás, 2) puxar com força,
3) GOLPE horizontal com um arco largo de raio azul e ciano, 4) o arco se desfazendo em faíscas,
5) recuperar, 6) postura de guarda. O arco do quadro 3 cabe DENTRO do quadro.
```
**Ataque, quadros 7-12 (segundo golpe)**
```
ATAQUE, quadros 7 a 12 de 12 (segundo golpe, vindo do outro lado): 7) GOLPE de volta, em arco de
raio de baixo para cima, 8) o arco se desfazendo em faíscas, 9) o machado passando, 10) corpo
acompanhando, 11) recuperar, 12) postura de guarda. O arco do quadro 7 cabe DENTRO do quadro.
```

## Dicas

- Gere primeiro **uma só** (parado, quadros 1-6). Se o personagem sair diferente da referência
  ou o viking sair pequeno demais, ajuste antes de gerar o resto.
- Gere as outras linhas **no mesmo chat**, anexando a primeira boa, para manter o personagem igual.
- Mande os arquivos como **arquivo** (não captura de tela), dizendo qual animação e quais quadros.
- Eu adapto o script `tools/make-eirik-sprites.mjs` para ler as imagens novas e conserto cortes e
  alinhamento dos pés por código.
