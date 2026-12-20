# PG Estratégia — meta de 150 jogos independentes

## Estado local auditado em 30/10/2026

- **22 candidatos a jogos independentes** registrados em `public/estrategia/independentes/`, validados pela contagem estrita de `scripts/pg-estrategia-registry.test.mjs`.
- **128 motores distintos ainda faltam** para alcançar a meta de 150. Os **150 desafios de campanha** usam seis famílias de regras, por isso não entram na contagem.
- Os **47 atalhos de estratégia** do PG-Arcade são jogos herdados. Não considerá-los motores novos sem auditoria individual.
- **22º candidato: Espelhos de Sinal**, puzzle ótico com traçado real de feixes, duas modalidades (uma e duas rotas), três níveis, giro de refletores, dicas, vitória/derrota, pausa/desfazer, recordes e ajuda PG Bot local. Motor e PWA independentes, sem confundir as fases da campanha com jogos próprios.
- **21º candidato: Linha de Contenção**, simulação de incêndios em grade com propagação por turnos, fumaça acumulada, extinção, construção de barreiras, água limitada, dois objetivos e três dificuldades. Inclui pausa, desfazer, recordes locais, ajuda contextual do PG Bot, interface touch/teclado e PWA isolado. Não é uma nova fase de Zonas de Irrigação ou de Guardiões dos Biomas.
- **20º candidato: Central de Resgates**, jogo de despacho e priorização sob prazos, duração e tempo limitado. Motor determinístico com duas metas, três dificuldades, otimizador de dicas, vitória/derrota, pausa/desfazer, toque/teclado, recordes locais e PWA isolado. Não é uma missão da campanha nem outro jogo de rotas.
- **19º candidato: Rede de Frequências**, jogo de coloração de grafos com canais incompatíveis em estações conectadas, dois modos, três dificuldades, dicas solucionáveis, toque/teclado, vitória/derrota, pausa, desfazer, recordes locais, PG Bot e PWA isolado.
- **18º candidato: Guardiões dos Biomas**, uma simulação ecológica com previsão climática, três regiões, suprimentos, proteções, restauração, dois objetivos, três dificuldades, vitória, derrota, pausa, desfazer, melhor resultado local e ajuda PG Bot sem rede.
- Este candidato roda em microsite independente `public/estrategia/independentes/guardioes-biomas/`, com service worker isolado, evitando aumentar o pacote inicial de jogos do Arcade. Verificar sempre o orçamento via `npm run check:bundle`.
- Aceite automatizado inclui testes unitários, teste de registro/isolamento de SW e Playwright em 320/390 px. A publicação GitHub Pages, Android físico e todos os gates de CI são aceites independentes; **não presumir que a produção esteja atualizada**.

### Histórico de lotes iniciais

Os itens abaixo documentam lotes anteriores e podem mencionar apenas quatro candidatos ou PRs empilhadas; **a contagem atual é a informada acima**, não a dos lotes históricos.

## Contagem verificável

**Meta:** 150 títulos estratégicos completos, distintos por motor de regras, não por mapa, capa, dificuldade ou missão.

**Implementado nos primeiros lotes (ainda sujeito à PR/CI):**
- **Frota Oculta** (`frota-oculta`): dedução naval num tabuleiro 6×6, frota inimiga variável, sonar por linhas, base com vida, reparo, ataques rivais, três dificuldades e vitória/derrota.
- **Hex Conexão** (`hex-conexao`): jogo de conexão hexagonal 7×7, um jogador contra IA com três modos de dificuldade, condição de vitória norte–sul e derrota leste–oeste, sem reocupação de casas.
- **Patrulha Tática** (`patrulha-tatica`): motor independente de tática em grade 5×5, dois objetivos (combate/extração), IA adversária, munição, cobertura, kits médicos, 3 dificuldades e vitória/derrota. Esta PR depende da #215.
- **Cartas de Cerco** (`cartas-de-cerco`): baralho com cartas de ataque, fortificação, curas, geração de energia e compra, reembaralhamento, ataques rivais, três dificuldades e vitória/derrota.

**Títulos independentes novos implementados nas PRs empilhadas:** 4 (2 na #213, Hex na #215 e Patrulha nesta PR), ainda sujeitos a validação integral e merge.  
**Títulos já classificados como Estratégia no PG Arcade:** 47 links herdados; preservados, mas requerem auditoria individual para garantir que todos satisfaçam o novo padrão de motor independente.  
**150 missões da campanha:** permanecem em seis regras compartilhadas; **não contam como 150 títulos independentes**.

## Regra de aceite para contar cada jogo

1. ID estável e motor próprio, não uma cópia superficial de outro título.
2. Desafio verificável: ações relevantes, regras, recursos ou adversário e condições de vitória **e** derrota.
3. Interface jogável com mouse, teclado e toque em 320 e 390px; controles com área de toque ≥44px, foco visível, sem overflow.
4. Dificuldades ou modos documentados com mudança concreta de regras ou orçamento; reinício e resultado coerentes.
5. Testes unitários de estados, ações inválidas, vitória, derrota, determinismo, controles e isolamento offline; E2E Chromium/Firefox/WebKit.
6. Código modular, cache PWA isolado e respeito ao orçamento de bundle inicial do Arcade (<400 KiB raw, <120 KiB gzip).
7. Nenhuma cobrança, conta, API externa obrigatória ou dados pessoais; melhor recorde apenas no navegador.

## Organização do catálogo até 150 títulos

Separar jogos em lotes pequenos, idealmente 2–5 por PR, até concluir 150 títulos que passem por auditoria individual. Áreas: tabuleiros competitivos, tática por turnos, defesa de torres, gestão urbana, economia, estratégia em tempo real simplificada, naval, cartas, sobrevivência e cooperação local. Missões, skins ou níveis extras ampliam um jogo, mas não aumentam a contagem de títulos.

## Dependências e publicação

Este lote é uma PR empilhada sobre a PR #211 do microsite (a #212 implementa retomada das missões de campanha separadamente). Integrar primeiro o microsite e resolver conflito da camada de retomada se necessário. Exigir `quality`, 12 shards E2E, `validate`, CodeQL e deploy GitHub Pages da `main`. Android físico e HTTP 200 externo são aceites independentes após publicação.

`public/estrategia/independentes/` permanece isolado do service worker da campanha e do Arcade, possuindo PWA e manifest próprios. Não afirmar publicação externa antes de evidência real.
