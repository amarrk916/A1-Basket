import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api/client";

// Helper to load Razorpay Script dynamically
const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
};

export default function CustomerDashboard({ cart, setCart }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [showCheckout, setShowCheckout] = useState(false);
    const [address, setAddress] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [placingOrder, setPlacingOrder] = useState(false);
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    useEffect(() => {
        let isCurrent = true;

        const fetchProducts = async () => {
            try {
                const data = await apiRequest("/products");
                if (!Array.isArray(data)) {
                    throw new Error("The shop returned invalid product data.");
                }
                if (isCurrent) setProducts(data);
            } catch (err) {
                console.error("Error fetching products:", err);
                if (isCurrent) {
                    setError(err.message || "Failed to load products. Please try again later.");
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };
        fetchProducts();

        return () => {
            isCurrent = false;
        };
    }, [reloadKey]);

    const retryProductLoad = () => {
        setError(null);
        setLoading(true);
        setReloadKey((current) => current + 1);
    };

    const categories = useMemo(
        () => [...new Set(products.map((product) => product.category?.trim()).filter(Boolean))]
            .sort((left, right) => left.localeCompare(right)),
        [products]
    );

    const filteredProducts = useMemo(() => {
        const searchTerm = search.trim().toLowerCase();
        return products.filter((product) => {
            const matchesSearch = !searchTerm ||
                product.name?.toLowerCase().includes(searchTerm) ||
                product.productId?.toLowerCase().includes(searchTerm) ||
                product.category?.toLowerCase().includes(searchTerm);
            const matchesCategory =
                selectedCategory === "All" || product.category === selectedCategory;
            return matchesSearch && matchesCategory;
        });
    }, [products, search, selectedCategory]);

    const addToCart = (product) => {
        setCart((prev) => {
            const availableQuantity = Number(product.quantity);
            if (!Number.isFinite(availableQuantity) || availableQuantity <= 0) {
                return prev;
            }

            const existing = prev.find(item => item._id === product._id);
            if (existing) {
                if (existing.qty >= availableQuantity) {
                    return prev;
                }
                return prev.map(item => item._id === product._id ? { ...item, qty: item.qty + 1 } : item);
            }
            return [...prev, { ...product, qty: 1 }];
        });
    };

    const removeFromCart = (id) => {
        setCart((prev) => prev.filter(item => item._id !== id));
    };

    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    const saveOrderToDatabase = async (paymentStatus, method) => {
        try {
            const formattedItems = cart.map(item => ({
                productId: item._id,
                quantity: item.qty,
                price: item.price
            }));

            // Get the logged in user's name, fallback to Guest
            const userString = sessionStorage.getItem("ai_basket_user");
            const userObj = userString ? JSON.parse(userString) : null;
            const customerName = userObj?.name || userObj?.email || "Guest Customer";

            await apiRequest("/orders", {
                method: "POST",
                body: JSON.stringify({
                    customer: customerName, // Uses the actual logged in user
                    items: formattedItems,
                    totalAmount: cartTotal,
                    address: address, 
                    paymentStatus: paymentStatus,
                    paymentMethod: method === "ONLINE" ? "RAZORPAY" : "COD"
                })
            });
            
            alert(`Order placed successfully for ₹${cartTotal.toFixed(2)}!\nPayment: ${method}`);
            setCart([]);
            setShowCheckout(false);
            setAddress("");
        } catch (err) {
            console.error("Backend Order Save Error:", err);
            alert("Payment went through, but database save failed: " + err.message);
        }
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        setPlacingOrder(true);
        
        try {
            if (paymentMethod === "COD") {
                await saveOrderToDatabase("PENDING", "COD");
            } 
            else if (paymentMethod === "ONLINE") {
                const isScriptLoaded = await loadRazorpayScript();
                if (!isScriptLoaded) {
                    alert("Razorpay SDK failed to load. Are you online?");
                    setPlacingOrder(false);
                    return;
                }

                const paymentOrder = await apiRequest("/payment/create-order", {
                    method: "POST",
                    body: JSON.stringify({ amount: cartTotal })
                });

                const options = {
                    key: "rzp_test_U5EnLfvN6Uz18X", // Your Key ID
                    amount: paymentOrder.amount,
                    currency: paymentOrder.currency,
                    name: "AI Basket Store",
                    description: "Grocery Purchase",
                    order_id: paymentOrder.id,
                    handler: async function (response) {
                        try {
                            await apiRequest("/payment/verify-payment", {
                                method: "POST",
                                body: JSON.stringify({
                                    razorpay_order_id: response.razorpay_order_id,
                                    razorpay_payment_id: response.razorpay_payment_id,
                                    razorpay_signature: response.razorpay_signature,
                                })
                            });

                            await saveOrderToDatabase("PAID", "ONLINE");
                        } catch (err) {
                            alert("Payment verification failed: " + err.message);
                        } finally {
                            setPlacingOrder(false);
                        }
                    },
                    prefill: {
                        name: "Customer",
                        email: "customer@example.com",
                    },
                    theme: {
                        color: "#2e7d32",
                    },
                    modal: {
                        ondismiss: function() {
                            setPlacingOrder(false);
                        }
                    }
                };

                const rzp = new window.Razorpay(options);
                rzp.open();
            }
        } catch (err) {
            alert("Failed to place order: " + err.message);
            setPlacingOrder(false);
        }
    };

    if (loading) {
        return (
            <div className="shop-state-panel" role="status">
                <span className="shop-loading-spinner" aria-hidden="true" />
                <h2>Getting the good stuff ready</h2>
                <p>Loading today’s fresh picks for you.</p>
            </div>
        );
    }

    if (error) {
        return (
            <section className="shop-state-panel" role="alert">
                <span className="shop-state-icon" aria-hidden="true">!</span>
                <h2>We couldn’t reach the shop</h2>
                <p>{error}</p>
                <button type="button" onClick={retryProductLoad}>Try again</button>
            </section>
        );
    }

    return (
        <div className="shop-page">
            <section className="shop-hero">
                <div className="shop-hero-copy">
                    <p className="shop-hero-kicker">GOOD FOOD, RIGHT AROUND THE CORNER</p>
                    <h1>Fresh groceries.<br /><span>Happier everyday.</span></h1>
                    <p className="shop-hero-description">
                        Discover your daily favourites and get your basket ready in just a few clicks.
                    </p>
                    <a className="shop-hero-cta" href="#shop-catalog">
                        Explore the shop <span aria-hidden="true">↓</span>
                    </a>
                    <div className="shop-hero-highlights">
                        <span>Fresh picks</span>
                        <span>Easy checkout</span>
                        <span>Order tracking</span>
                    </div>
                </div>
                <div className="shop-hero-art" aria-hidden="true">
                    <div className="shop-hero-orbit">
                        <span>🥬</span>
                        <span>🍊</span>
                        <span>🥑</span>
                    </div>
                    <div className="shop-hero-logo">
                        <img src="/a1-basket-logo.png" alt="" />
                    </div>
                    <span className="shop-hero-sticker">FRESH<br />DAILY</span>
                </div>
            </section>

            <div className="shop-section-heading" id="shop-catalog">
                <div>
                    <p className="shop-section-kicker">A1 BASKET SELECTION</p>
                    <h2>Fresh picks for you</h2>
                    <p>Choose your favourites and build a basket that feels good.</p>
                </div>
                
                {cart.length > 0 && (
                    <div className="shop-cart-summary">
                        <div>
                            <span>Cart total</span>
                            <strong>₹{cartTotal.toFixed(2)}</strong>
                        </div>
                        <button onClick={() => setShowCheckout(true)} className="primary-button">Checkout <span aria-hidden="true">→</span></button>
                    </div>
                )}
            </div>

            <div className="shop-catalog-toolbar">
                <label className="shop-search">
                    <span aria-hidden="true">⌕</span>
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search products, categories, or product ID"
                        aria-label="Search products"
                    />
                </label>
                <label className="shop-category-filter">
                    <span>Category</span>
                    <select
                        value={selectedCategory}
                        onChange={(event) => setSelectedCategory(event.target.value)}
                        aria-label="Filter by category"
                    >
                        <option value="All">All categories</option>
                        {categories.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </label>
                <span className="shop-results-count">
                    {filteredProducts.length} of {products.length} products
                </span>
            </div>
            <p className="catalog-image-note">
                Images may be illustrative. Photo credits and licenses are shown when required; stock photos are from{" "}
                <a href="https://www.pexels.com/license/" target="_blank" rel="noreferrer">Pexels</a>.
            </p>

            {products.length === 0 ? (
                <div style={{ padding: '50px', textAlign: 'center', background: 'white', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <h3 style={{ margin: '0 0 10px', color: 'var(--text-light)' }}>The shop catalog is empty</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)' }}>Products added to store inventory will appear here.</p>
                </div>
            ) : filteredProducts.length === 0 ? (
                <div style={{ padding: '50px', textAlign: 'center', background: 'white', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <h3 style={{ margin: '0 0 10px', color: 'var(--text-light)' }}>No matching products</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)' }}>Try a different search or category.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '24px' }}>
                    {filteredProducts.map(product => {
                        const stock = Number(product.quantity) || 0;
                        const cartQuantity = cart.find((item) => item._id === product._id)?.qty || 0;
                        const isOutOfStock = stock <= 0;
                        const cartAtStockLimit = cartQuantity >= stock;

                        return (
                        <div key={product._id} className="shop-product-card" style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            
                            <div style={{ height: '220px', width: '100%', background: '#f4f7f5', overflow: 'hidden', position: 'relative' }}>
                                {product.image && (
                                    <img
                                        src={product.image} 
                                        alt={product.name} 
                                        loading="lazy"
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: product.imageFit === "contain" ? "contain" : "cover",
                                            padding: product.imageFit === "contain" ? '10px' : 0,
                                            display: 'block'
                                        }}
                                        onError={(event) => {
                                            event.currentTarget.style.display = "none";
                                            const fallback = event.currentTarget.nextElementSibling;
                                            if (fallback) fallback.style.display = "flex";
                                        }}
                                    />
                                )}
                                <div
                                    aria-hidden="true"
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        display: product.image ? 'none' : 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '40px'
                                    }}
                                >
                                    🛍️
                                </div>
                                {product.imageAttribution && product.imageSource && product.imageLicense && (
                                    <div className="product-image-credit">
                                        <a href={product.imageSource} target="_blank" rel="noreferrer">
                                            Photo: {product.imageAttribution}
                                        </a>
                                        {" · "}
                                        <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
                                            {product.imageLicense}
                                        </a>
                                    </div>
                                )}
                            </div>

                            <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                <div>
                                    <h3 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: '700', color: 'var(--text)' }}>{product.name}</h3>
                                    <p style={{ margin: '0 0 16px', fontSize: '13px', color: 'var(--text-light)' }}>{product.category || "General"}</p>
                                    <span className={`product-stock-badge${isOutOfStock ? " unavailable" : ""}`}>
                                        {isOutOfStock ? "Out of stock" : `${stock} in stock`}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--green)' }}>₹{product.price}</span>
                                    <button
                                        onClick={() => addToCart(product)}
                                        disabled={isOutOfStock || cartAtStockLimit}
                                        style={{
                                            background: isOutOfStock || cartAtStockLimit ? '#f0f1f0' : '#e8f5ed',
                                            color: isOutOfStock || cartAtStockLimit ? '#79817c' : 'var(--green)',
                                            border: 'none',
                                            padding: '8px 16px',
                                            borderRadius: '8px',
                                            fontWeight: '700',
                                            cursor: isOutOfStock || cartAtStockLimit ? 'not-allowed' : 'pointer',
                                            fontSize: '13px'
                                        }}
                                    >
                                        {isOutOfStock ? "Unavailable" : cartAtStockLimit ? "Stock limit reached" : "+ Add"}
                                    </button>
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            )}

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

                            <label style={{ display: 'block', marginBottom: '10px', fontSize: '13px', fontWeight: '700', color: '#35483f' }}>Payment Method</label>
                            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                                <div 
                                    onClick={() => setPaymentMethod("COD")}
                                    style={{ flex: 1, padding: '12px', border: `2px solid ${paymentMethod === "COD" ? 'var(--green)' : 'var(--border)'}`, borderRadius: '10px', cursor: 'pointer', textAlign: 'center', fontWeight: '600', background: paymentMethod === "COD" ? '#f4f9f6' : 'white' }}
                                >
                                    Cash on Delivery
                                </div>
                                <div 
                                    onClick={() => setPaymentMethod("ONLINE")}
                                    style={{ flex: 1, padding: '12px', border: `2px solid ${paymentMethod === "ONLINE" ? 'var(--green)' : 'var(--border)'}`, borderRadius: '10px', cursor: 'pointer', textAlign: 'center', fontWeight: '600', background: paymentMethod === "ONLINE" ? '#f4f9f6' : 'white' }}
                                >
                                    Pay Online
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-light)' }}>Total to Pay</span>
                                <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--green)' }}>₹{cartTotal.toFixed(2)}</span>
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button type="button" onClick={() => setShowCheckout(false)} style={{ flex: 1, height: '48px', borderRadius: '10px', border: '1px solid var(--border)', background: 'white', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" disabled={placingOrder} className="primary-button" style={{ flex: 2, height: '48px' }}>
                                    {placingOrder ? "Processing..." : paymentMethod === "ONLINE" ? "Pay Now" : "Place Order"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}