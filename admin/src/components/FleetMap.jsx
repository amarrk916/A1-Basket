import { useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function createVehicleIcon(isMoving) {
    return L.divIcon({
        className: "fleet-map-marker-container",
        html: `<span class="fleet-map-marker${isMoving ? " moving" : ""}"></span>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });
}

const movingVehicleIcon = createVehicleIcon(true);
const idleVehicleIcon = createVehicleIcon(false);

function FitMapToVehicles({ vehicles }) {
    const map = useMap();
    const previousPositionSignature = useRef("");
    const positionSignature = vehicles
        .map((vehicle) => `${vehicle._id}:${vehicle.latitude}:${vehicle.longitude}`)
        .join("|");

    useEffect(() => {
        if (previousPositionSignature.current === positionSignature) return;
        previousPositionSignature.current = positionSignature;

        const positions = vehicles.map((vehicle) => [
            Number(vehicle.latitude),
            Number(vehicle.longitude)
        ]);
        if (positions.length === 1) {
            map.setView(positions[0], Math.max(map.getZoom(), 13));
        } else if (positions.length > 1) {
            map.fitBounds(L.latLngBounds(positions), {
                padding: [40, 40],
                maxZoom: 15
            });
        }
    }, [map, positionSignature, vehicles]);

    return null;
}

function FleetMap({ vehicles, formatTime }) {
    return (
        <>
            <MapContainer
                center={[Number(vehicles[0].latitude), Number(vehicles[0].longitude)]}
                zoom={13}
                scrollWheelZoom
                style={{ height: "440px", width: "100%" }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <FitMapToVehicles vehicles={vehicles} />
                {vehicles.map((vehicle) => (
                    <Marker
                        key={vehicle._id}
                        position={[Number(vehicle.latitude), Number(vehicle.longitude)]}
                        icon={vehicle.isMoving ? movingVehicleIcon : idleVehicleIcon}
                    >
                        <Popup>
                            <strong>{vehicle.vehicleId} · {vehicle.registrationNumber}</strong>
                            <br />
                            {vehicle.purpose || "Trip"}
                            <br />
                            Driver: {vehicle.driver?.name || "Not assigned"}
                            <br />
                            Speed: {vehicle.speed} km/h
                            <br />
                            Updated: {formatTime(vehicle.timestamp)}
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
            <style>{`
                .fleet-map-marker-container { background: transparent; border: 0; }
                .fleet-map-marker {
                    display: block;
                    width: 20px;
                    height: 20px;
                    border: 3px solid white;
                    border-radius: 50%;
                    background: #d48a27;
                    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.45);
                }
                .fleet-map-marker.moving { background: #16834b; }
            `}</style>
        </>
    );
}

export default FleetMap;
