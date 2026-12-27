# Python do Zero

Curso de Python para iniciantes em 12 aulas, com exemplos, exercícios e quiz.

Para ver o site, abra o `docs/index.html` no navegador ou acesse a versão publicada no GitHub Pages.

## Jogo: Joaquim — O Último Amanhecer

Jogo 2D de sobrevivência zumbi em `docs/joaquim/index.html` (HTML5 Canvas, sem dependências). Joaquim precisa atravessar 4 capítulos e derrotar o Zumbi Supremo para salvar a Marina.

Inclui: tela de início, tela de carregamento, história com diálogos, combate corpo a corpo e com armas de fogo, granadas e molotovs, 7 tipos de inimigos e um chefe com 3 fases, loot com raridades, inventário, roupas que mudam o visual do Joaquim e da Marina, níveis e atributos, pausa, salvamento em 3 espaços + automático, tela de morte, final e Novo Jogo+. Funciona no computador (teclado e mouse) e no celular (controles na tela).

### Jogar on-line, instalar e baixar o APK

- **On-line:** https://danilosenss.github.io/Project/joaquim/
- **Instalar como app (sem APK):** abra o link no Chrome do celular → menu ⋮ → "Instalar app" / "Adicionar à tela inicial". Depois da primeira visita funciona offline.
- **APK Android:** a cada atualização do jogo na `main`, o GitHub Actions (`.github/workflows/apk.yml`) gera o `Joaquim.apk` e publica na aba **Releases** do repositório.

Segurança: o jogo é um site estático, sem servidor, sem banco de dados e sem chaves de API. Os salvamentos ficam só no navegador de cada jogador. A página usa Content Security Policy (bloqueia scripts de terceiros) e não pode ser embutida em outros sites.

## Jogo: Último Sinal

Jogo 3D de ação e sobrevivência em terceira pessoa, em `docs/ultimo-sinal/`. Caio é socorrista em Porto Real e, do dia 1 ao dia 94, procura a cura para a infecção.

Inclui as 9 fases do roteiro, uma missão extra, telejornal de abertura e de encerramento, duas escolhas, cena pós-créditos, 5 tipos de infectados, 2 chefes, resgate de feridos, barulho que atrai infectados, abrigo com melhorias e salvamento automático. As cenas são animadas, com nomes, efeitos sonoros e trilha. É um jogo só para celular, com botões de ícone na tela; no computador aparece apenas um aviso.

- **On-line (depois de entrar na `main`):** https://danilosenss.github.io/Project/ultimo-sinal/
- **Instalar no celular:** abra o link no Chrome → menu ⋮ → "Instalar app". Depois da primeira visita funciona offline.
- **APK Android:** o GitHub Actions (`.github/workflows/apk-ultimo-sinal.yml`) gera o `UltimoSinal.apk` a cada atualização; na `main`, ele também vai para a aba **Releases**.
- **Testar no computador (desenvolvimento):** abra `docs/ultimo-sinal/index.html?touch`.

Tudo (modelos, texturas, música e sons) é gerado por código. De fora, só o three.js 0.160.0 (licença MIT) e a fonte Barlow (licença OFL), guardados em `vendor/`. Não há servidor nem chaves; o progresso fica só no navegador.

## Jogo: A Lua na Garrafa

Jogo 2D de pular, em `docs/lua-na-garrafa/`, com folclore brasileiro e visual de xilogravura de cordel. A Cuca prendeu a Lua numa garrafa, e o Saci sobe a samaúma para soltá-la.

O Saci quica sozinho. Arrastar o dedo guia, e um toque rápido gira o redemoinho, que gasta a luz dos vagalumes. São 5 fases (mata, igarapé, Boitatá, Mula sem cabeça e Cuca), 15 sacis para libertar, feira com melhorias e gorros, e uma subida sem fim que abre depois do final. É um jogo para celular, em pé; no computador aparece um aviso, com opção de experimentar com o mouse.

- **On-line (depois de entrar na `main`):** https://danilosenss.github.io/Project/lua-na-garrafa/
- **Instalar no celular:** abra o link no Chrome → menu ⋮ → "Instalar app". Depois da primeira visita funciona offline.
- **APK Android:** o GitHub Actions (`.github/workflows/apk-lua-na-garrafa.yml`) gera o `LuaNaGarrafa.apk` a cada atualização; na `main`, ele também vai para a aba **Releases**.

Desenhos, música e sons são gerados por código. De fora, só as fontes Alfa Slab One e Zilla Slab (licença OFL), guardadas em `vendor/`. Não há servidor nem chaves; o progresso fica só no navegador.
