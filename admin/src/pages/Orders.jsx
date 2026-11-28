import { useEffect, useMemo, useState } from "react";

const API = "https://a1-basket-backend.onrender.com/api/orders";

const STATUSES = [
    "ALL",
    "PLACED",
    "PACKED",
    "OUT FOR DELIVERY",
    "DELIVERED"
];

function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("ALL");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [updating, setUpdating] = useState("");

    const getHeaders = () => {
        const token = sessionStorage.getItem("ai_basket_token");
        return {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        };
    };

    const fetchOrders = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(API, { headers: getHeaders() });
            const data = await response.json();

            if (!response.ok) throw new Error(data.message || "Unable to fetch orders.");
            if (!Array.isArray(data)) throw new Error("Unexpected response from server.");

            setOrders(data);
        } catch (err) {
            setError(err.message || "Could not connect to backend.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const updateStatus = async (id, status) => {
        setUpdating(id);

        try {
            const response = await fetch(`${API}/${id}/status`, {
                method: "PATCH",
                headers: getHeaders(),
                body: JSON.stringify({ status })
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Status update failed.");

            setOrders(current => current.map(order => order._id === id ? data : order));
            if (selectedOrder?._id === id) setSelectedOrder(data);
        } catch (err) {
            alert(err.message || "Unable to update order.");
        } finally {
            setUpdating("");
        }
    };

    const totalOrders = orders.length;
    const placed = orders.filter(o => o.status === "PLACED").length;
    const packed = orders.filter(o => o.status === "PACKED").length;
    const delivering = orders.filter(o => o.status === "OUT FOR DELIVERY").length;
    const delivered = orders.filter(o => o.status === "DELIVERED").length;
    const totalRevenue = orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);

    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            const term = search.toLowerCase();
            const matchesSearch =
                (order.orderId || "").toLowerCase().includes(term) ||
                (order.customer || "").toLowerCase().includes(term) ||
                (order.deliveryAddress || "").toLowerCase().includes(term);
            const matchesFilter = filter === "ALL" || order.status === filter;
            return matchesSearch && matchesFilter;
        });
    }, [orders, search, filter]);

    const formatMoney = amount => `₹${Number(amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const formatDate = date => date ? new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

    const nextAction = status => {
        if (status === "PLACED") return "PACKED";
        if (status === "PACKED") return "OUT FOR DELIVERY";
        if (status === "OUT FOR DELIVERY") return "DELIVERED";
        return null;
    };

    const actionLabel = status => {
        if (status === "PLACED") return "Pack Order";
        if (status === "PACKED") return "Dispatch Order";
        if (status === "OUT FOR DELIVERY") return "Mark Delivered";
        return "Completed";
    };

    const getStatusStyle = (status) => {
        if (status === "PLACED") return { bg: "#fff3df", text: "#c47b1e" };
        if (status === "PACKED") return { bg: "#eaf0ff", text: "#3459a0" };
        if (status === "OUT FOR DELIVERY") return { bg: "#f4eaff", text: "#8a4cb0" };
        if (status === "DELIVERED") return { bg: "#e4f5eb", text: "#167448" };
        return { bg: "#f4f7f5", text: "#68766f" };
    };

    const getPaymentStyle = (status) => {
        if (status === "PAID") return { bg: "#e4f5eb", text: "#167448" };
        if (status === "FAILED") return { bg: "#ffe9e9", text: "#bd3838" };
        return { bg: "#fff4d9", text: "#9b690d" };
    };

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">

                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Sales / Orders
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Orders Management
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage, monitor and track all customer orders.
                        </p>
                    </div>
                    <button className="primary-button" onClick={fetchOrders} disabled={loading} style={{ flexShrink: 0 }}>
                        ↻ Refresh Orders
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={fetchOrders}>Retry</button>
                    </div>
                )}

                {/* STATS GRID */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
                        <div style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Total Orders</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{totalOrders}</div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
                        <div style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Total Revenue</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{formatMoney(totalRevenue)}</div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
                        <div style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>New (Placed)</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{placed}</div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
                        <div style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Packed</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{packed}</div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
                        <div style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Out for Delivery</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{delivering}</div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
                        <div style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>Delivered</div>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{delivered}</div>
                    </div>
                </div>

                {/* TABLE SECTION */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden' }}>
                    
                    {/* TOOLBAR */}
                    <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#fbfcfb', border: '1px solid var(--border)', padding: '0 16px', height: '44px', borderRadius: '12px', flex: '1 1 300px', maxWidth: '400px' }}>
                            <span style={{ color: '#9aa49f', fontSize: '18px' }}>⌕</span>
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search order ID, customer or address..."
                                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', height: '100%', fontSize: '13px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}>
                                {STATUSES.map(status => (
                                    <option key={status} value={status}>{status === "ALL" ? "All Orders" : status}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* DATA */}
                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading orders...</div>
                    ) : filteredOrders.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>🛍️</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No orders found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Try changing your search or filter.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '1100px' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>ORDER ID</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>CUSTOMER</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PRODUCTS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>TOTAL</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PAYMENT</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>VEHICLE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>DATE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px', textAlign: 'right' }}>ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOrders.map(order => {
                                        const action = nextAction(order.status);
                                        const statusStyle = getStatusStyle(order.status);
                                        const payStyle = getPaymentStyle(order.paymentStatus);

                                        return (
                                            <tr key={order._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--green)' }}>
                                                    {order.orderId}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '14px' }}>{order.customer}</div>
                                                    <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '4px', maxWidth: '180px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={order.deliveryAddress}>
                                                        {order.deliveryAddress}
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>
                                                    {order.items?.length || 0} item(s)
                                                </td>
                                                <td style={{ padding: '16px 20px', fontWeight: '800', color: 'var(--text)' }}>
                                                    {formatMoney(order.totalAmount)}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '6px 10px', background: payStyle.bg, color: payStyle.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {order.paymentStatus || "PENDING"}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '6px 10px', background: statusStyle.bg, color: statusStyle.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    {order.vehicle ? (
                                                        <div>
                                                            <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{order.vehicle.registrationNumber || "Assigned"}</div>
                                                            <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '2px' }}>{order.driver}</div>
                                                        </div>
                                                    ) : (
                                                        <span style={{ padding: '4px 10px', background: '#f4f7f5', color: '#68766f', borderRadius: '6px', fontSize: '12px', fontWeight: '600' }}>Not assigned</span>
                                                    )}
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>
                                                    {formatDate(order.orderDate)}
                                                </td>
                                                <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                        {action && (
                                                            <button
                                                                onClick={() => updateStatus(order._id, action)}
                                                                disabled={updating === order._id}
                                                                style={{ padding: '8px 12px', background: 'var(--green)', color: 'white', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: updating === order._id ? 'wait' : 'pointer' }}
                                                            >
                                                                {updating === order._id ? "..." : actionLabel(order.status)}
                                                            </button>
                                                        )}
                                                        {!action && (
                                                            <span style={{ color: 'var(--green)', fontWeight: '700', fontSize: '12px', display: 'flex', alignItems: 'center' }}>✓ Done</span>
                                                        )}
                                                        <button
                                                            onClick={() => setSelectedOrder(order)}
                                                            style={{ padding: '8px 12px', background: '#f4f7f5', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                                                        >
                                                            View
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* ORDER DETAILS MODAL */}
                {selectedOrder && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17, 30, 24, 0.4)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setSelectedOrder(null)}>
                        <div style={{ background: 'white', width: '100%', maxWidth: '560px', borderRadius: '20px', maxHeight: '90vh', overflowY: 'auto', padding: '24px' }} onClick={e => e.stopPropagation()}>
                            
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                                <div>
                                    <h2 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '22px' }}>Order Details</h2>
                                    <span style={{ color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>{selectedOrder.orderId}</span>
                                </div>
                                <button onClick={() => setSelectedOrder(null)} style={{ width: '36px', height: '36px', borderRadius: '10px', border: 'none', background: '#f3f6f4', cursor: 'pointer', fontSize: '20px' }}>×</button>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Customer</div>
                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.customer}</div>
                                </div>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Order Date</div>
                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{formatDate(selectedOrder.orderDate)}</div>
                                </div>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Payment Method</div>
                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.paymentMethod || "—"}</div>
                                </div>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Payment Status</div>
                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.paymentStatus || "PENDING"}</div>
                                </div>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Order Status</div>
                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.status}</div>
                                </div>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Total Amount</div>
                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{formatMoney(selectedOrder.totalAmount)}</div>
                                </div>
                            </div>

                            <h4 style={{ margin: '0 0 12px', fontSize: '14px', color: 'var(--text)' }}>Ordered Products</h4>
                            <div style={{ background: '#f8faf9', borderRadius: '10px', padding: '12px', marginBottom: '24px' }}>
                                {selectedOrder.items?.map((item, index) => (
                                    <div key={item._id || index} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: index !== selectedOrder.items.length - 1 ? '1px solid #edf1ee' : 'none', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text)' }}>{item.productId?.name || "Product"} × {item.quantity}</span>
                                        <strong style={{ color: 'var(--text)' }}>{formatMoney(Number(item.price) * Number(item.quantity))}</strong>
                                    </div>
                                ))}
                            </div>

                            <h4 style={{ margin: '0 0 12px', fontSize: '14px', color: 'var(--text)' }}>Delivery Information</h4>
                            <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px', marginBottom: '12px' }}>
                                <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Address</div>
                                <div style={{ fontWeight: '600', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.deliveryAddress}</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Vehicle</div>
                                    <div style={{ fontWeight: '600', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.vehicle?.registrationNumber || "Not assigned"}</div>
                                </div>
                                <div style={{ background: '#f8faf9', padding: '12px', borderRadius: '10px' }}>
                                    <div style={{ color: 'var(--text-light)', fontSize: '11px', fontWeight: '700', marginBottom: '4px' }}>Driver</div>
                                    <div style={{ fontWeight: '600', color: 'var(--text)', fontSize: '13px' }}>{selectedOrder.driver || "Not assigned"}</div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                                <button onClick={() => setSelectedOrder(null)} style={{ height: '44px', padding: '0 20px', borderRadius: '10px', border: '1px solid var(--border)', background: 'white', fontWeight: '600', cursor: 'pointer' }}>Close</button>
                                {nextAction(selectedOrder.status) && (
                                    <button className="primary-button" disabled={updating === selectedOrder._id} onClick={() => updateStatus(selectedOrder._id, nextAction(selectedOrder.status))} style={{ height: '44px' }}>
                                        {actionLabel(selectedOrder.status)}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

export default Orders;