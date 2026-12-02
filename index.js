// Coordenadas iniciales (Ciudad de México / Corredor Tlalpan)
const INITIAL_COORDS = [19.4160, -99.1345];
const INITIAL_ZOOM = 15;

// Inicializar el mapa
const map = L.map("map", {
    zoomControl: false,
    attributionControl: false
}).setView(INITIAL_COORDS, INITIAL_ZOOM);

L.control.zoom({ position: 'topleft' }).addTo(map);

// -------------------------------------------------------------
// CAPAS BASE SEMITRANSPARENTES (OpenStreetMap Standard y Esri Satélite)
// -------------------------------------------------------------
const BASEMAP_OPACITY = 0.55;

const baseLayers = {
    light: L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        opacity: BASEMAP_OPACITY
    }),
    satellite: L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        opacity: BASEMAP_OPACITY
    })
};

baseLayers.light.addTo(map);

document.getElementById('basemap-select').addEventListener('change', function (e) {
    const selected = e.target.value;
    Object.values(baseLayers).forEach(layer => map.removeLayer(layer));
    if (baseLayers[selected]) baseLayers[selected].addTo(map);
});

// -------------------------------------------------------------
// NOTIFICACIONES TOAST
// -------------------------------------------------------------
function showLoadingToast(msg) {
    let toast = document.getElementById('loading-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'loading-toast';
        toast.style.cssText = `
            position: absolute;
            top: 25px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(105, 28, 50, 0.92);
            border: 1px solid #C5A059;
            color: white;
            padding: 10px 22px;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 500;
            z-index: 2000;
            box-shadow: 0 6px 16px rgba(0,0,0,0.25);
            display: flex;
            align-items: center;
            gap: 10px;
            backdrop-filter: blur(8px);
        `;
        document.body.appendChild(toast);
    }
    toast.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="color: #C5A059;"></i> ${msg}`;
    toast.style.display = 'flex';
}

function hideLoadingToast() {
    const toast = document.getElementById('loading-toast');
    if (toast) toast.style.display = 'none';
}

// -------------------------------------------------------------
// UTILIDADES DE SIMBOLOGÍA (COLORES METRO Y NOMBRES DE PNG)
// -------------------------------------------------------------
const COLORES_LINEAS_METRO = {
    "01": "#F04E98", "1": "#F04E98", "LÍNEA 1": "#F04E98", "LINEA 1": "#F04E98",
    "02": "#005EB8", "2": "#005EB8", "LÍNEA 2": "#005EB8", "LINEA 2": "#005EB8",
    "03": "#AF9800", "3": "#AF9800", "LÍNEA 3": "#AF9800", "LINEA 3": "#AF9800",
    "04": "#6BBBAE", "4": "#6BBBAE", "LÍNEA 4": "#6BBBAE", "LINEA 4": "#6BBBAE",
    "05": "#FFD100", "5": "#FFD100", "LÍNEA 5": "#FFD100", "LINEA 5": "#FFD100",
    "06": "#DA291C", "6": "#DA291C", "LÍNEA 6": "#DA291C", "LINEA 6": "#DA291C",
    "07": "#E87722", "7": "#E87722", "LÍNEA 7": "#E87722", "LINEA 7": "#E87722",
    "08": "#009A44", "8": "#009A44", "LÍNEA 8": "#009A44", "LINEA 8": "#009A44",
    "09": "#512D1E", "9": "#512D1E", "LÍNEA 9": "#512D1E", "LINEA 9": "#512D1E",
    "A":  "#981D97", "LÍNEA A": "#981D97", "LINEA A": "#981D97",
    "B":  "#B1B3B3", "LÍNEA B": "#B1B3B3", "LINEA B": "#B1B3B3",
    "12": "#B09A5B", "LÍNEA 12": "#B09A5B", "LINEA 12": "#B09A5B"
};

function getColorLineaMetro(props) {
    if (!props) return "#691C32";
    if (props.color_hex && props.color_hex.startsWith("#")) return props.color_hex;
    if (props.metro_cdmx_estilos_color_hex) return props.metro_cdmx_estilos_color_hex;

    const rawLinea = String(props.LINEA || props.linea || props.Linea || props.NOMBRE || "").toUpperCase().trim();
    if (COLORES_LINEAS_METRO[rawLinea]) return COLORES_LINEAS_METRO[rawLinea];

    const match = rawLinea.match(/(12|0?[1-9]|[AB])/);
    if (match && COLORES_LINEAS_METRO[match[1]]) {
        return COLORES_LINEAS_METRO[match[1]];
    }
    return "#691C32";
}

function normalizarNombreArchivo(nombre) {
    return String(nombre || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
}

// -------------------------------------------------------------
// ICONOS POR CATEGORÍA DE ELEMENTO EVALUADO (subtipo)
// -------------------------------------------------------------
const ICONOS_ELEMENTO_EVALUADO = {
    "banca": "fa-chair",
    "bicicleta fija": "fa-person-biking",
    "cine": "fa-film",
    "comedor": "fa-utensils",
    "elevador": "fa-elevator",
    "escalera": "fa-stairs",
    "escaleras": "fa-stairs",
    "infraestructura": "fa-building-columns",
    "mesa ping pong": "fa-table-tennis-paddle-ball",
    "metro chabacano": "fa-train-subway",
    "pantalla tactil": "fa-tablet-screen-button",
    "psicologo": "fa-brain",
    "sillon reclinable": "fa-couch"
};

function getSubtipoIconClass(subtipo) {
    const clave = String(subtipo || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

    if (ICONOS_ELEMENTO_EVALUADO[clave]) {
        return ICONOS_ELEMENTO_EVALUADO[clave];
    }
    if (clave.includes("metro")) return "fa-train-subway";
    if (clave.includes("escalera")) return "fa-stairs";
    if (clave.includes("sillon")) return "fa-couch";
    if (clave.includes("pantalla")) return "fa-tablet-screen-button";
    if (clave.includes("bici")) return "fa-person-biking";
    if (clave.includes("ping pong")) return "fa-table-tennis-paddle-ball";
    return "fa-universal-access";
}

// Estilo visual e icono según la condición de accesibilidad (estado)
function getEstadoStyle(estado) {
    const est = String(estado || "").toLowerCase().trim();
    if (est === "fuera de alcance") {
        return {
            color: "#d97706",
            bg: "#fef3c7",
            border: "#f59e0b",
            icon: '<i class="fa-solid fa-triangle-exclamation"></i>',
            label: "Fuera de alcance"
        };
    }
    if (est === "no funciona") {
        return {
            color: "#dc2626",
            bg: "#fee2e2",
            border: "#ef4444",
            icon: '<i class="fa-solid fa-circle-xmark"></i>',
            label: "No funciona"
        };
    }
    if (est === "funciona") {
        return {
            color: "#15803d",
            bg: "#dcfce7",
            border: "#22c55e",
            icon: '<i class="fa-solid fa-circle-check"></i>',
            label: "Funciona (Accesible)"
        };
    }
    return {
        color: "#0284c7",
        bg: "#e0f2fe",
        border: "#38bdf8",
        icon: '<i class="fa-solid fa-location-dot"></i>',
        label: "Punto de referencia"
    };
}

// Crea el marcador HTML personalizado (icono según subtipo + color según estado)
function createElementoDivIcon(props) {
    const estadoStyle = getEstadoStyle(props.estado);
    const faIconClass = getSubtipoIconClass(props.subtipo);

    return L.divIcon({
        className: 'custom-accessibility-marker',
        html: `
            <div style="
                width: 30px;
                height: 30px;
                border-radius: 50%;
                background-color: ${estadoStyle.color};
                border: 2.5px solid #ffffff;
                box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                font-size: 13px;
                cursor: pointer;
                transition: transform 0.15s ease;
            " onmouseover="this.style.transform='scale(1.18)'" onmouseout="this.style.transform='scale(1)'">
                <i class="fa-solid ${faIconClass}"></i>
            </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -16],
        tooltipAnchor: [0, -15]
    });
}

