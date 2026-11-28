# Aventura de Yuta

Jogo de puzzle em grelha feito em **HTML, CSS e JavaScript puro**, sem frameworks nem motores de jogo. Corre diretamente no browser.

**Jogar online:** https://danianesouza.github.io/aventura-de-yuta/

Começou como trabalho da escola e continuei-o como projeto individual.

## O jogo

A Yuta move-se casa a casa pela grelha para apanhar as estrelas de cada fase, fugindo de inimigos e lasers, até enfrentar os chefes.

- Movimento em grelha, estrelas, inimigos, lasers e chefes
- Loja e perfil do jogador, com o progresso guardado no browser (`localStorage`)
- Som com a Web Audio API

## Organização do código

```
index.html          página do jogo
css/style.css       estilos
js/script.js        lógica principal do jogo
src/core/           AssetManager (carregar recursos) e Game (ciclo do jogo)
src/entities/       Player
src/world/          Grid (grelha e colisões)
```

## Tecnologias

HTML5 · CSS3 · JavaScript (ES6+) · Web Audio API · localStorage

## Correr no computador

Não precisa de instalação: abre o `index.html` no browser ou usa a extensão *Live Server* do VS Code.

---

Desenvolvido por **Daniane Souza** — ISTEC Porto.
