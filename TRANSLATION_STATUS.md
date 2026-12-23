# Tradução

| Conteúdo | Origem | Arquivo em `src/i18n/oracleTranslations/` |
| --- | --- | --- |
| Ironsworn, Livro Básico | Edição brasileira da TriEditora | `ironsworn.ts` |
| Starforged, Livro Básico | Edição brasileira da TriEditora | `starforged.ts` |
| Movimentos e regiões citados | Edição brasileira da TriEditora | `references.ts` |
| Ironsworn: Delve | Tradução própria, com a terminologia oficial | `delve.ts`, `delveFeatures.ts` |
| Interface | Própria | `src/i18n/strings.ts` |

Os textos da TriEditora estão sob CC BY-NC-SA 4.0.

## Regras

- Em português, número e texto são os da edição brasileira de 2 de dezembro de 2026, que pôs muitas tabelas em ordem alfabética. Em inglês, são os do Datasworn. Por isso o mesmo número pode dar resultados de sentido diferente em cada idioma.
- `numbering.ts` guarda a numeração brasileira das tabelas que mudaram: cada par é o início da faixa e a linha original do Datasworn. Links e regras seguem a linha, não o número.
- Cada linha é indexada pelo `min` da faixa. `details` guarda a segunda coluna.
- Links usam `[texto](id:caminho)` e precisam apontar para os mesmos ids da linha em inglês.

`npm test` confere que toda tabela e toda linha têm tradução, que nenhum link foi perdido e que não sobrou tradução sem tabela.

## Conferência com os livros

Em 2026-12-22, faixa e texto de cada linha foram comparados com os PDFs brasileiros de 2 de dezembro de 2026, na maior parte por script. As tabelas que o script não leu, como nomes, planetas e caixas lado a lado, foram conferidas à parte.

A edição de outubro de 2026 mantém a ordem do livro em inglês e não serve de referência para os números.

Delve não tem edição brasileira para comparar.

## Escolhas nossas em textos oficiais

- "Emblemas ou sinalização proeminentes" (Assentamentos, Primeira Impressão) ocupa o lugar da linha "Defensible location" do Datasworn, que não existe no livro.
- Na tabela de Assentamentos dos planetas, "Nenhuma" e "Nenhum" aparecem misturados no livro. Usamos "Nenhum".
- As etiquetas de nome de assentamento e os exemplos de nomes de planeta não têm número no livro.

## Probabilidades corrigidas

Ao reordenar as tabelas, a edição de dezembro errou a largura de algumas faixas. Nestas três o app mantém a ordem do livro brasileiro e usa as probabilidades do livro em inglês, então alguns números diferem do impresso. Se sair uma errata, vale o que ela disser.

| Tabela | No livro brasileiro | No app |
| --- | --- | --- |
| Starforged, Assentamentos, Primeira Impressão | Faltam os números 84 a 87 e quatro resultados têm outra chance | Faixas de 1 a 87 refeitas |
| Starforged, Arca, Característica do Interior | Símbolos 73–74, Sinais de ataque 75–77 | 73–75 e 76–77 |
| Ironsworn, Objetivo do Personagem | Fugir 46–48, Viajar 91–92 | 46–47 e 90–92, com as linhas entre elas um número abaixo |