function buildAccessibilityPhotoPopup(props) {
    const nombreArchivo = props.nombre_fot || (props.ruta_compl ? props.ruta_compl.split(/[\\/]/).pop() : null);
    const tipo = props.tipo || "No especificado";
    const subtipo = props.subtipo || "Elemento urbano";
    const estadoInfo = getEstadoStyle(props.estado);
    const subtipoIcon = getSubtipoIconClass(props.subtipo);

    let html = `
        <div style="font-family: 'Inter', sans-serif; font-size: 0.82rem; line-height: 1.45; min-width: 240px; max-width: 270px; color: #1f2937;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
                <span style="font-weight: 700; color: #691C32; font-size: 0.86rem;">
                    <i class="fa-solid fa-universal-access"></i> Evaluación Espacial
                </span>
            </div>`;

    if (nombreArchivo) {
        const rutaRelativa = `./FOTOS/${encodeURIComponent(nombreArchivo.trim())}`;
        html += `
            <div style="margin-bottom: 10px; text-align: center;">
                <a href="${rutaRelativa}" target="_blank" title="Clic para ampliar fotografía">
                    <img src="${rutaRelativa}" 
                         alt="${subtipo}" 
                         style="width: 100%; max-height: 190px; object-fit: cover; border-radius: 8px; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.12);" 
                         onerror="this.parentElement.innerHTML='<span style=\\'color:#ef4444; font-size:0.75rem;\\'>Foto no disponible: ${nombreArchivo}</span>'">
                </a>
            </div>`;
    }

    html += `
            <div style="display: flex; flex-direction: column; gap: 5px;">
                <div>
                    <span style="color: #6b7280; font-size: 0.75rem; display: block;">Categoría de entorno:</span>
                    <strong style="color: #111827;">${tipo}</strong>
                </div>
                <div>
                    <span style="color: #6b7280; font-size: 0.75rem; display: block;">Elemento evaluado:</span>
                    <strong style="color: #111827;"><i class="fa-solid ${subtipoIcon}" style="color: #691C32; margin-right: 4px;"></i> ${subtipo}</strong>
                </div>
                <div style="margin-top: 2px;">
                    <span style="color: #6b7280; font-size: 0.75rem; display: block; margin-bottom: 3px;">Condición de accesibilidad:</span>
                    <span style="display: inline-flex; align-items: center; gap: 6px; background: ${estadoInfo.bg}; color: ${estadoInfo.color}; border: 1px solid ${estadoInfo.border}; font-weight: 700; font-size: 0.76rem; padding: 4px 11px; border-radius: 14px;">
                        ${estadoInfo.icon} ${estadoInfo.label}
                    </span>
                </div>
            </div>`;

    if (props.latitud && props.longitud) {
        html += `
            <div style="margin-top: 9px; padding-top: 6px; border-top: 1px dashed #e2e8f0; font-size: 0.7rem; color: #6b7280;">
                <i class="fa-solid fa-location-dot"></i> ${Number(props.latitud).toFixed(5)}, ${Number(props.longitud).toFixed(5)}
            </div>`;
    }

    html += `</div>`;
    return html;
}

