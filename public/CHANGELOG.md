# Changelog

Todas as mudanças notáveis neste projeto serão documentadas aqui.

## [3.0.0] - 2026-12-22

### Tradução oficial

- Todas as tabelas de Ironsworn e Starforged usam agora o texto da edição brasileira da TriEditora, no lugar da tradução automática. Em português, cada número dá o resultado impresso na edição de dezembro de 2026. Três tabelas com probabilidades erradas no livro usam as originais.
- A segunda coluna de algumas tabelas, como a função de cada nave, passou a aparecer.
- Delve não tem edição brasileira: a tradução é própria e foi alinhada aos termos oficiais.

### Explorar um sítio

- Tela redesenhada: entrada ilustrada do sítio, painéis de progresso e de avanço, e o resultado de cada jogada com os dados do ícone.
- Todos os oráculos de Delve ao alcance ali mesmo. Os conjuntos rolam direto no diário da exploração.
- "Localizar seu Objetivo" mostra a pontuação de progresso contra os dados de desafio.
- Encerrar um sítio limpa o diário, e "Desfazer" traz tudo de volta.

### Movimentos

- Movimentos e Oráculos no mesmo app, cada um do seu lado. Um toque troca de lado e volta à última tela aberta.
- Todos os movimentos de Ironsworn, Delve e Starforged, por categoria, com busca nos dois idiomas e links entre eles.
- Cada categoria com a cor do livro e um ícone. No desktop, o movimento abre em um painel ao lado da lista.
- Movimentos favoritos: estrela na lista e no movimento. Os que já estavam no Pocket Moves, no mesmo navegador, vêm junto.
- Favoritos dos oráculos sempre à vista no início e na lateral.
- Ícone novo, com os 2d10 do oráculo. Os mesmos dados mostram o resultado das rolagens.
- App instalado: ícone próprio no iPhone, cabeçalho fora do relógio e atualização sozinha ao abrir.
- Link para o Meio-Orc no rodapé e nos ajustes.
- Links que dá para compartilhar: cada movimento e cada tabela tem endereço próprio e abre no jogo certo.
- Rolar a partir do movimento: toque no atributo, confira valor, adicionais e ímpeto, e a tela vai até o resultado que saiu. Movimentos de progresso e tabelas d100 também rolam ali.
- Queimar ímpeto quando ele melhora o resultado, e ímpeto negativo que anula o dado de ação.
- Rolagens de movimento entram no diário, com anotação, cópia e exportação. Valores salvos no Pocket Moves, no mesmo navegador, vêm junto.
- Rolagem livre, sem movimento, por um botão sempre à vista no topo do app.
- Os textos e o visual vêm do Pocket Moves. As faixas de Faça uma Descoberta e de Pagar o Preço foram corrigidas pelo livro.

### Rolagens

- Explorar as Profundezas limita a pontuação a 10, como manda o livro: um 10 no dado de desafio não é mais vencido.
- No celular, Consultar o Oráculo cabe em uma linha, com a chance de cada botão em destaque.
- Efeito de tela para falha, sucesso parcial e sucesso total nos movimentos, e para o sim e o não do oráculo. O fogo da forja toma a tela, acende e não firma, ou se apaga em cinza. Na duplicata, os dois dados se chocam no meio da tela. Dá para desligar em Ajustes.
- Som dos dados batendo na mesa e de cada resultado, da bigorna ao ferro quente na água. Vem desligado; ligue em Ajustes.
- Conjuntos com botões menores e todos do mesmo tamanho.
- Todos os links entre tabelas funcionam. Antes, os que levavam a um grupo de tabelas, a movimentos ou a regiões não faziam nada.
- Clicar em um link rola dentro do resultado que o citou.
- Movimentos e regiões abrem um cartão de leitura.
- "Role duas vezes" rola de fato as duas vezes.
- A região escolhida vale para todas as rolagens encadeadas.
- Os conjuntos combinam: a classe do planeta, o ambiente da criatura, o tipo de facção, a localização da ruína e o tema de localização definem as tabelas seguintes.
- O histórico fica salvo, acompanha a troca de idioma e pode ser desfeito depois de limpo.

### Dados, perguntas e diário

- Dados 3D com física: o número que cai na mesa é o que vale. Vêm desligados; ligue em Ajustes, onde também dá para escolher a cor e se eles aparecem ao rolar um conjunto. A cor escolhida no Pocket Moves, no mesmo navegador, vem junto.
- Consultar o Oráculo aceita a pergunta, que fica guardada com a resposta.
- Duplicata nas tabelas de sim e não avisa que é resultado extremo ou reviravolta e oferece Ação e Tema.
- Faísca de cena: personagem, lugar, ação, tema e complicação em uma jogada.
- Anotação em cada resultado e exportação do diário em Markdown.

### Interface

- Corrigido: com dados 3D, mudar o tamanho da janela ou girar o celular fazia toda rolagem dar o valor máximo até recarregar a página.
- Menu de Oráculos em peças, no estilo de Movimentos.
- Página de tabela mais compacta: voltar e compartilhar ficam na faixa ilustrada. Grupos pequenos, como os nomes de personagem, abrem ali mesmo; os outros mostram o que têm dentro.
- Visual novo inspirado nos livros, com faixa ilustrada e botões em relevo.
- Interface refeita para celular, tablet e desktop, sem janela por cima a cada rolagem.
- No celular, o resultado sobe do rodapé com o número, cada item do conjunto, os links e o botão de rolar de novo.
- Busca por nome ou por resultado, em português ou inglês, sem depender de acento.
- As linhas de cada tabela podem ser consultadas antes de rolar.
- Teclado: 1 a 5 consulta o oráculo, / busca, R rola de novo.

