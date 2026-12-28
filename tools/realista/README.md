# Caio realista

Junta o corpo `Police_Male_04` e a cabeça `Police_Male_06` do [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (licença MIT) no esqueleto do jogo e pinta a farda.

1. Numa pasta `src`, baixe os dois arquivos `*_facial.fbx` e as texturas `m173_body`, `m173_equipment` e `m175_head` (`_color`, `_normal`, `_specular`, em TGA).
2. `npm install three@0.160.0` e `node converte.mjs src socorrista.bin` (também grava `verts.json`, usado no passo seguinte).
3. `python3 texturas.py src referencia.png ../../docs/ultimo-sinal/tex/caio_cor.webp saida` (precisa de numpy, scipy, opencv e pillow).
4. Copie `socorrista.bin` para `docs/ultimo-sinal/modelos/` e `socorrista_cor.webp` e `socorrista_relevo.jpg` para `docs/ultimo-sinal/tex/`.

# Resto do elenco

`nomes.txt` diz qual avatar do Rocketbox virou cada personagem. Para cada um:

1. Baixe em `src/<Avatar>/` o `<Avatar>_facial.fbx` e as texturas `_color`, `_normal` e `_specular` (TGA).
2. `PULA=pistol node pessoa.mjs src <Avatar> saida` grava a malha (perto, média e longe) e um `.json` usado no passo seguinte.
3. `python3 pessoas.py src saida saida <Avatar>` junta as texturas e aplica as mudanças de pele, cabelo e roupa.
4. Copie os três arquivos para `modelos/` e `tex/` com o nome do personagem.