function buildPopupHtml(props, tituloOpcional = null) {
    let html = '<div style="max-height: 240px; overflow-y: auto; font-size: 0.8rem; line-height: 1.4; min-width: 200px;">';
    if (tituloOpcional) {
        html += `<div style="font-weight: 700; color: #691C32; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 6px;">${tituloOpcional}</div>`;
    }
    for (const key in props) {
        const val = props[key];
        if (val === null || val === undefined || typeof val === 'object') continue;
        html += `<strong>${key}:</strong> ${val}<br>`;
    }
    html += '</div>';
    return html;
}

// -------------------------------------------------------------
// CARGADOR DE GEOJSON LOCALES Y CONTROL DE CAPAS
// -------------------------------------------------------------
const loadedGeoJsonLayers = {};

async function loadLocalGeoJson(url) {
    const resp = await fetch(url);
    if (!resp.ok) {
        throw new Error(`No se pudo cargar el archivo local: ${url} (HTTP ${resp.status})`);
    }
    return await resp.json();
}

function createStyledLayer(layerId, data) {
    if (layerId === 'chk-lineas-metro') {
        const metroRailwayGroup = L.layerGroup();

        const rielesExteriores = L.geoJSON(data, {
            style: function (feature) {
                return {
                    color: getColorLineaMetro(feature.properties),
                    weight: 6,
                    opacity: 0.95,
                    lineCap: 'butt'
                };
            }
        });

        const canalInterior = L.geoJSON(data, {
            style: function () {
                return {
                    color: '#ffffff',
                    weight: 2.5,
                    opacity: 0.95,
                    lineCap: 'butt'
                };
            }
        });

        const durmientes = L.geoJSON(data, {
            style: function (feature) {
                return {
                    color: getColorLineaMetro(feature.properties),
                    weight: 8,
                    opacity: 0.95,
                    dashArray: '2, 7',
                    lineCap: 'butt'
                };
            },
            onEachFeature: function (feature, layer) {
                const p = feature.properties || {};
                const nombreLinea = p.LINEA || p.NOMBRE || p.linea || "Línea del Metro";
                layer.bindTooltip(`Línea ${nombreLinea}`, { sticky: true });
                layer.bindPopup(buildPopupHtml(p, `STC Metro - Línea ${nombreLinea}`));
            }
        });

        metroRailwayGroup.addLayer(rielesExteriores);
        metroRailwayGroup.addLayer(canalInterior);
        metroRailwayGroup.addLayer(durmientes);

        return metroRailwayGroup;
    }

    if (layerId === 'chk-estaciones-metro') {
        return L.geoJSON(data, {
            pointToLayer: function (feature, latlng) {
                const p = feature.properties || {};
                const nombreEst = p.NOMBRE || p.estacion || p.nombre || "";
                const slug = normalizarNombreArchivo(nombreEst);
                const iconUrl = `./logos/estaciones/${slug}.png`;

                const customIcon = L.icon({
                    iconUrl: iconUrl,
                    iconSize: [26, 26],
                    iconAnchor: [13, 13],
                    popupAnchor: [0, -14],
                    className: 'metro-station-icon'
                });

                const marker = L.marker(latlng, { icon: customIcon });
                marker.on('add', function () {
                    const el = marker.getElement();
                    if (el) {
                        el.onerror = function () {
                            el.style.display = 'none';
                        };
                    }
                });
                return marker;
            },
            onEachFeature: function (feature, layer) {
                const p = feature.properties || {};
                const nombreEst = p.NOMBRE || p.estacion || "Estación";
                layer.bindTooltip(nombreEst, { direction: 'top', offset: [0, -10] });
                layer.bindPopup(buildPopupHtml(p, `Estación: ${nombreEst}`));
            }
        });
    }

    if (layerId === 'chk-segundo-piso') {
        return L.geoJSON(data, {
            style: function () {
                return {
                    stroke: false,
                    fillColor: '#e11d48',
                    fillOpacity: 0.55
                };
            },
            onEachFeature: function (feature, layer) {
                layer.bindTooltip("Segundo Piso", { sticky: true });
                layer.bindPopup(buildPopupHtml(feature.properties || {}, "Segundo Piso"));
            }
        });
    }

    // 4. REGISTRO FOTOGRÁFICO CON ICONOS POR ELEMENTO EVALUADO + CLUSTERS
    if (layerId === 'chk-foto-trabajo') {
        const clusterGroup = L.markerClusterGroup({
            chunkedLoading: true,
            maxClusterRadius: 28,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false
        });

        const geoLayer = L.geoJSON(data, {
            pointToLayer: function (feature, latlng) {
                const p = feature.properties || {};
                return L.marker(latlng, {
                    icon: createElementoDivIcon(p)
                });
            },
            onEachFeature: function (feature, layer) {
                const p = feature.properties || {};
                const tituloTooltip = p.subtipo ? `${p.subtipo}${p.estado ? ' — ' + p.estado : ''}` : "Registro Fotográfico";
                layer.bindTooltip(tituloTooltip, { direction: 'top' });
                layer.bindPopup(buildAccessibilityPhotoPopup(p), { maxWidth: 290 });
            }
        });

        clusterGroup.addLayer(geoLayer);
        return clusterGroup;
    }

    return L.geoJSON(data, {
        onEachFeature: (feature, layer) => layer.bindPopup(buildPopupHtml(feature.properties || {}))
    });
}

