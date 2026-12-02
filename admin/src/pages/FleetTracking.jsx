import { useEffect, useState } from "react";

function FleetTracking() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");

    const fetchFleetData = async () => {
        try {
            setError("");
            setRefreshing(true);
            const token = sessionStorage.getItem("ai_basket_token");

            const headers = { Authorization: `Bearer ${token}` };

            // 1. Fetch all vehicles
            const vehiclesRes = await fetch("https://a1-basket-backend.onrender.com/api/vehicles", { headers });
            if (!vehiclesRes.ok) throw new Error("Failed to fetch vehicles");
            const vehiclesData = await vehiclesRes.json();

            // 2. Fetch all GPS locations
            const gpsRes = await fetch("https://a1-basket-backend.onrender.com/api/gps", { headers });
            const gpsData = await gpsRes.json();

            // 3. Merge GPS data into Vehicles
            const mergedData = vehiclesData.map(vehicle => {
                // Find the latest GPS ping for this vehicle
                const latestGps = gpsData.find(gps => 
                    gps.vehicle?._id === vehicle._id || gps.vehicle === vehicle._id
                );
                
                return {
                    ...vehicle,
                    latitude: latestGps ? latestGps.latitude : null,
                    longitude: latestGps ? latestGps.longitude : null,
                    speed: latestGps ? latestGps.speed : 0,
                    timestamp: latestGps ? latestGps.timestamp : null,
                    isMoving: latestGps ? Number(latestGps.speed) > 0 : false
                };
            });

            setVehicles(mergedData);
        } catch (err) {
            console.error(err);
            setError("Unable to load fleet data. Please try again.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchFleetData();
        const interval = setInterval(fetchFleetData, 5000);
        return () => clearInterval(interval);
    }, []);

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

    const activeVehicles = vehicles.filter((v) => v.status?.toLowerCase() === "active").length;
    const movingVehicles = vehicles.filter((v) => v.isMoving).length;
    const idleVehicles = vehicles.filter((v) => !v.isMoving).length;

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
                            Monitor your fleet and track vehicle locations in real time.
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
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Active Vehicles</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{activeVehicles}</div>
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
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Idle</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{idleVehicles}</div>
                        </div>
                    </div>
                </div>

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
                                        const isActive = vehicle.status?.toLowerCase() === "active";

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
                                                    {vehicle.latitude ? (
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