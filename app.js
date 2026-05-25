const TRECHO_FALLBACK = {
  rodovia: "Rodovia dos Bandeirantes - Trecho Motiva",
  ultima_atualizacao: "2026-05-25T14:30:00Z",
  pontos_monitoramento: [
    { id: 1, nome: "Trecho KM 45", latitude: -23.135, longitude: -46.892, temperatura: 31, umidade: 40, vento_kmh: 18, chuva_mm: 0, indice_vegetacao: "SECA", risco: "MÉDIO" },
    { id: 2, nome: "Trecho KM 52", latitude: -23.148, longitude: -46.905, temperatura: 28, umidade: 65, vento_kmh: 12, chuva_mm: 3, indice_vegetacao: "NORMAL", risco: "BAIXO" },
    { id: 3, nome: "Trecho KM 60", latitude: -23.162, longitude: -46.918, temperatura: 33, umidade: 35, vento_kmh: 25, chuva_mm: 0, indice_vegetacao: "SECA", risco: "ALTO" },
    { id: 4, nome: "Trecho KM 68", latitude: -23.177, longitude: -46.934, temperatura: 26, umidade: 72, vento_kmh: 10, chuva_mm: 5, indice_vegetacao: "ÚMIDA", risco: "BAIXO" },
    { id: 5, nome: "Trecho KM 75", latitude: -23.193, longitude: -46.948, temperatura: 34, umidade: 30, vento_kmh: 29, chuva_mm: 0, indice_vegetacao: "MUITO SECA", risco: "CRÍTICO" },
    { id: 6, nome: "Trecho KM 83", latitude: -23.208, longitude: -46.961, temperatura: 27, umidade: 61, vento_kmh: 15, chuva_mm: 1, indice_vegetacao: "NORMAL", risco: "BAIXO" },
    { id: 7, nome: "Trecho KM 90", latitude: -23.223, longitude: -46.978, temperatura: 32, umidade: 38, vento_kmh: 20, chuva_mm: 0, indice_vegetacao: "SECA", risco: "ALTO" },
    { id: 8, nome: "Trecho KM 98", latitude: -23.24, longitude: -46.992, temperatura: 25, umidade: 75, vento_kmh: 8, chuva_mm: 6, indice_vegetacao: "ÚMIDA", risco: "BAIXO" },
    { id: 9, nome: "Trecho KM 105", latitude: -23.255, longitude: -47.008, temperatura: 30, umidade: 45, vento_kmh: 17, chuva_mm: 0, indice_vegetacao: "NORMAL", risco: "MÉDIO" },
    { id: 10, nome: "Trecho KM 112", latitude: -23.271, longitude: -47.024, temperatura: 35, umidade: 28, vento_kmh: 32, chuva_mm: 0, indice_vegetacao: "MUITO SECA", risco: "CRÍTICO" },
  ],
};

const RISK_STYLES = {
  BAIXO: { background: "rgba(52, 211, 153, 0.16)", color: "#0f5132", border: "rgba(52, 211, 153, 0.45)" },
  MÉDIO: { background: "rgba(251, 191, 36, 0.16)", color: "#8b5a00", border: "rgba(251, 191, 36, 0.45)" },
  ALTO: { background: "rgba(249, 115, 22, 0.16)", color: "#9a3412", border: "rgba(249, 115, 22, 0.45)" },
  CRÍTICO: { background: "rgba(239, 68, 68, 0.16)", color: "#991b1b", border: "rgba(239, 68, 68, 0.45)" },
};

const RISK_WEIGHT = { BAIXO: 1, MÉDIO: 2, ALTO: 3, CRÍTICO: 4 };

const elements = {
  title: document.querySelector(".hero h1"),
  lead: document.querySelector(".lead"),
  pointsCount: document.getElementById("pointsCount"),
  statusLabel: document.getElementById("statusLabel"),
  statusDetail: document.getElementById("statusDetail"),
  sourcePill: document.getElementById("sourcePill"),
  pointList: document.getElementById("pointList"),
  template: document.getElementById("pointCardTemplate"),
  statCards: Array.from(document.querySelectorAll(".stats-grid .stat")),
  summaryCards: Array.from(document.querySelectorAll(".summary-card")),
};