document.querySelectorAll('.layer-tree input[type="checkbox"]').forEach(checkbox => {
    checkbox.addEventListener('change', async function () {
        const layerId = this.id;
        const localUrl = this.getAttribute('data-url');

        if (this.checked) {
            try {
                showLoadingToast("Cargando capa...");

                if (loadedGeoJsonLayers[layerId]) {
                    loadedGeoJsonLayers[layerId].addTo(map);
                    hideLoadingToast();
                    return;
                }

                const data = await loadLocalGeoJson(localUrl);
                const layer = createStyledLayer(layerId, data);

                loadedGeoJsonLayers[layerId] = layer;
                layer.addTo(map);

                if (layer.getBounds && layer.getBounds().isValid()) {
                    map.fitBounds(layer.getBounds());
                }

                hideLoadingToast();
            } catch (error) {
                hideLoadingToast();
                console.error("Error al cargar GeoJSON local:", error);
                alert(`No se pudo cargar ${localUrl}. Verifica que los archivos existan en tu repositorio.`);
                this.checked = false;
            }
        } else {
            if (loadedGeoJsonLayers[layerId] && map.hasLayer(loadedGeoJsonLayers[layerId])) {
                map.removeLayer(loadedGeoJsonLayers[layerId]);
            }
        }
    });
});

