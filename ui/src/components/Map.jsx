import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Helper component to control map view
const MapController = ({ center, zoom }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.flyTo(center, zoom || map.getZoom());
        }
    }, [center, zoom, map]);
    return null;
};

const MapComponent = ({ units = {}, viewState }) => {
    const defaultPosition = [13.01544, 79.99759]; // India-Pakistan border (Punjab)

    console.log('🗺️ Map received units:', Object.keys(units).length, units);

    return (
        <div className="h-full w-full rounded-lg overflow-hidden shadow-lg border border-military-700">
            <MapContainer center={defaultPosition} zoom={15} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
                {/* Satellite Imagery */}
                <TileLayer
                    attribution='&copy; <a href="https://www.esri.com">Esri</a>'
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    maxZoom={19}
                />
                {/* Labels Overlay */}
                <TileLayer
                    attribution=''
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                    maxZoom={19}
                />

                <MapController center={viewState?.center} zoom={viewState?.zoom} />

                {Object.entries(units).map(([id, unit]) => (
                    <React.Fragment key={id}>
                        {/* Unit Marker */}
                        <Marker position={[unit.lat, unit.lon]}>
                            <Popup>
                                <div className="text-black">
                                    <strong>{id}</strong><br />
                                    Type: {unit.type}<br />
                                    Status: {unit.status}<br />
                                    {unit.threat_level && (
                                        <>
                                            <span className={`font-bold ${
                                                unit.threat_level === 'HOSTILE' ? 'text-red-600' :
                                                unit.threat_level === 'SUSPICIOUS' ? 'text-yellow-600' :
                                                'text-green-600'
                                            }`}>
                                                LSTM: {unit.threat_level}
                                            </span><br />
                                            Confidence: {(unit.threat_confidence * 100).toFixed(1)}%<br />
                                        </>
                                    )}
                                </div>
                            </Popup>
                        </Marker>
                        
                        {/* LSTM Predicted Trajectory */}
                        {unit.predicted_path && unit.predicted_path.length > 0 && (
                            <>
                                {/* Predicted path line */}
                                <Polyline
                                    positions={[
                                        [unit.lat, unit.lon],
                                        ...unit.predicted_path.map(p => [p.lat, p.lon])
                                    ]}
                                    pathOptions={{
                                        color: unit.threat_level === 'HOSTILE' ? '#ef4444' :
                                               unit.threat_level === 'SUSPICIOUS' ? '#f59e0b' :
                                               '#3b82f6',
                                        weight: 2,
                                        opacity: 0.6,
                                        dashArray: '5, 10'
                                    }}
                                />
                                {/* End point marker for predicted path */}
                                <Circle
                                    center={[
                                        unit.predicted_path[unit.predicted_path.length - 1].lat,
                                        unit.predicted_path[unit.predicted_path.length - 1].lon
                                    ]}
                                    radius={3}
                                    pathOptions={{
                                        color: unit.threat_level === 'HOSTILE' ? '#ef4444' :
                                               unit.threat_level === 'SUSPICIOUS' ? '#f59e0b' :
                                               '#3b82f6',
                                        fillColor: unit.threat_level === 'HOSTILE' ? '#ef4444' :
                                                   unit.threat_level === 'SUSPICIOUS' ? '#f59e0b' :
                                                   '#3b82f6',
                                        fillOpacity: 0.8
                                    }}
                                >
                                    <Popup>
                                        <div className="text-black text-xs">
                                            <strong>Predicted Position</strong><br />
                                            LSTM forecast for {id}
                                        </div>
                                    </Popup>
                                </Circle>
                            </>
                        )}
                    </React.Fragment>
                ))}

                <Circle center={[34.0522, -118.2437]} pathOptions={{ color: 'red', fillColor: '#f03', fillOpacity: 0.2 }} radius={100}>
                    <Popup className="text-black">Zone B (High Risk)</Popup>
                </Circle>
            </MapContainer>
        </div>
    );
};

export default MapComponent;
