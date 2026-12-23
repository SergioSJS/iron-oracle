# Iron Oracle

Oráculos de **Ironsworn**, **Ironsworn: Delve** e **Ironsworn: Starforged** para rolar na mesa, em português e inglês. Funciona no navegador, pode ser instalado e continua funcionando sem internet depois da primeira visita.

[Abrir o app](https://sergiosjs.github.io/iron-oracle/) | [Read in English](README.md)

## O que faz

- Consulta o oráculo e rola todas as tabelas dos três livros.
- Rola conjuntos prontos (planeta, facção, personagem, assentamento) em que cada resultado define a tabela seguinte.
- Segue os links entre tabelas dentro do próprio resultado.
- Busca por nome de tabela ou por resultado, sem depender de acento.
- Conduz a exploração de um sítio de Delve, com trilha de progresso. Aceita [temas e domínios extras](src/data/README.md).
- Guarda resultados, favoritos e preferências no aparelho.

## Desenvolvimento

Requer Node.js 22.

```bash
npm install
npm run dev      # http://localhost:5173/iron-oracle/
npm test         # motor de rolagem e traduções
npm run lint
npm run build
```

Todo push na `main` publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Código

| Pasta | Conteúdo |
| --- | --- |
| `src/engine/` | Regras sem interface: índice das tabelas, rolagem, conjuntos, busca, Delve |
| `src/moves/` | Movimentos: módulo à parte, carregado só ao abrir |
| `src/i18n/` | Textos da interface e traduções dos oráculos |
| `src/state/` | Estado salvo no navegador e navegação |
| `src/components/` | Interface |
| `src/data/` | Temas e domínios extras de Delve |

Um resultado guarda apenas ids e números. O texto é montado na hora de exibir, e por isso trocar de idioma traduz também o histórico.

Para criar um conjunto, acrescente um item em `src/engine/recipes.ts` e o nome dele em `src/i18n/strings.ts`. Sobre as traduções, veja [TRANSLATION_STATUS.md](TRANSLATION_STATUS.md).

## Créditos e licença

- Ironsworn, Delve e Starforged são obras de [Shawn Tomkin](https://www.ironswornrpg.com/).
- Os dados vêm do [Datasworn](https://github.com/rsek/datasworn/), de rsek e colaboradores.
- Os textos em português de Ironsworn e Starforged são da edição da TriEditora, sob [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br). A tradução de Delve é própria.

Projeto de fã, sem vínculo com o autor ou com a editora.

Os dados 3D usam [dice-box](https://github.com/3d-dice/dice-box) (MIT). O motor e os arquivos em `public/dice/` carregam depois da página e ficam em cache.