document.getElementById('btn-global-clear').addEventListener('click', function () {
    if (confirm("¿Deseas apagar todas las capas activas y limpiar los dibujos?")) {
        Object.keys(loadedGeoJsonLayers).forEach(layerId => {
            if (map.hasLayer(loadedGeoJsonLayers[layerId])) {
                map.removeLayer(loadedGeoJsonLayers[layerId]);
            }
        });
        document.querySelectorAll('.layer-tree input[type="checkbox"]').forEach(chk => {
            chk.checked = false;
        });
        clearAllDrawnLayers(false);
        map.flyTo(INITIAL_COORDS, INITIAL_ZOOM);
    }
});

// -------------------------------------------------------------
// HERRAMIENTAS DE MEDICIÓN Y DIBUJO (Leaflet-Geoman)
// -------------------------------------------------------------
map.pm.addControls({
    position: 'topleft',
    drawCircleMarker: false,
    rotateMode: false,
    cutPolygon: false,
    drawPolyline: true,
    drawPolygon: true,
    drawRectangle: true,
    drawCircle: true,
    drawMarker: true,
    drawText: true,
    editMode: true,
    dragMode: false,
    removalMode: true
});

map.pm.setLang('es');

// -------------------------------------------------------------
// CONTROLES PERSONALIZADOS
// -------------------------------------------------------------
const CustomControls = L.Control.extend({
    options: { position: 'topleft' },
    onAdd: function () {
        const container = L.DomUtil.create('div', 'leaflet-bar');
        
        const btnReset = L.DomUtil.create('a', 'custom-map-btn', container);
        btnReset.innerHTML = '<i class="fa-solid fa-house"></i>';
        btnReset.title = "Vista Inicial";
        btnReset.onclick = function (e) {
            e.stopPropagation();
            map.flyTo(INITIAL_COORDS, INITIAL_ZOOM);
        };

        const btnLocate = L.DomUtil.create('a', 'custom-map-btn', container);
        btnLocate.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>';
        btnLocate.title = "Mi Ubicación";
        btnLocate.onclick = function (e) {
            e.stopPropagation();
            locateUser();
        };

        const btnExportKML = L.DomUtil.create('a', 'custom-map-btn custom-map-btn-success', container);
        btnExportKML.innerHTML = '<i class="fa-solid fa-file-export"></i>';
        btnExportKML.title = "Exportar Dibujos a KML";
        btnExportKML.onclick = function (e) {
            e.stopPropagation();
            exportDrawnLayersToKML();
        };

        const btnClear = L.DomUtil.create('a', 'custom-map-btn custom-map-btn-danger', container);
        btnClear.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
        btnClear.title = "Limpiar Dibujos y Mediciones";
        btnClear.onclick = function (e) {
            e.stopPropagation();
            clearAllDrawnLayers(true);
        };

        return container;
    }
});

