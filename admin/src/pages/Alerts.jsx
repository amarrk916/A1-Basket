import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const API = "https://a1-basket-backend.onrender.com/api";

function StatCard({ title, value, icon, color, bg }) {
    return (
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: bg, color: color, display: 'grid', placeItems: 'center', fontSize: '20px', flexShrink: 0 }}>{icon}</div>
            <div>
                <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>{title}</span>
                <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{value}</div>
            </div>
        </div>
    );
}

function AlertTable({ title, data, columns, renderRow }) {
    if (data.length === 0) return null;
    return (
        <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden', marginBottom: '30px' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                <h2 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>{title}</h2>
                <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>{data.length} item{data.length !== 1 ? 's' : ''} requiring attention.</p>
            </div>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
                    <thead>
                        <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                            {columns.map((col, i) => (
                                <th key={i} style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>{col}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(renderRow)}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function Alerts() {
    const { token, logout } = useAuth();
    const [products, setProducts] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchAlertsData = useCallback(async (signal) => {
        try {
            setError("");
            const headers = {
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            };

            const [pRes, vRes] = await Promise.all([
                fetch(`${API}/products`, { headers, signal }),
                fetch(`${API}/vehicles`, { headers, signal }),
            ]);

            if (pRes.status === 401 || vRes.status === 401) {
                logout();
                throw new Error("Your session has expired. Please log in again.");
            }

            const [productData, vehicleData] = await Promise.all([
                pRes.json(),
                vRes.json()
            ]);

            if (!pRes.ok || !vRes.ok) {
                throw new Error(
                    productData.message ||
                    vehicleData.message ||
                    "Failed to fetch alerts data."
                );
            }
            if (!Array.isArray(productData) || !Array.isArray(vehicleData)) {
                throw new Error("The server returned invalid alerts data.");
            }

            setProducts(productData);
            setVehicles(vehicleData);
        } catch (err) {
            if (err.name === "AbortError") return;
            console.error(err);
            setError(err.message || "Unable to load alerts.");
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, [logout, token]);

    useEffect(() => {
        let active = true;
        let timeout;
        let controller;

        const refresh = async () => {
            controller = new AbortController();
            await fetchAlertsData(controller.signal);
            if (active) {
                timeout = setTimeout(refresh, 10000);
            }
        };

        timeout = setTimeout(refresh, 0);
        return () => {
            active = false;
            clearTimeout(timeout);
            controller?.abort();
        };
    }, [fetchAlertsData]);

    // --- CALCULATIONS ---
    const lowStockProducts = products.filter((p) =>
        Number(p.quantity) > 0 &&
        Number(p.quantity) <= Number(p.minimumStock)
    );
    const outOfStockProducts = products.filter((p) => Number(p.quantity) === 0);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thirtyDaysFromNow = new Date(today);
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    thirtyDaysFromNow.setHours(23, 59, 59, 999);
    const nearExpiryProducts = products.reduce((nearExpiry, p) => {
        const batchDates = (p.stockBatches || [])
            .filter((batch) => Number(batch.quantity) > 0 && batch.expiryDate)
            .map((batch) => new Date(batch.expiryDate))
            .filter((date) => Number.isFinite(date.getTime()));
        const expiryDates = batchDates.length > 0
            ? batchDates
            : p.expiryDate
                ? [new Date(p.expiryDate)]
                : [];
        const alertExpiryDate = expiryDates
            .filter((expiry) => expiry >= today && expiry <= thirtyDaysFromNow)
            .sort((left, right) => left - right)[0];

        if (alertExpiryDate) {
            nearExpiry.push({ ...p, alertExpiryDate });
        }
        return nearExpiry;
    }, []);

    const vehiclesOnTrip = vehicles.filter(v => v.status === "ON TRIP");
    const vehiclesMaintenance = vehicles.filter(v => v.status === "MAINTENANCE");

    const formatDate = (date) => {
        if (!date) return "-";
        return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    };

    if (loading) {
        return (
            <div className="standard-page-wrapper">
                <div className="standard-page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
                    <div style={{ textAlign: 'center', color: 'var(--text-light)' }}>Loading alerts...</div>
                </div>
            </div>
        );
    }

    const hasAlerts = outOfStockProducts.length > 0 || lowStockProducts.length > 0 || nearExpiryProducts.length > 0 || vehiclesOnTrip.length > 0 || vehiclesMaintenance.length > 0;

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            System Alerts
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Alerts
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Monitor important supermarket system alerts.
                        </p>
                    </div>
                    <button className="primary-button" onClick={fetchAlertsData} style={{ flexShrink: 0 }}>
                        ↻ Refresh
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={fetchAlertsData}>Try again</button>
                    </div>
                )}

                {!error && (
                    <>
                        {/* SUMMARY STATS */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                            <StatCard title="Out of Stock" value={outOfStockProducts.length} icon="×" bg="#ffeded" color="#c34747" />
                            <StatCard title="Low Stock" value={lowStockProducts.length} icon="!" bg="#fff3dc" color="#a66a0b" />
                            <StatCard title="Near Expiry" value={nearExpiryProducts.length} icon="⌛" bg="#f6f1ff" color="#8563cb" />
                            <StatCard title="Vehicles On Trip" value={vehiclesOnTrip.length} icon="🚚" bg="#eaf1ff" color="#3b76bd" />
                            <StatCard title="Vehicles in Maintenance" value={vehiclesMaintenance.length} icon="🛠️" bg="#fff3dc" color="#a66a0b" />
                        </div>

                        {!hasAlerts ? (
                            <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', padding: '60px 20px', textAlign: 'center' }}>
                                <div style={{ fontSize: '40px', marginBottom: '16px' }}>✅</div>
                                <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--text)' }}>No active alerts</h3>
                                <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '14px' }}>Everything looks good right now.</p>
                            </div>
                        ) : (
                            <>
                                {/* OUT OF STOCK */}
                                <AlertTable 
                                    title="🔴 Out of Stock" 
                                    data={outOfStockProducts} 
                                    columns={["PRODUCT ID", "PRODUCT", "CATEGORY", "QUANTITY", "MINIMUM", "ACTION"]}
                                    renderRow={(product) => (
                                        <tr key={product._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8' }}>{product.productId}</td>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)' }}>{product.name}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{product.category}</td>
                                            <td style={{ padding: '16px 20px', color: '#c34747', fontWeight: '700' }}>0</td>
                                            <td style={{ padding: '16px 20px' }}>{product.minimumStock}</td>
                                            <td style={{ padding: '16px 20px' }}>
                                                <span style={{ padding: '6px 10px', background: '#ffeded', color: '#c34747', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>Procurement Required</span>
                                            </td>
                                        </tr>
                                    )} 
                                />

                                {/* LOW STOCK */}
                                <AlertTable 
                                    title="🟠 Low Stock" 
                                    data={lowStockProducts} 
                                    columns={["PRODUCT ID", "PRODUCT", "CATEGORY", "CURRENT STOCK", "MINIMUM", "STATUS"]}
                                    renderRow={(product) => (
                                        <tr key={product._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8' }}>{product.productId}</td>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)' }}>{product.name}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{product.category}</td>
                                            <td style={{ padding: '16px 20px', color: '#a66a0b', fontWeight: '700' }}>{product.quantity}</td>
                                            <td style={{ padding: '16px 20px' }}>{product.minimumStock}</td>
                                            <td style={{ padding: '16px 20px' }}>
                                                <span style={{ padding: '6px 10px', background: '#fff3dc', color: '#a66a0b', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>Low Stock</span>
                                            </td>
                                        </tr>
                                    )} 
                                />

                                {/* NEAR EXPIRY */}
                                <AlertTable 
                                    title="🟡 Near Expiry" 
                                    data={nearExpiryProducts} 
                                    columns={["PRODUCT ID", "PRODUCT", "CATEGORY", "EXPIRY DATE", "QUANTITY", "STATUS"]}
                                    renderRow={(product) => (
                                        <tr key={product._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8' }}>{product.productId}</td>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)' }}>{product.name}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{product.category}</td>
                                            <td style={{ padding: '16px 20px', color: '#8563cb', fontWeight: '700' }}>{formatDate(product.alertExpiryDate)}</td>
                                            <td style={{ padding: '16px 20px' }}>{product.quantity}</td>
                                            <td style={{ padding: '16px 20px' }}>
                                                <span style={{ padding: '6px 10px', background: '#f6f1ff', color: '#8563cb', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>Near Expiry</span>
                                            </td>
                                        </tr>
                                    )} 
                                />

                                {/* VEHICLES ON TRIP */}
                                <AlertTable 
                                    title="🔵 Vehicles On Trip" 
                                    data={vehiclesOnTrip} 
                                    columns={["VEHICLE ID", "TYPE", "REGISTRATION", "DRIVER", "PURPOSE", "STATUS"]}
                                    renderRow={(vehicle) => (
                                        <tr key={vehicle._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8' }}>{vehicle.vehicleId}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{vehicle.type}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{vehicle.registrationNumber}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{vehicle.driver?.name || "Not Assigned"}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{vehicle.purpose}</td>
                                            <td style={{ padding: '16px 20px' }}>
                                                <span style={{ padding: '6px 10px', background: '#eaf1ff', color: '#3b76bd', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>ON TRIP</span>
                                            </td>
                                        </tr>
                                    )} 
                                />

                                {/* MAINTENANCE */}
                                <AlertTable 
                                    title="🛠️ Vehicle Maintenance" 
                                    data={vehiclesMaintenance} 
                                    columns={["VEHICLE ID", "TYPE", "REGISTRATION", "DRIVER", "STATUS"]}
                                    renderRow={(vehicle) => (
                                        <tr key={vehicle._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                            <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8' }}>{vehicle.vehicleId}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{vehicle.type}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{vehicle.registrationNumber}</td>
                                            <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{vehicle.driver?.name || "Not Assigned"}</td>
                                            <td style={{ padding: '16px 20px' }}>
                                                <span style={{ padding: '6px 10px', background: '#fff3dc', color: '#a66a0b', borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>MAINTENANCE</span>
                                            </td>
                                        </tr>
                                    )} 
                                />
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default Alerts;