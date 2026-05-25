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