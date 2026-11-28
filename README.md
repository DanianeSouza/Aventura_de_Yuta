# Aventura de Yuta

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Canvas](https://img.shields.io/badge/Canvas_2D-333333?style=flat)
![Sem dependências](https://img.shields.io/badge/dependências-0-success?style=flat)

Jogo de puzzle por turnos numa grelha, desenvolvido em **HTML, CSS e JavaScript puro**, sem frameworks, bibliotecas nem motor de jogo. Toda a renderização é feita em **Canvas 2D** e todo o som é gerado com a **Web Audio API**.

**Jogar online:** https://danianesouza.github.io/Aventura_de_Yuta/

Começou como trabalho da escola e foi continuado como projeto individual.

## Índice

- [O jogo](#o-jogo)
- [Funcionalidades](#funcionalidades)
- [Aspetos técnicos](#aspetos-técnicos)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Executar localmente](#executar-localmente)
- [Controlos](#controlos)
- [Roadmap](#roadmap)

## O jogo

A Yuta atravessa **10 mundos** (Lumina, Verdana, Glaciar, Solara, Aquaris, Antiga, Mecanis, Prismata, Pyros e Vóid) para recuperar a luz de cada planeta antes de ser engolida por um buraco negro. Em cada fase move-se casa a casa até ao portal, apanhando moedas e chaves e evitando espinhos, buracos, inimigos e lasers. Cada mundo termina com um chefe.

## Funcionalidades

**Jogabilidade**
- **100 fases geradas proceduralmente**, com a grelha a crescer de 6×6 até 14×14 ao longo do jogo
- Tipos de fase: normal, bónus, mini-chefe, **chefe de perseguição** e **chefe de sobrevivência** (sobreviver N turnos aos padrões de lasers)
- Inimigos que perseguem a jogadora, espinhos alternados sincronizados com os turnos, buracos, chaves e portais
- Classificação de 1 a 3 estrelas por fase, **desfazer jogada** e **dicas** calculadas pelo próprio jogo
- Gadgets usáveis durante a fase (congelar, escudo e teletransporte), com mini-loja sem sair do nível

**Progressão**
- **Vários perfis de jogador** com o progresso guardado no browser
- Loja de personalização (tons de pele, formas, cabelos, roupas, rostos, acessórios, rastos, pets e gadgets), paga com as moedas ganhas
- Missões progressivas com vários níveis, conquistas e títulos do jogador
- História em 10 capítulos, cinemáticas de entrada em cada mundo e de revelação dos chefes, e um ecrã final
- Estatísticas da jogadora (estrelas, moedas, fases concluídas, fases a 3 estrelas, luzes recolhidas e tempo de jogo) e tutorial contextual

**Apresentação**
- Tema visual próprio por mundo (cores, partículas, inimigos e chefes)
- Pós-processamento simples (bloom e correção de cor) e sistema de partículas
- Som e música procedurais com Web Audio, com uma escala musical por mundo

## Aspetos técnicos

| Tema | Implementação |
| --- | --- |
| Geração de níveis | Grelhas geradas por algoritmo e guardadas em cache (`LEVELS`), criadas só quando são precisas para evitar picos de processamento |
| Garantia de solução | Cada nível gerado é validado com **BFS**, para nunca existir uma fase impossível |
| Sistema de dicas | **BFS no espaço-tempo**: procura o caminho considerando o turno atual, espinhos sincronizados, inimigos em movimento, chaves, padrões de laser dos chefes e gadgets ativos |
| Renderização | Canvas 2D desenhado proceduralmente (personagem, inimigos, chefes, cenários), com ciclo `requestAnimationFrame` |
| Áudio | Web Audio API (osciladores e envolventes), ativado no primeiro toque ou tecla, como exigem os browsers |
| Persistência | `localStorage` com vários perfis, migração de saves antigos e valores derivados recalculados ao carregar |
| Navegação | Pilha de ecrãs, para `Esc` voltar sempre ao ecrã anterior |
| Segurança | Os nomes dos perfis são escapados antes de entrar no HTML (`escapeHtml`), para evitar injeção de HTML |
| Desempenho | Gravações agrupadas para não escrever no `localStorage` várias vezes por ação |
| Acessibilidade | Controlo por teclado (setas e WASD), por toque (deslizar) e por botões no ecrã |

## Estrutura do projeto

```
Aventura_de_Yuta/
├── index.html            ecrãs do jogo (menu, perfis, loja, fases, história)
├── css/style.css         estilos e layout responsivo
├── js/script.js          motor do jogo: níveis, regras, IA, render, áudio, loja, progresso
└── src/                  nova arquitetura modular, em desenvolvimento
    ├── core/Game.js          ciclo de turnos com sistema de hooks (eventos)
    ├── core/AssetManager.js  carregamento de recursos
    ├── entities/Player.js    jogadora
    └── world/Grid.js         grelha e colisões
```

A pasta `src/` é a próxima versão do motor: separa o jogo em módulos ES e usa um sistema de *hooks* por turno (`beforePlayerMove`, `onPlayerMove`, `afterPlayerMove`, `onTurnEnd`) para que biomas, chefes e armadilhas reajam aos movimentos sem estarem acoplados ao núcleo. Ainda não está ligada ao `index.html`.

## Executar localmente

Não há instalação nem build.

```bash
git clone https://github.com/DanianeSouza/Aventura_de_Yuta.git
cd Aventura_de_Yuta
```

Abrir o `index.html` no browser, ou servir a pasta com um servidor local, por exemplo a extensão **Live Server** do VS Code ou:

```bash
npx serve .
```

## Controlos

| Ação | Teclado | Telemóvel |
| --- | --- | --- |
| Mover | Setas ou W A S D | Deslizar no ecrã ou botões |
| Voltar / pausa | Esc | Botão de pausa |

## Roadmap

- Migrar o motor de `js/script.js` para a arquitetura modular em `src/`
- Novos biomas com regras próprias, usando os hooks do ciclo de turnos

---

Desenvolvido por **Daniane Souza** — ISTEC Porto.
