# Dashboard Motiva - Monitoramento de Vegetação e Clima

Solução estática para a sprint, usando:

- OpenStreetMap / Overpass para obter pontos geográficos de trechos rodoviários
- Open-Meteo para obter as condições meteorológicas de cada ponto
- Leaflet para exibir os pontos em mapa

## Como executar

Como o projeto é puro HTML/CSS/JavaScript, basta servir a pasta por HTTP. No Windows, uma forma simples é:

```powershell
python -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador.

## Observação

O dashboard tenta consultar um corredor rodoviário no estado de São Paulo e, se a API pública de pontos não responder, usa um conjunto local de apoio para manter a apresentação funcional.

## Regras de prioridade

A altura da vegetação é classificada automaticamente em quatro faixas:

- Até 1 m: **Normal**, sem ação necessária
- De 1,01 m a 2 m: **Atenção**, monitorar
- De 2,01 m a 3 m: **Risco**, programar intervenção
- Acima de 3 m: **Crítico**, realizar intervenção imediata

Os pontos são ordenados do maior para o menor nível de prioridade. Em caso de empate na faixa de altura, o risco operacional informado no dado é usado como critério complementar.