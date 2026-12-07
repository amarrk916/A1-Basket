import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

const API = "https://a1-basket-backend.onrender.com/api";
const FleetMap = lazy(() => import("../components/FleetMap"));

function hasCoordinates(vehicle) {
    return vehicle.latitude !== null &&
        vehicle.latitude !== undefined &&
        vehicle.longitude !== null &&
        vehicle.longitude !== undefined &&
        Number.isFinite(Number(vehicle.latitude)) &&
        Number.isFinite(Number(vehicle.longitude)) &&
        Number(vehicle.latitude) >= -90 &&
        Number(vehicle.latitude) <= 90 &&
        Number(vehicle.longitude) >= -180 &&
        Number(vehicle.longitude) <= 180;
}

function FleetTracking() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const requestInProgress = useRef(false);

    const fetchFleetData = useCallback(async (signal) => {
        if (requestInProgress.current) return;
        requestInProgress.current = true;

        try {
            setError("");
            setRefreshing(true);
            const token = sessionStorage.getItem("ai_basket_token");

            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            const [vehiclesRes, gpsRes] = await Promise.all([
                fetch(`${API}/vehicles`, { headers, signal }),
                fetch(`${API}/gps`, { headers, signal })
            ]);
            if (!vehiclesRes.ok || !gpsRes.ok) {
                throw new Error("Failed to fetch live fleet data.");
            }

            const [vehiclesData, gpsData] = await Promise.all([
                vehiclesRes.json(),
                gpsRes.json()
            ]);
            if (!Array.isArray(vehiclesData) || !Array.isArray(gpsData)) {
                throw new Error("The server returned invalid fleet data.");
            }

            const latestGpsByVehicle = new Map();
            gpsData.forEach((gps) => {
                const vehicleId = typeof gps.vehicle === "string"
                    ? gps.vehicle
                    : gps.vehicle?._id;
                if (!vehicleId) return;

                const existing = latestGpsByVehicle.get(String(vehicleId));
                if (
                    !existing ||
                    new Date(gps.timestamp) > new Date(existing.timestamp)
                ) {
                    latestGpsByVehicle.set(String(vehicleId), gps);
                }
            });

            const mergedData = vehiclesData.map((vehicle) => {
                const latestGps = latestGpsByVehicle.get(String(vehicle._id));
                return {
                    ...vehicle,
                    latitude: latestGps?.latitude ?? null,
                    longitude: latestGps?.longitude ?? null,
                    speed: Number(latestGps?.speed) || 0,
                    timestamp: latestGps ? latestGps.timestamp : null,
                    isMoving: Number(latestGps?.speed) > 0
                };
            });

            if (!signal?.aborted) {
                setVehicles(mergedData);
            }
        } catch (err) {
            if (err.name !== "AbortError" && !signal?.aborted) {
                console.error("Failed to load fleet data:", err);
                setError(err.message || "Unable to load fleet data. Please try again.");
            }
        } finally {
            requestInProgress.current = false;
            if (!signal?.aborted) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        let active = true;
        let timeout;
        let controller;

        const refresh = async () => {
            controller = new AbortController();
            await fetchFleetData(controller.signal);
            if (active) {
                timeout = setTimeout(refresh, 5000);
            }
        };

        timeout = setTimeout(refresh, 0);
        return () => {
            active = false;
            clearTimeout(timeout);
            controller?.abort();
        };
    }, [fetchFleetData]);

    const formatTime = (timestamp) => {
        if (!timestamp) return "-";
        return new Date(timestamp).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    };

    const filteredVehicles = vehicles.filter((vehicle) => {
        const driver = vehicle.driver || {};
        const search = searchTerm.toLowerCase();
        return (
            vehicle.vehicleId?.toLowerCase().includes(search) ||
            vehicle.registrationNumber?.toLowerCase().includes(search) ||
            vehicle.type?.toLowerCase().includes(search) ||
            driver.name?.toLowerCase().includes(search)
        );
    });

    const onTripVehicles = useMemo(
        () => vehicles.filter((vehicle) => vehicle.status === "ON TRIP"),
        [vehicles]
    );
    const mappedVehicles = useMemo(
        () => onTripVehicles.filter(hasCoordinates),
        [onTripVehicles]
    );
    const movingVehicles = onTripVehicles.filter((vehicle) => vehicle.isMoving).length;
    const idleVehicles = onTripVehicles.length - movingVehicles;

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">

                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Fleet / Live Tracking
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                                Fleet Tracking
                            </h1>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: '#e8f5ed', color: 'var(--green)', borderRadius: '20px', fontSize: '11px', fontWeight: '800' }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green)', animation: 'pulse 2s infinite' }}></span>
                                LIVE
                            </span>
                        </div>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Monitor live locations for vehicles on delivery and procurement trips.
                        </p>
                    </div>
                    <button className="primary-button" onClick={fetchFleetData} disabled={refreshing} style={{ flexShrink: 0 }}>
                        {refreshing ? "Refreshing..." : "↻ Refresh"}
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={fetchFleetData}>Try again</button>
                    </div>
                )}

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eaf1ff', color: '#3b76bd', display: 'grid', placeItems: 'center', fontSize: '20px' }}>📍</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Vehicles</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{vehicles.length}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontSize: '20px' }}>🚛</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>On Trip</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{onTripVehicles.length}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e6f7ed', color: '#16834b', display: 'grid', placeItems: 'center', fontSize: '20px' }}>🟢</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Moving</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{movingVehicles}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3e5', color: '#d48a27', display: 'grid', placeItems: 'center', fontSize: '20px' }}>⏸️</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Not Moving</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{idleVehicles}</div>
                        </div>
                    </div>
                </div>

                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden', marginBottom: '30px' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <div>
                            <h2 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px', color: 'var(--text)' }}>Live Trip Map</h2>
                            <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>
                                {mappedVehicles.length} of {onTripVehicles.length} on-trip vehicle{onTripVehicles.length === 1 ? "" : "s"} reporting a location
                            </p>
                        </div>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--green)', fontSize: '12px', fontWeight: '700' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green)', animation: 'pulse 2s infinite' }}></span>
                            Refreshes every 5 seconds
                        </span>
                    </div>
                    {mappedVehicles.length > 0 ? (
                        <Suspense fallback={<div style={{ height: '440px', display: 'grid', placeItems: 'center', color: 'var(--text-light)' }}>Loading map...</div>}>
                            <FleetMap vehicles={mappedVehicles} formatTime={formatTime} />
                        </Suspense>
                    ) : (
                        <div style={{ minHeight: '220px', padding: '40px 24px', display: 'grid', placeContent: 'center', textAlign: 'center', color: 'var(--text-light)' }}>
                            <div style={{ fontSize: '30px', marginBottom: '10px' }}>📍</div>
                            <strong style={{ color: 'var(--text)' }}>
                                {onTripVehicles.length > 0
                                    ? "Waiting for GPS location"
                                    : "No vehicles currently on a trip"}
                            </strong>
                            <span style={{ marginTop: '6px', fontSize: '13px' }}>
                                {onTripVehicles.length > 0
                                    ? "The map will appear when an on-trip vehicle sends its first GPS ping."
                                    : "Vehicles on delivery or procurement trips will appear here."}
                            </span>
                        </div>
                    )}
                </section>

                {/* TABLE */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden' }}>
                    
                    <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#fbfcfb', border: '1px solid var(--border)', padding: '0 16px', height: '44px', borderRadius: '12px', flex: '1 1 300px', maxWidth: '400px' }}>
                            <span style={{ color: '#9aa49f', fontSize: '18px' }}>⌕</span>
                            <input
                                type="text"
                                placeholder="Search vehicle, registration or driver..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', height: '100%', fontSize: '13px' }}
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading fleet data...</div>
                    ) : filteredVehicles.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>📍</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No vehicles found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>There are no matching vehicles in your fleet.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '1000px' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>VEHICLE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>TYPE / REG</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>DRIVER</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>LOCATION</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>SPEED</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>LAST UPDATED</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredVehicles.map((vehicle) => {
                                        const driver = vehicle.driver || {};
                                        const isMoving = vehicle.isMoving;
                                        const isActive = vehicle.status === "ON TRIP";

                                        return (
                                            <tr key={vehicle._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#edf1ff', color: '#465fe5', display: 'grid', placeItems: 'center', fontSize: '16px' }}>
                                                            🚚
                                                        </div>
                                                        <span style={{ fontWeight: '700', color: 'var(--text)' }}>{vehicle.vehicleId || "-"}</span>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ color: 'var(--text)', fontSize: '13px', fontWeight: '600' }}>{vehicle.registrationNumber || "-"}</div>
                                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', marginTop: '2px' }}>{vehicle.type || "-"}</div>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{driver.name || "Not Assigned"}</td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    {hasCoordinates(vehicle) ? (
                                                        <>
                                                            <div style={{ color: 'var(--text)', fontSize: '13px', fontWeight: '600' }}>Lat: {Number(vehicle.latitude).toFixed(5)}</div>
                                                            <div style={{ color: 'var(--text-light)', fontSize: '11px', marginTop: '2px' }}>Lng: {Number(vehicle.longitude).toFixed(5)}</div>
                                                        </>
                                                    ) : (
                                                        <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>No GPS ping yet</span>
                                                    )}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '800', color: isMoving ? 'var(--green)' : 'var(--text-light)', fontSize: '14px' }}>
                                                        {isMoving && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--green)' }}></span>}
                                                        {vehicle.speed || 0} km/h
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '6px 10px', background: isActive ? '#e8f5ed' : '#f4f7f5', color: isActive ? 'var(--green)' : 'var(--text-light)', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {vehicle.status || "Unknown"}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '12px' }}>
                                                    {formatTime(vehicle.timestamp)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-light)', fontWeight: '600' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green)', animation: 'pulse 2s infinite' }}></span>
                            Live Fleet monitoring
                        </span>
                        <span>Auto-refreshes every 5 seconds</span>
                    </div>
                </section>

                <style>{`
                    @keyframes pulse {
                        0% { transform: scale(0.95); opacity: 0.8; }
                        50% { transform: scale(1.1); opacity: 1; }
                        100% { transform: scale(0.95); opacity: 0.8; }
                    }
                `}</style>

            </div>
        </div>
    );
}

export default FleetTracking;