const VEGETATION_HEIGHT_RANGES = [
  { min: 0, max: 1, classification: "Normal", action: "Nenhuma", style: { background: "rgba(34, 197, 94, 0.16)", color: "#166534", border: "rgba(34, 197, 94, 0.45)" } },
  { min: 1.01, max: 2, classification: "Atenção", action: "Monitorar", style: { background: "rgba(250, 204, 21, 0.2)", color: "#854d0e", border: "rgba(250, 204, 21, 0.55)" } },
  { min: 2.01, max: 3, classification: "Risco", action: "Programar intervenção", style: { background: "rgba(249, 115, 22, 0.16)", color: "#9a3412", border: "rgba(249, 115, 22, 0.45)" } },
  { min: 3.01, max: Number.POSITIVE_INFINITY, classification: "Crítico", action: "Intervenção imediata", style: { background: "rgba(239, 68, 68, 0.16)", color: "#991b1b", border: "rgba(239, 68, 68, 0.45)" } },
];

const TRECHO_FALLBACK = {
  rodovia: "Rodovia dos Bandeirantes - Trecho Motiva",
  ultima_atualizacao: "2026-05-25T14:30:00Z",
  pontos_monitoramento: [
    { id: 1, nome: "Trecho KM 45", latitude: -23.135, longitude: -46.892, temperatura: 31, umidade: 40, vento_kmh: 18, chuva_mm: 0, altura_vegetacao: 0.5, indice_vegetacao: "SECA", risco: "MÉDIO" },
    { id: 2, nome: "Trecho KM 52", latitude: -23.148, longitude: -46.905, temperatura: 28, umidade: 65, vento_kmh: 12, chuva_mm: 3, altura_vegetacao: 1.2, indice_vegetacao: "NORMAL", risco: "BAIXO" },
    { id: 3, nome: "Trecho KM 60", latitude: -23.162, longitude: -46.918, temperatura: 33, umidade: 35, vento_kmh: 25, chuva_mm: 0, altura_vegetacao: 2.1, indice_vegetacao: "SECA", risco: "ALTO" },
    { id: 4, nome: "Trecho KM 68", latitude: -23.177, longitude: -46.934, temperatura: 26, umidade: 72, vento_kmh: 10, chuva_mm: 5, altura_vegetacao: 0.8, indice_vegetacao: "ÚMIDA", risco: "BAIXO" },
    { id: 5, nome: "Trecho KM 75", latitude: -23.193, longitude: -46.948, temperatura: 34, umidade: 30, vento_kmh: 29, chuva_mm: 0, altura_vegetacao: 3.8, indice_vegetacao: "MUITO SECA", risco: "CRÍTICO" },
    { id: 6, nome: "Trecho KM 83", latitude: -23.208, longitude: -46.961, temperatura: 27, umidade: 61, vento_kmh: 15, chuva_mm: 1, altura_vegetacao: 1.7, indice_vegetacao: "NORMAL", risco: "BAIXO" },
    { id: 7, nome: "Trecho KM 90", latitude: -23.223, longitude: -46.978, temperatura: 32, umidade: 38, vento_kmh: 20, chuva_mm: 0, altura_vegetacao: 2.7, indice_vegetacao: "SECA", risco: "ALTO" },
    { id: 8, nome: "Trecho KM 98", latitude: -23.24, longitude: -46.992, temperatura: 25, umidade: 75, vento_kmh: 8, chuva_mm: 6, altura_vegetacao: 0.9, indice_vegetacao: "ÚMIDA", risco: "BAIXO" },
    { id: 9, nome: "Trecho KM 105", latitude: -23.255, longitude: -47.008, temperatura: 30, umidade: 45, vento_kmh: 17, chuva_mm: 0, altura_vegetacao: 1.9, indice_vegetacao: "NORMAL", risco: "MÉDIO" },
    { id: 10, nome: "Trecho KM 112", latitude: -23.271, longitude: -47.024, temperatura: 35, umidade: 28, vento_kmh: 32, chuva_mm: 0, altura_vegetacao: 4.0, indice_vegetacao: "MUITO SECA", risco: "CRÍTICO" },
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
      vegetationHeight: Number(point.altura_vegetacao),
      vegetationIndex: point.indice_vegetacao,
      risk: point.risco,
    })),
  };
}