map.addControl(new CustomControls());

// -------------------------------------------------------------
// LEYENDA / SIMBOLOGÍA FLOTANTE (ARRIBA DE CONTROL DE MAPA)
// -------------------------------------------------------------
const LegendControl = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
        const div = L.DomUtil.create('div', 'legend-panel');
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);

        div.style.cssText = `
            background: rgba(255, 255, 255, 0.94);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid #d1d5db;
            border-radius: 12px;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
            padding: 10px 14px;
            font-family: 'Inter', sans-serif;
            font-size: 0.76rem;
            color: #1f2937;
            width: 300px;
            margin-top: 15px;
            margin-right: 15px;
        `;

        const semaforoItems = [
            { color: "#15803d", icon: "fa-circle-check", label: "Funciona (Accesible)" },
            { color: "#d97706", icon: "fa-triangle-exclamation", label: "Fuera de alcance" },
            { color: "#dc2626", icon: "fa-circle-xmark", label: "No funciona" },
            { color: "#0284c7", icon: "fa-location-dot", label: "Punto de referencia" }
        ];

        const elementosItems = [
            { icon: "fa-chair", label: "Banca" },
            { icon: "fa-person-biking", label: "Bicicleta fija" },
            { icon: "fa-film", label: "Cine" },
            { icon: "fa-utensils", label: "Comedor" },
            { icon: "fa-elevator", label: "Elevador" },
            { icon: "fa-stairs", label: "Escalera(s)" },
            { icon: "fa-building-columns", label: "Infraestructura" },
            { icon: "fa-table-tennis-paddle-ball", label: "Mesa ping pong" },
            { icon: "fa-train-subway", label: "Metro Chabacano" },
            { icon: "fa-tablet-screen-button", label: "Pantalla táctil" },
            { icon: "fa-brain", label: "Psicólogo" },
            { icon: "fa-couch", label: "Sillón reclinable" }
        ];

        let semaforoHtml = semaforoItems.map(item => `
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <span style="
                    width: 20px; height: 20px; border-radius: 50%;
                    background: ${item.color}; color: #ffffff;
                    display: inline-flex; align-items: center; justify-content: center;
                    font-size: 10px; flex-shrink: 0; border: 1.5px solid #ffffff;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.25);
                ">
                    <i class="fa-solid ${item.icon}"></i>
                </span>
                <span style="font-weight: 500; color: #111827;">${item.label}</span>
            </div>
        `).join('');

        let elementosHtml = elementosItems.map(item => `
            <div style="display: flex; align-items: center; gap: 6px; padding: 2px 0;">
                <span style="
                    width: 18px; height: 18px; border-radius: 50%;
                    background: #374151; color: #ffffff;
                    display: inline-flex; align-items: center; justify-content: center;
                    font-size: 9px; flex-shrink: 0;
                ">
                    <i class="fa-solid ${item.icon}"></i>
                </span>
                <span style="font-size: 0.72rem; color: #374151; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.label}</span>
            </div>
        `).join('');

        div.innerHTML = `
            <details open>
                <summary style="
                    font-weight: 700; color: #691C32; font-size: 0.82rem;
                    cursor: pointer; list-style: none; display: flex;
                    align-items: center; justify-content: space-between;
                    border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 8px;
                ">
                    <span><i class="fa-solid fa-map-signs" style="margin-right: 6px;"></i>Simbología</span>
                    <span style="font-size: 0.68rem; color: #6b7280; font-weight: 400;">(clic para ocultar)</span>
                </summary>

                <div style="margin-bottom: 8px;">
                    <div style="font-size: 0.69rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #6b7280; margin-bottom: 4px;">
                        Semáforo de Accesibilidad
                    </div>
                    ${semaforoHtml}
                </div>

                <div style="border-top: 1px dashed #e5e7eb; padding-top: 6px; margin-bottom: 8px;">
                    <div style="font-size: 0.69rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #6b7280; margin-bottom: 4px;">
                        Elemento Evaluado
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 3px 10px;">
                        ${elementosHtml}
                    </div>
                </div>

                <div style="border-top: 1px dashed #e5e7eb; padding-top: 6px;">
                    <div style="font-size: 0.69rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #6b7280; margin-bottom: 4px;">
                        Infraestructura Vial
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="width: 18px; height: 12px; background: rgba(225, 29, 72, 0.55); border-radius: 3px; display: inline-block; flex-shrink: 0;"></span>
                        <span style="font-size: 0.73rem; color: #111827;">Segundo Piso (Tlalpan)</span>
                    </div>
                </div>
            </details>
        `;

        return div;
    }
});

