import { useState, useRef, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  LayersControl,
  LayerGroup,
  GeoJSON,
  WMSTileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./index.css";
import L from "leaflet";

/* ---------------- MAP CONTROLLER ---------------- */

function MapController({ concello, concellosData }) {
  const map = useMap();

  useEffect(() => {
    if (!concello || !concellosData) return;

    const feature = concellosData.features.find(
      (f) => f.properties?.NAMEUNIT === concello
    );

    if (feature) {
      const bounds = L.geoJSON(feature).getBounds();
      map.flyToBounds(bounds, {
        padding: [120, 120],
        duration: 1.2,
      });
    }
  }, [concello, concellosData, map]);

  return null;
}

/* ---------------- OVERLAYS ---------------- */

function OverlayLayers({
  frondosas,
  frondosaStyle,
  onEachFrondosa,
  concellosData,
  onEachConcello,
  concelloSeleccionado,
}) {
  return (
    <>
      <LayersControl.Overlay checked name="Masas forestales (Frondosas)">
        <LayerGroup>
          {frondosas && (
            <GeoJSON
              data={frondosas}
              style={frondosaStyle}
              onEachFeature={onEachFrondosa}
            />
          )}
        </LayerGroup>
      </LayersControl.Overlay>

      <LayersControl.Overlay checked name="Límites de Concellos">
        <LayerGroup>
          {concellosData && (
            <GeoJSON
              key={concelloSeleccionado}
              data={concellosData}
              onEachFeature={onEachConcello}
              style={{
                color: "#1976d2",
                weight: 2,
                fillColor: "transparent",
                fillOpacity: 0,
              }}
            />
          )}
        </LayerGroup>
      </LayersControl.Overlay>
    </>
  );
}

/* ---------------- MAPA PRINCIPAL ---------------- */

export const Mapa = () => {
  const mapRef = useRef(null);

  const [concellosData, setConcellosData] = useState(null);
  const [frondosas, setFrondosas] = useState(null);
  const [baseLayer, setBaseLayer] = useState("mapaLight");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const position = [42.88056, -8.54447];

  /* -------- CARGA CONCELLOS -------- */

  useEffect(() => {
    fetch("/docs/concellos.geojson")
      .then((res) => {
        if (!res.ok) throw new Error(`Error cargando concellos: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("Concellos cargados:", data);
        setConcellosData(data);
      })
      .catch((err) => {
        console.error("Error cargando concellos:", err);
        setError(err.message);
      });
  }, []);

  /* -------- CARGA FRONDOSAS -------- */

  useEffect(() => {
    fetch("/docs/forestal_frondosas.geojson")
      .then((res) => {
        if (!res.ok) throw new Error(`Error cargando frondosas: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("Frondosas cargadas:", data);
        setFrondosas(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error cargando frondosas:", err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  /* -------- ESTILOS -------- */

  const frondosaStyle = {
    color: "#544e08",
    weight: 0.8,
    fillColor: "#54360d",
    fillOpacity: 0.65,
  };

  const onEachConcello = (feature, layer) => {
    const nombre = feature.properties?.NAMEUNIT;
    if (nombre) {
      layer.bindTooltip(nombre, {
        direction: "center",
        className: "concello_tooltip",
        permanent: false,
      });
    }
  };

  const onEachFrondosa = (feature, layer) => {
    const monte = feature.properties?.MONTE;
    if (monte) {
      layer.bindTooltip(monte, { sticky: true });
    }
  };

  return (
    <section className="container_mapGeneral">
      {loading && (
        <div style={{ padding: "20px", textAlign: "center" }}>
          Cargando datos del mapa...
        </div>
      )}
      {error && (
        <div style={{ padding: "20px", color: "red" }}>
          Error: {error}
        </div>
      )}
      <MapContainer
        ref={mapRef}
        className="map"
        center={position}
        zoom={11}
        style={{ width: "100%", height: "88vh", marginTop: "16px" }}
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer
            checked={baseLayer === "mapaLight"}
            name="Mapa Light"
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              attribution="&copy; OpenStreetMap"
              eventHandlers={{
                add: () => setBaseLayer("mapaLight"),
              }}
            />
          </LayersControl.BaseLayer>

          <LayersControl.BaseLayer
            checked={baseLayer === "orto"}
            name="PNOA Ortofoto"
          >
            <WMSTileLayer
              url="https://www.ign.es/wms-inspire/pnoa-ma"
              layers="OI.OrthoimageCoverage"
              format="image/jpeg"
              transparent={true}
              attribution="© Instituto Geográfico Nacional"
              eventHandlers={{
                add: () => setBaseLayer("orto"),
              }}
            />
          </LayersControl.BaseLayer>

          <OverlayLayers
            frondosas={frondosas}
            frondosaStyle={frondosaStyle}
            onEachFrondosa={onEachFrondosa}
            concellosData={concellosData}
            onEachConcello={onEachConcello}
          />
        </LayersControl>
      </MapContainer>
    </section>
  );
};