import { useEffect, useState } from "react";
import { apiRequest } from "./api/client";

export default function CustomerOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const data = await apiRequest("/orders");
                setOrders(Array.isArray(data) ? data : []);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching orders:", err);
                setError(err.message || "Failed to load orders.");
                setLoading(false);
            }
        };
        fetchOrders();
    }, []);

    const getStatusStep = (status) => {
        const steps = ["PLACED", "PACKED", "OUT FOR DELIVERY", "DELIVERED"];
        const index = steps.indexOf(status);
        return index >= 0 ? index : 0; 
    };

    if (loading) return <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading your orders...</div>;
    if (error) return <div style={{ padding: '50px', textAlign: 'center', color: 'red' }}>{error}</div>;

    return (
        <div style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontFamily: 'Manrope, sans-serif', fontSize: '32px', margin: '0 0 10px', letterSpacing: '-1px' }}>Track Orders</h2>
            <p style={{ color: 'var(--text-light)', margin: '0 0 30px' }}>View your order history and live delivery status.</p>

            {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', background: 'white', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <h3 style={{ margin: '0 0 10px', color: 'var(--text)' }}>No orders yet</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)' }}>You haven't placed any orders yet.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {orders.map((order, index) => {
                        // Safeguards
                        const currentStep = getStatusStep(order?.status);
                        const orderDate = order?.orderDate || order?.createdAt;
                        const displayDate = orderDate ? new Date(orderDate).toLocaleDateString() : "Unknown Date";
                        
                        return (
                            // FIX: Replaced Math.random() with index. Math.random() breaks React!
                            <div key={order?._id || `order-${index}`} style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border)', padding: '30px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontFamily: 'Manrope, sans-serif' }}>{order?.orderId || "Order"}</h3>
                                        <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>Placed on {displayDate}</span>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text)' }}>₹{order?.totalAmount || 0}</div>
                                        <span style={{ fontSize: '12px', fontWeight: '700', padding: '4px 10px', borderRadius: '20px', background: order?.paymentStatus === "PAID" ? "#e8f5ed" : "#fff3d7", color: order?.paymentStatus === "PAID" ? "var(--green)" : "#b47c08" }}>
                                            {order?.paymentStatus || "PENDING"}
                                        </span>
                                    </div>
                                </div>

                                {/* Tracking Timeline */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', margin: '30px 0' }}>
                                    <div style={{ position: 'absolute', top: '12px', left: 0, right: 0, height: '2px', background: '#edf1ee', zIndex: 0 }}></div>
                                    <div style={{ position: 'absolute', top: '12px', left: 0, width: `${(currentStep / 3) * 100}%`, height: '2px', background: 'var(--green)', zIndex: 0, transition: 'width 0.3s' }}></div>

                                    {["Placed", "Packed", "Out for Delivery", "Delivered"].map((step, stepIndex) => (
                                        <div key={step} style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: stepIndex <= currentStep ? 'var(--green)' : '#edf1ee', color: stepIndex <= currentStep ? 'white' : 'var(--text-light)', display: 'grid', placeItems: 'center', fontSize: '12px', fontWeight: '800' }}>
                                                {stepIndex <= currentStep ? "✓" : stepIndex + 1}
                                            </div>
                                            <span style={{ fontSize: '11px', fontWeight: '600', color: stepIndex <= currentStep ? 'var(--text)' : 'var(--text-light)' }}>{step}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Delivery Details */}
                                <div style={{ background: '#f8faf9', padding: '16px', borderRadius: '12px', display: 'flex', gap: '40px' }}>
                                    <div>
                                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-light)', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>Delivery Address</span>
                                        <span style={{ fontSize: '14px', fontWeight: '600' }}>{order?.deliveryAddress || "N/A"}</span>
                                    </div>
                                    <div>
                                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-light)', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>Payment Method</span>
                                        <span style={{ fontSize: '14px', fontWeight: '600' }}>{order?.paymentMethod || "N/A"}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}