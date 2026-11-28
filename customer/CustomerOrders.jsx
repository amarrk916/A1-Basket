import { useEffect, useState } from "react";

export default function CustomerOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Mock data for now. We will replace with real API later.
        const mockOrders = [
            { _id: "o1", orderId: "ORD-8472", status: "OUT FOR DELIVERY", totalAmount: 350, driver: "Rahul", vehicle: "KA01AB1234", date: new Date().toISOString() },
            { _id: "o2", orderId: "ORD-8471", status: "DELIVERED", totalAmount: 120, driver: "Prajwal", vehicle: "KA02CD5678", date: new Date(Date.now() - 86400000).toISOString() },
        ];
        setTimeout(() => {
            setOrders(mockOrders);
            setLoading(false);
        }, 500);
    }, []);

    const getStatusStep = (status) => {
        const steps = ["PLACED", "PACKED", "OUT FOR DELIVERY", "DELIVERED"];
        return steps.indexOf(status);
    };

    if (loading) return <div style={{ padding: '50px', textAlign: 'center' }}>Loading orders...</div>;

    return (
        <div>
            <div style={{ marginBottom: '30px' }}>
                <h2 style={{ fontFamily: 'Manrope, sans-serif', fontSize: '32px', margin: '0 0 10px', letterSpacing: '-1px' }}>Track Orders</h2>
                <p style={{ color: 'var(--text-light)', margin: 0 }}>View your order history and live delivery status.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {orders.length === 0 ? (
                    <div style={{ background: 'white', padding: '50px', textAlign: 'center', borderRadius: '16px', border: '1px solid var(--border)', color: 'var(--text-light)' }}>
                        You haven't placed any orders yet.
                    </div>
                ) : (
                    orders.map(order => {
                        const currentStep = getStatusStep(order.status);
                        
                        return (
                            <div key={order._id} style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border)', padding: '30px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontFamily: 'Manrope, sans-serif' }}>{order.orderId}</h3>
                                        <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>Placed on {new Date(order.date).toLocaleDateString()}</span>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text)' }}>₹{order.totalAmount}</div>
                                        <span style={{ fontSize: '12px', fontWeight: '700', padding: '4px 10px', borderRadius: '20px', background: order.status === "DELIVERED" ? "#e8f5ed" : "#eaf1ff", color: order.status === "DELIVERED" ? "var(--green)" : "#3b76bd" }}>
                                            {order.status}
                                        </span>
                                    </div>
                                </div>

                                {/* Tracking Timeline */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', margin: '30px 0' }}>
                                    <div style={{ position: 'absolute', top: '12px', left: 0, right: 0, height: '2px', background: '#edf1ee', zIndex: 0 }}></div>
                                    <div style={{ position: 'absolute', top: '12px', left: 0, width: `${(currentStep / 3) * 100}%`, height: '2px', background: 'var(--green)', zIndex: 0, transition: 'width 0.3s' }}></div>

                                    {["Placed", "Packed", "Out for Delivery", "Delivered"].map((step, index) => (
                                        <div key={step} style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: index <= currentStep ? 'var(--green)' : '#edf1ee', color: index <= currentStep ? 'white' : 'var(--text-light)', display: 'grid', placeItems: 'center', fontSize: '12px', fontWeight: '800' }}>
                                                {index <= currentStep ? "✓" : index + 1}
                                            </div>
                                            <span style={{ fontSize: '11px', fontWeight: '600', color: index <= currentStep ? 'var(--text)' : 'var(--text-light)' }}>{step}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Delivery Details */}
                                <div style={{ background: '#f8faf9', padding: '16px', borderRadius: '12px', display: 'flex', gap: '40px' }}>
                                    <div>
                                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-light)', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>Assigned Driver</span>
                                        <span style={{ fontSize: '14px', fontWeight: '600' }}>{order.driver || "Assigning..."}</span>
                                    </div>
                                    <div>
                                        <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-light)', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>Delivery Vehicle</span>
                                        <span style={{ fontSize: '14px', fontWeight: '600' }}>{order.vehicle || "Assigning..."}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}