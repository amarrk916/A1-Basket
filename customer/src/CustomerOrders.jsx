import { useEffect, useState } from "react";

export default function CustomerOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const token = sessionStorage.getItem("ai_basket_token");
                const response = await fetch("https://a1-basket-backend.onrender.com/api/orders", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const data = await response.json();
                setOrders(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Failed to fetch orders:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchOrders();
    }, []);

    return (
        <div style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '28px', margin: '0 0 8px', color: '#0f172a' }}>My Orders</h2>
            <p style={{ margin: '0 0 30px', color: '#64748b' }}>Track your recent purchases.</p>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '50px', color: '#64748b' }}>Loading orders...</div>
            ) : orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ margin: '0 0 10px', color: '#0f172a' }}>No orders yet</h3>
                    <p style={{ margin: 0, color: '#64748b' }}>Your past orders will appear here.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {orders.map((order) => (
                        <div key={order._id} style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontWeight: '700', fontSize: '16px', color: '#0f172a', marginBottom: '4px' }}>Order #{order.orderId}</div>
                                <div style={{ color: '#64748b', fontSize: '14px' }}>Total: ₹{order.totalAmount}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <span style={{ padding: '6px 12px', background: order.status === 'DELIVERED' ? '#dcfce7' : '#fef3c7', color: order.status === 'DELIVERED' ? '#16a34a' : '#d97706', borderRadius: '20px', fontSize: '12px', fontWeight: '700' }}>
                                    {order.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}