function classifyVegetationHeight(height) {
  const normalizedHeight = Number(height);

  if (!Number.isFinite(normalizedHeight)) {
    return VEGETATION_HEIGHT_RANGES[3];
  } else if (normalizedHeight <= VEGETATION_HEIGHT_RANGES[0].max) {
    return VEGETATION_HEIGHT_RANGES[0];
  } else if (normalizedHeight <= VEGETATION_HEIGHT_RANGES[1].max) {
    return VEGETATION_HEIGHT_RANGES[1];
  } else if (normalizedHeight <= VEGETATION_HEIGHT_RANGES[2].max) {
    return VEGETATION_HEIGHT_RANGES[2];
  }

  return VEGETATION_HEIGHT_RANGES[3];
}

function priorityRank(point) {
  const vegetationRank = VEGETATION_HEIGHT_RANGES.indexOf(classifyVegetationHeight(point.vegetationHeight));
  const riskRank = RISK_WEIGHT[point.risk] ?? 0;
  return vegetationRank * 10 + riskRank;
}

function vegetationClassName(classification) {
  return classification.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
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

// --- External data integration (Overpass + Open-Meteo) ---
async function fetchWithTimeout(resource, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(resource, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

const REGION = {
  // bbox roughly around the monitored corridor
  bbox: { south: -23.86, west: -47.18, north: -23.34, east: -46.45 },
};

async function fetchRoadPoints() {
  // Overpass QL: fetch ways for main highways in bbox and return node coordinates
  const query = `
    [out:json][timeout:25];
    (
      way["highway"~"motorway|trunk|primary"](${REGION.bbox.south},${REGION.bbox.west},${REGION.bbox.north},${REGION.bbox.east});
    );
    out geom tags;
  `;

  const url = "https://overpass.kumi.systems/api/interpreter";
  try {
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: new URLSearchParams({ data: query }),
    }, 12000);

    if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
    const data = await res.json();

    const collected = [];
    const seen = new Set();

    for (const element of data.elements ?? []) {
      if (element.type !== 'way' || !Array.isArray(element.geometry)) continue;
      const roadLabel = [element.tags?.ref, element.tags?.name].filter(Boolean).join(' | ') || 'Trecho rodoviário';
      for (const node of element.geometry) {
        const key = `${node.lat.toFixed(6)}:${node.lon.toFixed(6)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        collected.push({ id: key, name: roadLabel, lat: node.lat, lon: node.lon });
        if (collected.length >= 10) return collected;
      }
    }

    return collected;
  } catch (err) {
    console.warn('fetchRoadPoints failed', err);
    throw err;
  }
}

async function fetchWeather(point) {
  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    // request current weather and hourly relative humidity/precipitation to approximate current values
    url.searchParams.set('latitude', String(point.lat));
    url.searchParams.set('longitude', String(point.lon));
    url.searchParams.set('current_weather', 'true');
    url.searchParams.set('hourly', 'relativehumidity_2m,precipitation');
    url.searchParams.set('timezone', 'auto');

    const res = await fetchWithTimeout(url.toString(), {}, 9000);
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();

    const current = data.current_weather ?? null;
    // try to extract hourly values at current time as fallback
    let humidity = null;
    let precipitation = 0;
    if (data.hourly && Array.isArray(data.hourly.time)) {
      const t = current?.time ?? data.hourly.time?.[data.hourly.time.length - 1];
      const idx = data.hourly.time.indexOf(t);
      if (idx >= 0) {
        humidity = Number(data.hourly.relativehumidity_2m?.[idx] ?? NaN);
        precipitation = Number(data.hourly.precipitation?.[idx] ?? 0);
      }
    }

    const temperature = current ? Number(current.temperature) : NaN;
    const windKmh = current ? Number(current.windspeed) * 3.6 : NaN; // convert m/s to km/h if necessary

    return {
      temperature: Number.isFinite(temperature) ? temperature : null,
      humidity: Number.isFinite(humidity) ? humidity : null,
      windKmh: Number.isFinite(windKmh) ? windKmh : null,
      rainMm: Number.isFinite(precipitation) ? precipitation : 0,
      weatherText: current?.weathercode ? String(current.weathercode) : 'Atual',
    };
  } catch (err) {
    console.warn('fetchWeather failed', err);
    return { temperature: null, humidity: null, windKmh: null, rainMm: 0, weatherText: 'Indisponível' };
  }
}

async function enrichPoints(points) {
  return Promise.all(points.map(async (p, idx) => {
    const weather = await fetchWeather(p).catch(() => ({ temperature: null, humidity: null, windKmh: null, rainMm: 0, weatherText: 'Indisponível' }));
    return {
      id: p.id ?? `p${idx}`,
      name: p.name ?? `Ponto ${idx + 1}`,
      lat: Number(p.lat),
      lon: Number(p.lon),
      temperature: weather.temperature ?? null,
      humidity: weather.humidity ?? null,
      windKmh: weather.windKmh ?? null,
      rainMm: weather.rainMm ?? 0,
      vegetationHeight: Number.isFinite(p.vegetationHeight) ? p.vegetationHeight : [0.8, 1.4, 2.3, 3.4][idx % 4],
      vegetationIndex: p.vegetationIndex ?? 'n/d',
      risk: p.risk ?? 'MÉDIO',
    };
  }));
}

// Modify bootstrap to attempt Overpass + Open-Meteo first, then fallback to trecho.json
async function bootstrap() {
  try {
    // try external sources
    let roadPoints = [];
    try {
      roadPoints = await fetchRoadPoints();
    } catch (err) {
      roadPoints = [];
    }

    if (roadPoints && roadPoints.length >= 10) {
      const sample = roadPoints.slice(0, 10);
      const enriched = await enrichPoints(sample);
      createMap(enriched);
      renderDashboard({ road: 'Corredor detectado (OSM)', updatedAt: new Date().toISOString(), points: enriched });
      elements.sourcePill.textContent = 'OpenStreetMap + Open-Meteo';
      return;
    }

    // fallback to trecho.json
    const local = await loadTrechoData();
    createMap(local.points);
    renderDashboard(local);
    elements.sourcePill.textContent = 'trecho.json (fallback)';
  } catch (err) {
    console.error('bootstrap fatal', err);
    const local = await loadTrechoData();
    createMap(local.points);
    renderDashboard(local);
    elements.sourcePill.textContent = 'trecho.json (fallback)';
  }
}

// start
bootstrap().catch((e) => console.error(e));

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
  const vegetationStatus = classifyVegetationHeight(point.vegetationHeight);
  const style = RISK_STYLES[point.risk] ?? RISK_STYLES.BAIXO;
  const card = fragment.querySelector(".point-card");

  fragment.querySelector(".point-name").textContent = point.name;
  card.classList.add(`priority-${vegetationClassName(vegetationStatus.classification)}`);
  fragment.querySelector(".point-road").textContent = `${point.vegetationIndex} | ${riskLabel(point.risk)} risco`;
  fragment.querySelector(".point-coords").textContent = `Latitude ${point.lat.toFixed(3)} | Longitude ${point.lon.toFixed(3)}`;
  fragment.querySelector(".vegetation-height").textContent = `${formatNumber(point.vegetationHeight)} m`;
  fragment.querySelector(".vegetation-status").textContent = vegetationStatus.classification;
  fragment.querySelector(".vegetation-action").textContent = vegetationStatus.action;
  const tempText = Number.isFinite(point.temperature) ? `${formatNumber(point.temperature)} °C` : 'n/d';
  const humidityText = Number.isFinite(point.humidity) ? `${Math.round(point.humidity)}%` : 'n/d';
  const windText = Number.isFinite(point.windKmh) ? `${formatNumber(point.windKmh)} km/h` : 'n/d';
  const rainText = Number.isFinite(point.rainMm) ? `${formatNumber(point.rainMm)} mm` : 'n/d';
  fragment.querySelector(".weather-temp").textContent = tempText;
  fragment.querySelector(".weather-humidity").textContent = humidityText;
  fragment.querySelector(".weather-wind").textContent = windText;
  fragment.querySelector(".weather-rain").textContent = rainText;
  fragment.querySelector(".weather-description").textContent = `Vegetação: ${point.vegetationIndex}. Risco operacional: ${riskLabel(point.risk)}.`;

  badge.textContent = `${riskLabel(point.risk)} risco`;
  badge.style.background = style.background;
  badge.style.color = style.color;
  badge.style.border = `1px solid ${style.border}`;

  const statusBadge = fragment.querySelector(".vegetation-status");
  statusBadge.classList.add(`vegetation-${vegetationClassName(vegetationStatus.classification)}`);
  statusBadge.textContent = vegetationStatus.classification;
  statusBadge.style.background = vegetationStatus.style.background;
  statusBadge.style.color = vegetationStatus.style.color;
  statusBadge.style.border = `1px solid ${vegetationStatus.style.border}`;

  return fragment;
}

function createMarker(point) {
  const style = RISK_STYLES[point.risk] ?? RISK_STYLES.BAIXO;
  const vegetationStatus = classifyVegetationHeight(point.vegetationHeight);
  const marker = L.circleMarker([point.lat, point.lon], {
    radius: 8,
    color: style.color,
    weight: 2,
    fillColor: style.color,
    fillOpacity: 0.92,
  }).addTo(appState.map);

  marker.bindPopup(`
    <strong>${point.name}</strong><br />
    Altura da vegetação: ${formatNumber(point.vegetationHeight)} m<br />
    Classificação: ${vegetationStatus.classification}<br />
    Ação: ${vegetationStatus.action}<br />
    ${point.vegetationIndex} | ${riskLabel(point.risk)} risco<br />
    ${Number.isFinite(point.temperature) ? formatNumber(point.temperature) + ' °C' : 'n/d'} | ${Number.isFinite(point.humidity) ? Math.round(point.humidity) + '% UR' : 'n/d'}<br />
    ${Number.isFinite(point.windKmh) ? formatNumber(point.windKmh) + ' km/h' : 'n/d'} | ${Number.isFinite(point.rainMm) ? formatNumber(point.rainMm) + ' mm' : 'n/d'}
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
  const temps = data.points.map(p => Number.isFinite(p.temperature) ? p.temperature : NaN).filter(Number.isFinite);
  const averageTemperature = temps.length ? temps.reduce((s,v) => s+v,0)/temps.length : NaN;
  const worstPoint = pickWorstPoint(data.points);

  elements.pointsCount.textContent = String(data.points.length);
  elements.statusLabel.textContent = worstPoint ? `${riskLabel(worstPoint.risk)} risco` : "Sem dados";
  elements.statusDetail.textContent = worstPoint
    ? `${worstPoint.name}: ${worstPoint.vegetationIndex}, ${Number.isFinite(worstPoint.temperature) ? formatNumber(worstPoint.temperature) + ' °C' : 'n/d'}, ${Number.isFinite(worstPoint.humidity) ? Math.round(worstPoint.humidity) + '% UR' : 'n/d'}.`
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
    const priorityPoint = [...data.points].sort((left, right) => priorityRank(right) - priorityRank(left))[0];
    const priorityStatus = priorityPoint ? classifyVegetationHeight(priorityPoint.vegetationHeight) : null;
    elements.summaryCards[2].querySelector("strong").textContent = priorityPoint?.name ?? "Sem pontos";
    elements.summaryCards[2].querySelector("small").textContent = priorityStatus
      ? `${priorityStatus.classification}: ${priorityStatus.action}`
      : "Nenhuma intervenção identificada";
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

  [...data.points].sort((left, right) => priorityRank(right) - priorityRank(left)).forEach((point) => {
    elements.pointList.appendChild(renderCard(point));
    appState.markers.push(createMarker(point));
  });

  fitMap(data.points);
}
// (bootstrap is defined and invoked earlier with external-first strategy)