map.addControl(new LegendControl());

function clearAllDrawnLayers(askConfirm = true) {
    const drawnLayers = map.pm.getGeomanDrawLayers();
    if (drawnLayers.length === 0) return;
    if (!askConfirm || confirm("¿Deseas eliminar las mediciones y dibujos realizados?")) {
        drawnLayers.forEach(layer => map.removeLayer(layer));
    }
}

function geoJsonToKml(geojson) {
    let kml = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n    <name>Capa Exportada</name>\n`;
    geojson.features.forEach((feature) => {
        const geom = feature.geometry;
        if (!geom) return;
        kml += `    <Placemark>\n      <name>${feature.properties?.text || 'Elemento Dibujado'}</name>\n`;
        if (geom.type === 'Point') {
            kml += `      <Point>\n        <coordinates>${geom.coordinates[0]},${geom.coordinates[1]},0</coordinates>\n      </Point>\n`;
        } else if (geom.type === 'LineString') {
            kml += `      <LineString>\n        <coordinates>\n`;
            geom.coordinates.forEach(coord => { kml += `          ${coord[0]},${coord[1]},0\n`; });
            kml += `        </coordinates>\n      </LineString>\n`;
        } else if (geom.type === 'Polygon') {
            kml += `      <Polygon>\n        <outerBoundaryIs>\n          <LinearRing>\n            <coordinates>\n`;
            geom.coordinates[0].forEach(coord => { kml += `              ${coord[0]},${coord[1]},0\n`; });
            kml += `            </coordinates>\n          </LinearRing>\n        </outerBoundaryIs>\n      </Polygon>\n`;
        }
        kml += `    </Placemark>\n`;
    });
    kml += `  </Document>\n</kml>`;
    return kml;
}

function exportDrawnLayersToKML() {
    const drawnLayers = map.pm.getGeomanDrawLayers();
    if (drawnLayers.length === 0) {
        alert("Dibuja algún elemento antes de exportar.");
        return;
    }
    const featureGroup = L.featureGroup(drawnLayers);
    const kmlContent = geoJsonToKml(featureGroup.toGeoJSON());
    const blob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kml+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `geometrias_${new Date().toISOString().slice(0, 10)}.kml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

let userLocationMarker = null;
let userLocationCircle = null;

function locateUser() {
    map.locate({ setView: true, maxZoom: 14, enableHighAccuracy: true });
}

map.on('locationfound', function (e) {
    const radius = e.accuracy / 2;
    if (userLocationMarker) {
        map.removeLayer(userLocationMarker);
        map.removeLayer(userLocationCircle);
    }
    userLocationMarker = L.marker(e.latlng).addTo(map).bindPopup(`Radio aproximado: ${Math.round(radius)} m.`).openPopup();
    userLocationCircle = L.circle(e.latlng, radius, {
        color: '#691C32',
        fillColor: '#982233',
        fillOpacity: 0.15,
        weight: 1.5
    }).addTo(map);
});

map.on('locationerror', function (e) {
    alert("No se pudo obtener la ubicación: " + e.message);
});