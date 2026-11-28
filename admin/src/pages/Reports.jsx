import { useEffect, useState } from "react";

function Reports() {
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [procurements, setProcurements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchReportData = async () => {
        try {
            setError("");
            
            // Get token for authentication
            const token = sessionStorage.getItem("ai_basket_token");
            const headers = {
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            };

            const [pRes, oRes, vRes, procRes] = await Promise.all([
                fetch("https://a1-basket-backend.onrender.com/api/products", { headers }),
                fetch("https://a1-basket-backend.onrender.com/api/orders", { headers }),
                fetch("https://a1-basket-backend.onrender.com/api/vehicles", { headers }),
                fetch("https://a1-basket-backend.onrender.com/api/procurement", { headers }),
            ]);

            if (!pRes.ok || !oRes.ok || !vRes.ok || !procRes.ok) {
                throw new Error("Failed to fetch complete report data");
            }

            setProducts(await pRes.json());
            setOrders(await oRes.json());
            setVehicles(await vRes.json());
            setProcurements(await procRes.json());
        } catch (err) {
            console.error(err);
            setError("Unable to load report data. Please ensure you are logged in.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReportData();
        const interval = setInterval(fetchReportData, 10000);
        return () => clearInterval(interval);
    }, []);

    // --- CALCULATIONS ---
    const totalProducts = products.length;
    const lowStockProducts = products.filter(p => p.quantity > 0 && p.quantity <= p.minimumStock);
    const outOfStockProducts = products.filter(p => p.quantity === 0);
    const totalInventoryQuantity = products.reduce((sum, p) => sum + Number(p.quantity || 0), 0);

    const totalOrders = orders.length;
    const placedOrders = orders.filter(o => o.status === "PLACED");
    const packedOrders = orders.filter(o => o.status === "PACKED");
    const outForDeliveryOrders = orders.filter(o => o.status === "OUT FOR DELIVERY");
    const deliveredOrders = orders.filter(o => o.status === "DELIVERED");
    const pendingOrders = placedOrders.length + packedOrders.length;

    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const paidRevenue = orders.filter(o => o.paymentStatus === "PAID").reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    const totalVehicles = vehicles.length;
    const availableVehicles = vehicles.filter(v => v.status === "AVAILABLE");
    const assignedVehicles = vehicles.filter(v => v.status === "ASSIGNED");
    const vehiclesOnTrip = vehicles.filter(v => v.status === "ON TRIP");
    const vehiclesMaintenance = vehicles.filter(v => v.status === "MAINTENANCE");
    const bikes = vehicles.filter(v => v.type === "BIKE");
    const tempos = vehicles.filter(v => v.type === "TEMPO");

    const totalProcurements = procurements.length;
    const pendingProcurements = procurements.filter(p => p.status === "PENDING");
    const assignedProcurements = procurements.filter(p => p.status === "ASSIGNED");
    const inProgressProcurements = procurements.filter(p => p.status === "IN PROGRESS");
    const completedProcurements = procurements.filter(p => p.status === "COMPLETED");

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
    };

    if (loading) {
        return (
            <div className="standard-page-wrapper">
                <div className="standard-page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
                    <div style={{ textAlign: 'center', color: 'var(--text-light)' }}>Loading reports...</div>
                </div>
            </div>
        );
    }

    // Reusable stat card component
    const StatCard = ({ title, value, icon, color, bg }) => (
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: bg, color: color, display: 'grid', placeItems: 'center', fontSize: '20px', flexShrink: 0 }}>{icon}</div>
            <div>
                <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>{title}</span>
                <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text)' }}>{value}</div>
            </div>
        </div>
    );

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Analytics
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Reports & Analytics
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            View supermarket system performance and statistics.
                        </p>
                    </div>
                    <button className="primary-button" onClick={fetchReportData} style={{ flexShrink: 0 }}>
                        ↻ Refresh
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={fetchReportData}>Retry</button>
                    </div>
                )}

                {!error && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                        
                        {/* SALES OVERVIEW */}
                        <div>
                            <h2 style={{ fontSize: '18px', fontFamily: 'Manrope, sans-serif', marginBottom: '16px', color: 'var(--text)' }}>🛒 Sales Overview</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                                <StatCard title="Total Orders" value={totalOrders} icon="▣" bg="#eaf1ff" color="#3b76bd" />
                                <StatCard title="Pending Orders" value={pendingOrders} icon="◷" bg="#fff3dc" color="#a66a0b" />
                                <StatCard title="Out for Delivery" value={outForDeliveryOrders.length} icon="➜" bg="#f4eaff" color="#8a4cb0" />
                                <StatCard title="Delivered" value={deliveredOrders.length} icon="✓" bg="#e8f5ed" color="var(--green)" />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                                <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px' }}>
                                    <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Total Order Value</span>
                                    <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text)' }}>{formatCurrency(totalRevenue)}</div>
                                </div>
                                <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px' }}>
                                    <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Paid Revenue</span>
                                    <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--green)' }}>{formatCurrency(paidRevenue)}</div>
                                </div>
                            </div>
                        </div>

                        {/* INVENTORY REPORT */}
                        <div>
                            <h2 style={{ fontSize: '18px', fontFamily: 'Manrope, sans-serif', marginBottom: '16px', color: 'var(--text)' }}>📦 Inventory Report</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                                <StatCard title="Total Products" value={totalProducts} icon="◇" bg="#eaf1ff" color="#3b76bd" />
                                <StatCard title="Total Units" value={totalInventoryQuantity} icon="▤" bg="#e8f5ed" color="var(--green)" />
                                <StatCard title="Low Stock" value={lowStockProducts.length} icon="!" bg="#fff3dc" color="#a66a0b" />
                                <StatCard title="Out of Stock" value={outOfStockProducts.length} icon="×" bg="#ffeded" color="#c34747" />
                            </div>
                        </div>

                        {/* FLEET REPORT */}
                        <div>
                            <h2 style={{ fontSize: '18px', fontFamily: 'Manrope, sans-serif', marginBottom: '16px', color: 'var(--text)' }}>🚚 Fleet Report</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                                <StatCard title="Total Vehicles" value={totalVehicles} icon="🚚" bg="#eaf1ff" color="#3b76bd" />
                                <StatCard title="Available" value={availableVehicles.length} icon="✓" bg="#e8f5ed" color="var(--green)" />
                                <StatCard title="Assigned" value={assignedVehicles.length} icon="👤" bg="#fff3dc" color="#a66a0b" />
                                <StatCard title="On Trip" value={vehiclesOnTrip.length} icon="🛣️" bg="#f4eaff" color="#8a4cb0" />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
                                <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text)' }}>{bikes.length}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: '600', marginTop: '4px' }}>Bikes</div>
                                </div>
                                <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text)' }}>{tempos.length}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: '600', marginTop: '4px' }}>Tempos</div>
                                </div>
                                <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text)' }}>{vehiclesMaintenance.length}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: '600', marginTop: '4px' }}>Maintenance</div>
                                </div>
                            </div>
                        </div>

                        {/* PROCUREMENT REPORT */}
                        <div>
                            <h2 style={{ fontSize: '18px', fontFamily: 'Manrope, sans-serif', marginBottom: '16px', color: 'var(--text)' }}>🧾 Procurement Report</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                                <StatCard title="Total Requests" value={totalProcurements} icon="▱" bg="#eaf1ff" color="#3b76bd" />
                                <StatCard title="Pending" value={pendingProcurements.length} icon="!" bg="#fff3dc" color="#a66a0b" />
                                <StatCard title="In Progress" value={inProgressProcurements.length} icon="↗" bg="#f4eaff" color="#8a4cb0" />
                                <StatCard title="Completed" value={completedProcurements.length} icon="✓" bg="#e8f5ed" color="var(--green)" />
                            </div>
                        </div>

                        {/* INVENTORY STATUS TABLE */}
                        <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden' }}>
                            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                                <h2 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>📊 Inventory Status</h2>
                                <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Product-wise report</p>
                            </div>
                            
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
                                    <thead>
                                        <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                            <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PRODUCT ID</th>
                                            <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PRODUCT</th>
                                            <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>CATEGORY</th>
                                            <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>QUANTITY</th>
                                            <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>MINIMUM</th>
                                            <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.length > 0 ? products.map((product) => (
                                            <tr key={product._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8', fontSize: '14px' }}>{product.productId}</td>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)' }}>{product.name}</td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{product.category}</td>
                                                <td style={{ padding: '16px 20px', fontWeight: '600' }}>{product.quantity}</td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)' }}>{product.minimumStock}</td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ 
                                                        padding: '6px 10px', 
                                                        borderRadius: '20px', 
                                                        fontSize: '11px', 
                                                        fontWeight: '700',
                                                        background: product.status === "Available" ? "#e8f5ed" : product.status === "Low Stock" ? "#fff3dc" : "#ffeded",
                                                        color: product.status === "Available" ? "var(--green)" : product.status === "Low Stock" ? "#a66a0b" : "#c34747",
                                                    }}>
                                                        {product.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-light)' }}>No products available</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                    </div>
                )}
            </div>
        </div>
    );
}

export default Reports;