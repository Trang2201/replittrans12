import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const STORE_LAT = 16.0586;
const STORE_LNG = 108.1875;

const storeIcon = L.divIcon({
  html: `<div style="
    width:38px;height:38px;border-radius:50% 50% 50% 0;
    background:linear-gradient(135deg,#E4EC04,#f59e0b);
    border:3px solid white;
    box-shadow:0 3px 12px rgba(0,0,0,0.35);
    transform:rotate(-45deg);
    display:flex;align-items:center;justify-content:center;
  "><div style="transform:rotate(45deg);font-size:18px;line-height:1">🏍️</div></div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -40],
  className: "",
});

export function StoreMap() {
  return (
    <MapContainer
      center={[STORE_LAT, STORE_LNG]}
      zoom={16}
      style={{ height: "100%", width: "100%", borderRadius: "inherit" }}
      scrollWheelZoom={false}
      zoomControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[STORE_LAT, STORE_LNG]} icon={storeIcon}>
        <Popup>
          <div style={{ fontFamily: "sans-serif", minWidth: 180 }}>
            <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>🏍️ Hưng Thịnh Motor</p>
            <p style={{ fontSize: 12, color: "#555", marginBottom: 3 }}>📍 105/11 Trần Xuân Lê, Thanh Khê, Đà Nẵng</p>
            <p style={{ fontSize: 12, color: "#555", marginBottom: 3 }}>📞 0968 991 537</p>
            <a
              href="https://www.google.com/maps/search/105+Trần+Xuân+Lê+Thanh+Khê+Đà+Nẵng"
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 12, color: "#2563eb", textDecoration: "underline" }}
            >
              Xem trên Google Maps →
            </a>
          </div>
        </Popup>
      </Marker>
    </MapContainer>
  );
}
