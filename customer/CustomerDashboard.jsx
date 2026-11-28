import { useEffect, useState } from "react";

export default function CustomerDashboard({ cart, setCart }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCheckout, setShowCheckout] = useState(false);
    const [address, setAddress] = useState("");
    const [placingOrder, setPlacingOrder] = useState(false);

    useEffect(() => {
        // We will replace this with real backend fetch later. For now, using mock data.
        const mockProducts = [
            { _id: "1", name: "Basmati Rice", category: "Groceries", price: 120, image: "", quantity: 50 },
            { _id: "2", name: "Fresh Milk", category: "Dairy", price: 60, image: "", quantity: 20 },
            { _id: "3", name: "Cooking Oil", category: "Groceries", price: 150, image: "", quantity: 30 },
            { _id: "4", name: "Apples", category: "Fruits", price: 90, image: "", quantity: 15 },
        ];
        
        setTimeout(() => {
            setProducts(mockProducts);
            setLoading(false);
        }, 500);
    }, []);

    const addToCart = (product) => {
        setCart((prev) => {
            const existing = prev.find(item => item._id === product._id);
            if (existing) {
                return prev.map(item => item._id === product._id ? { ...item, qty: item.qty + 1 } : item);
            }
            return [...prev, { ...product, qty: 1 }];
        });
    };

    const removeFromCart = (id) => {
        setCart((prev) => prev.filter(item => item._id !== id));
    };

    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    const handlePlaceOrder = (e) => {
        e.preventDefault();
        setPlacingOrder(true);
        // Simulate API call
        setTimeout(() => {
            alert(`Order placed successfully for ₹${cartTotal.toFixed(2)}! Delivery to: ${address}`);
            setCart([]);
            setShowCheckout(false);
            setAddress("");
            setPlacingOrder(false);
        }, 1500);
    };

    if (loading) return <div style={{ padding: '50px', textAlign: 'center' }}>Loading catalog...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '30px' }}>
                <div>
                    <h2 style={{ fontFamily: 'Manrope, sans-serif', fontSize: '32px', margin: '0 0 10px', letterSpacing: '-1px' }}>Fresh Products</h2>
                    <p style={{ color: 'var(--text-light)', margin: 0 }}>Add items to your cart and checkout instantly.</p>
                </div>
                
                {/* Floating Cart Summary */}
                {cart.length > 0 && (
                    <div style={{ background: 'white', padding: '16px 24px', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
                        <div>
                            <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-light)', fontWeight: '600' }}>Cart Total</span>
                            <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text)' }}>₹{cartTotal.toFixed(2)}</span>
                        </div>
                        <button onClick={() => setShowCheckout(true)} className="primary-button" style={{ height: '44px' }}>Checkout →</button>
                    </div>
                )}
            </div>

            {/* PRODUCT GRID */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '24px' }}>
                {products.map(product => (
                    <div key={product._id} style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border)', overflow: 'hidden', transition: 'transform 0.2s', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ height: '180px', background: '#f4f7f5', display: 'grid', placeItems: 'center', fontSize: '40px' }}>
                            {product.image ? <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : "🛍️"}
                        </div>
                        <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            <div>
                                <h3 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: '700' }}>{product.name}</h3>
                                <p style={{ margin: '0 0 16px', fontSize: '13px', color: 'var(--text-light)' }}>{product.category}</p>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--green)' }}>₹{product.price}</span>
                                <button onClick={() => addToCart(product)} style={{ background: '#e8f5ed', color: 'var(--green)', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}>
                                    + Add
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* CART REVIEW MODAL */}
            {showCheckout && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(17,30,24,0.4)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                    <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px', padding: '30px' }}>
                        <h2 style={{ margin: '0 0 20px', fontFamily: 'Manrope, sans-serif' }}>Review Your Order</h2>
                        
                        <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '20px' }}>
                            {cart.map(item => (
                                <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                    <div>
                                        <div style={{ fontWeight: '600', fontSize: '14px' }}>{item.name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>Qty: {item.qty} × ₹{item.price}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <strong style={{ fontSize: '14px' }}>₹{item.qty * item.price}</strong>
                                        <button onClick={() => removeFromCart(item._id)} style={{ background: '#ffeded', color: '#c34747', border: 'none', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: '700' }}>Remove</button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handlePlaceOrder}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '700', color: '#35483f' }}>Delivery Address</label>
                            <textarea 
                                required 
                                value={address} 
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="Enter your full delivery address..."
                                style={{ width: '100%', height: '80px', padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', marginBottom: '20px', resize: 'none' }}
                            />

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-light)' }}>Total to Pay</span>
                                <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--green)' }}>₹{cartTotal.toFixed(2)}</span>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button type="button" onClick={() => setShowCheckout(false)} style={{ flex: 1, height: '48px', borderRadius: '10px', border: '1px solid var(--border)', background: 'white', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" disabled={placingOrder} className="primary-button" style={{ flex: 2, height: '48px' }}>
                                    {placingOrder ? "Processing..." : "Place Order & Pay"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}