const appState = {
  map: null,
  markers: [],
};

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function formatNumber(value, digits = 1) {
  return Number(value).toFixed(digits);
}

function normalizeTrecho(data) {
  const points = Array.isArray(data?.pontos_monitoramento) ? data.pontos_monitoramento : [];

  return {
    road: data?.rodovia ?? "Trecho Motiva",
    updatedAt: data?.ultima_atualizacao ?? null,
    points: points.map((point) => ({
      id: point.id,
      name: point.nome,
      lat: Number(point.latitude),
      lon: Number(point.longitude),
      temperature: Number(point.temperatura),
      humidity: Number(point.umidade),
      windKmh: Number(point.vento_kmh),
      rainMm: Number(point.chuva_mm),
      vegetationIndex: point.indice_vegetacao,
      risk: point.risco,
    })),
  };
}

async function loadTrechoData() {
  try {
    const response = await fetch("./trecho.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return normalizeTrecho(await response.json());
  } catch (error) {
    console.warn("Usando fallback local de trecho.json", error);
    return normalizeTrecho(TRECHO_FALLBACK);
  }
}

function riskLabel(risk) {
  return { BAIXO: "Baixo", MÉDIO: "Médio", ALTO: "Alto", CRÍTICO: "Crítico" }[risk] ?? risk;
}

function pickWorstPoint(points) {
  return [...points].sort((left, right) => (RISK_WEIGHT[right.risk] ?? 0) - (RISK_WEIGHT[left.risk] ?? 0))[0] ?? null;
}

function createMap(points) {
  const center = points.reduce(
    (accumulator, point) => ({
      lat: accumulator.lat + point.lat / points.length,
      lon: accumulator.lon + point.lon / points.length,
    }),
    { lat: 0, lon: 0 }
  );

  appState.map = L.map("map", { scrollWheelZoom: false, zoomControl: true }).setView([center.lat, center.lon], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(appState.map);
}

function clearMarkers() {
  for (const marker of appState.markers) {
    marker.remove();
  }
  appState.markers = [];
}

function renderCard(point) {
  const fragment = elements.template.content.cloneNode(true);
  const badge = fragment.querySelector(".risk-badge");
  const style = RISK_STYLES[point.risk] ?? RISK_STYLES.BAIXO;

  fragment.querySelector(".point-name").textContent = point.name;
  fragment.querySelector(".point-road").textContent = `${point.vegetationIndex} | ${riskLabel(point.risk)} risco`;
  fragment.querySelector(".point-coords").textContent = `Latitude ${point.lat.toFixed(3)} | Longitude ${point.lon.toFixed(3)}`;
  fragment.querySelector(".weather-temp").textContent = `${formatNumber(point.temperature)} °C`;
  fragment.querySelector(".weather-humidity").textContent = `${Math.round(point.humidity)}%`;
  fragment.querySelector(".weather-wind").textContent = `${formatNumber(point.windKmh)} km/h`;
  fragment.querySelector(".weather-rain").textContent = `${formatNumber(point.rainMm)} mm`;
  fragment.querySelector(".weather-description").textContent = `Vegetação: ${point.vegetationIndex}. Risco operacional: ${riskLabel(point.risk)}.`;

  badge.textContent = `${riskLabel(point.risk)} risco`;
  badge.style.background = style.background;
  badge.style.color = style.color;
  badge.style.border = `1px solid ${style.border}`;

  return fragment;
}

function createMarker(point) {
  const style = RISK_STYLES[point.risk] ?? RISK_STYLES.BAIXO;
  const marker = L.circleMarker([point.lat, point.lon], {
    radius: 8,
    color: style.color,
    weight: 2,
    fillColor: style.color,
    fillOpacity: 0.92,
  }).addTo(appState.map);

  marker.bindPopup(`
    <strong>${point.name}</strong><br />
    ${point.vegetationIndex} | ${riskLabel(point.risk)} risco<br />
    ${formatNumber(point.temperature)} °C | ${Math.round(point.humidity)}% UR<br />
    ${formatNumber(point.windKmh)} km/h | ${formatNumber(point.rainMm)} mm
  `);

  return marker;
}

function fitMap(points) {
  if (!points.length) {
    return;
  }

  if (points.length === 1) {
    appState.map.setView([points[0].lat, points[0].lon], 12);
    return;
  }

  appState.map.fitBounds(L.latLngBounds(points.map((point) => [point.lat, point.lon])).pad(0.18));
}

function updateStats(data) {
  const averageTemperature = data.points.reduce((sum, point) => sum + point.temperature, 0) / data.points.length;
  const worstPoint = pickWorstPoint(data.points);

  elements.pointsCount.textContent = String(data.points.length);
  elements.statusLabel.textContent = worstPoint ? `${riskLabel(worstPoint.risk)} risco` : "Sem dados";
  elements.statusDetail.textContent = worstPoint
    ? `${worstPoint.name}: ${worstPoint.vegetationIndex}, ${formatNumber(worstPoint.temperature)} °C, ${Math.round(worstPoint.humidity)}% UR.`
    : "Nenhum ponto disponível para análise.";
  elements.sourcePill.textContent = `trecho.json | ${formatDate(data.updatedAt)}`;

  if (elements.summaryCards[0]) {
    elements.summaryCards[0].querySelector("strong").textContent = String(data.points.length);
    elements.summaryCards[0].querySelector("small").textContent = "10 pontos no trecho";
  }

  if (elements.summaryCards[1]) {
    elements.summaryCards[1].querySelector("strong").textContent = `${formatNumber(averageTemperature)} °C`;
    elements.summaryCards[1].querySelector("small").textContent = "temperatura média do trecho";
  }

  if (elements.summaryCards[2]) {
    elements.summaryCards[2].querySelector("strong").textContent = data.road;
    elements.summaryCards[2].querySelector("small").textContent = `Atualizado em ${formatDate(data.updatedAt)}`;
  }

  if (elements.statCards[0]) {
    elements.statCards[0].querySelector("span").textContent = "Fonte de dados";
    elements.statCards[0].querySelector("strong").textContent = "trecho.json";
    elements.statCards[0].querySelector("p").textContent = "Coordenadas, temperatura, umidade, vento, chuva e risco do trecho.";
  }

  if (elements.statCards[1]) {
    elements.statCards[1].querySelector("span").textContent = "Leitura ambiental";
    elements.statCards[1].querySelector("strong").textContent = "Índice de vegetação";
    elements.statCards[1].querySelector("p").textContent = "Classificação visual do estado da vegetação em cada ponto monitorado.";
  }

  if (elements.statCards[2]) {
    elements.statCards[2].querySelector("span").textContent = "Critério de alerta";
    elements.statCards[2].querySelector("strong").textContent = "Risco operacional";
    elements.statCards[2].querySelector("p").textContent = "Classificação por BAIXO, MÉDIO, ALTO e CRÍTICO para o trecho.";
  }
}

function updateHero(data) {
  elements.title.textContent = `Monitoramento do ${data.road}`;
  elements.lead.textContent = `Dashboard com 10 pontos do arquivo trecho.json, exibindo temperatura, umidade, vento, chuva, índice de vegetação e risco.`;
}

function renderDashboard(data) {
  updateHero(data);
  updateStats(data);

  elements.pointList.innerHTML = "";
  clearMarkers();

  for (const point of data.points) {
    elements.pointList.appendChild(renderCard(point));
    appState.markers.push(createMarker(point));
  }

  fitMap(data.points);
}

async function bootstrap() {
  const data = await loadTrechoData();
  createMap(data.points);
  renderDashboard(data);
}

bootstrap().catch((error) => {
  console.error(error);
  elements.pointList.innerHTML = '<div class="error-state">Não foi possível carregar os dados do trecho.</div>';
});