### Delve

- Sucesso total agora marca progresso e encontra uma oportunidade, como no livro. Antes pedia para escolher um dos dois.
- "Localizar seu Objetivo" foi incluído.
- A exploração em andamento é mantida ao atualizar. O histórico de rolagens da versão 2 não é importado.

---

## [2.1.0] - 2026-01-27

### ✨ Novos Recursos

#### Temas e Domínios Customizados do Delve
- **Sistema de extensão**: Adicione novos Site Themes e Site Domains customizados facilmente
- **Arquivos JSON externos**: Crie novos temas/domínios adicionando arquivos JSON em `src/data/customThemes/` e `src/data/customDomains/`
- **Carregamento automático**: Novos arquivos são carregados automaticamente sem necessidade de modificar o código
- **Templates práticos**: Templates JSON simples e diretos para facilitar a criação
- **Documentação completa**: READMEs em Português e Inglês com instruções detalhadas
- **Exemplos incluídos**: Arquivos de exemplo (`example-mystical.json`, `example-floating-island.json`) para referência

### 🎨 Melhorias de Interface

#### Sistema Delve
- **Persistência de histórico**: Histórico de rolagens do Delve agora é salvo no localStorage
- **Estado persistente**: Expedição ativa (tema, domínio, rank, progresso) é mantida entre sessões

### 🛠️ Mudanças Técnicas

- Novo hook: `useCustomDelveData` para carregar e mesclar dados customizados
- Nova estrutura: Diretórios `src/data/customThemes/` e `src/data/customDomains/`
- Templates: `theme-template.json` e `domain-template.json` para facilitar criação
- Documentação: READMEs atualizados com guias completos em PT/EN

---

## [2.0.0] - 2026-01-26

### ✨ Novos Recursos

#### Busca de Oráculos
- **Busca com suporte a traduções**: Encontre oráculos pesquisando em Português ou Inglês
- **Interface integrada**: Botão de busca no cabeçalho com barra expansível
- **Navegação rápida**: Clique nos resultados para navegar diretamente ao oráculo

#### Copiar Resultados
- **Copiar para área de transferência**: Botão de cópia nos resultados das rolagens
- **Feedback visual**: Ícone de confirmação após copiar
- **Formato limpo**: Texto formatado com timestamp e detalhes do oráculo

#### Exportar Histórico
- **Exportar como Markdown**: Baixe todo o histórico de rolagens em formato .md
- **Organização por data**: Histórico organizado com timestamps
- **Nome de arquivo automático**: Arquivo nomeado com data e hora da exportação

#### Atalhos de Teclado
- **Teclas 1-5**: Acesso rápido aos 5 oráculos mais usados (Ask the Oracle)
- **Indicadores visuais**: Números exibidos nos botões para facilitar o uso
- **Produtividade**: Role dados sem tirar as mãos do teclado

#### Atalhos para Oráculos
- **Botão de atalhos dedicado**: Novo botão no cabeçalho para oráculos frequentes
- **Geração rápida**: Action+Theme, Planetas, Naves, Câmaras dos Precursores, etc.
- **Multi-rolagem**: Rola automaticamente todos os sub-oráculos de uma vez
- **Traduções completas**: Nomes dos atalhos traduzidos para PT/EN

### 🎨 Melhorias de Interface

#### Temas Aprimorados
- **Botões com tema**: Todos os botões respeitam os temas Ironsworn/Starforged × Dark/Light
- **Busca temática**: Botão de busca e barra com cores específicas para cada tema
- **Consistência visual**: Gradientes e cores harmonizadas em toda a aplicação

#### Navegação
- **Botão Expandir/Recolher corrigido**: Agora funciona para todos os oráculos, não apenas atalhos
- **Limpeza de cache**: localStorage limpo de estados órfãos ao alternar temas
- **Chaves dinâmicas**: Sistema robusto para persistência de estado de expansão

#### Rodapé
- **Atribuição Datasworn**: Créditos aos dados originais
- **Link GitHub**: Acesso ao repositório do projeto
- **Design discreto**: Rodapé elegante sem poluir a interface

### 🌍 Traduções

#### Completude em Português
- **11 novas traduções**: Todos os assentamentos de planetas traduzidos
- **Planetas cobertos**: Desert, Furnace, Grave, Ice, Jovian, Jungle, Ocean, Rocky, Shattered, Tainted, Vital
- **Busca em PT/EN**: Sistema de busca funciona em ambos os idiomas

#### Novos Textos
- Traduções para: busca, copiar, exportar, favoritos, atalhos de teclado
- Interface 100% bilíngue

### 🐛 Correções

- **TypeScript**: Removidos imports não utilizados e parâmetros desnecessários
- **Build**: Processo de build otimizado e sem erros
- **Tema**: Botão de busca agora respeita corretamente todos os temas

### 🎯 Mudanças Técnicas

- Novo hook: `useCopyToClipboard`
- Novo hook: `useKeyboardShortcuts`
- Nova utilidade: `searchOracles` com suporte a traduções
- Novas funções: `formatLogAsText`, `formatLogsAsMarkdown`
- Tipo atualizado: `LogEntry` agora inclui `timestamp`

---

## [1.0.0] - 2025

### Lançamento Inicial

- Oracle interativo para Ironsworn e Starforged
- Sistema de temas (4 variações)
- Histórico de rolagens
- Navegação por categorias
- Suporte bilíngue PT/EN
- Interface responsiva
- Integração com dados @datasworn
