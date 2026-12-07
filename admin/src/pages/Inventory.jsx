import { useEffect, useMemo, useState, useCallback, useRef } from "react";

const API = "https://a1-basket-backend.onrender.com/api";
const getToken = () => sessionStorage.getItem("ai_basket_token");

async function apiRequest(path, options = {}) {
    const token = getToken();
    const response = await fetch(`${API}${path}`, {
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
}

function getNextExpiryDate(product) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfWindow = new Date(today);
    endOfWindow.setDate(endOfWindow.getDate() + 30);
    endOfWindow.setHours(23, 59, 59, 999);

    const batchDates = (product.stockBatches || [])
        .filter((batch) => Number(batch.quantity) > 0 && batch.expiryDate)
        .map((batch) => new Date(batch.expiryDate))
        .filter((date) => Number.isFinite(date.getTime()));
    const expiryDates = batchDates.length > 0
        ? batchDates
        : product.expiryDate
            ? [new Date(product.expiryDate)]
            : [];

    return expiryDates
        .filter((date) =>
            Number.isFinite(date.getTime()) &&
            date >= today &&
            date <= endOfWindow
        )
        .sort((left, right) => left - right)[0] || null;
}

function getRealStatus(product) {
    const quantity = Number(product.quantity || 0);
    const minimum = Number(product.minimumStock || 0);

    if (quantity <= 0) return "Out of Stock";
    if (quantity <= minimum) return "Low Stock";
    if (getNextExpiryDate(product)) return "Near Expiry";

    return "Healthy";
}

function Inventory() {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [status, setStatus] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingProducts, setUpdatingProducts] = useState({});
    const updatingProductIds = useRef(new Set());

    const loadInventory = useCallback(async (signal) => {
        try {
            setError("");
            const data = await apiRequest("/products", { signal });
            const productList = Array.isArray(data) ? data : data?.products;
            if (!Array.isArray(productList)) {
                throw new Error("The server returned invalid inventory data.");
            }
            if (!signal?.aborted) {
                setProducts(productList);
            }
        } catch (err) {
            if (err.name === "AbortError" || signal?.aborted) return;
            console.error("Failed to load inventory:", err);
            setError(err.message || "Unable to load inventory.");
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const timeout = setTimeout(() => loadInventory(controller.signal), 0);
        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [loadInventory]);

    const categories = useMemo(() => {
        const cats = ["All", ...new Set(products.map((item) => item.category).filter(Boolean))];
        return cats;
    }, [products]);

    const filteredProducts = useMemo(() => {
        return products.filter((product) => {
            const matchesSearch =
                product.name?.toLowerCase().includes(search.toLowerCase()) ||
                product.productId?.toLowerCase().includes(search.toLowerCase());

            const matchesCategory = category === "All" || product.category === category;
            const realStatus = getRealStatus(product);
            const matchesStatus = status === "All" || realStatus === status;

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [products, search, category, status]);

    // Stats
    const totalProducts = products.length;
    const totalUnits = products.reduce((total, p) => total + Number(p.quantity || 0), 0);
    const lowStock = products.filter((p) => getRealStatus(p) === "Low Stock").length;
    const outOfStock = products.filter((p) => getRealStatus(p) === "Out of Stock").length;
    const nearExpiry = products.filter((p) => getRealStatus(p) === "Near Expiry").length;
    
    const healthyCount = products.filter((p) => getRealStatus(p) === "Healthy").length;
    const healthPercentage = totalProducts === 0 ? 0 : Math.round((healthyCount / totalProducts) * 100);

    const updateStock = async (product, change) => {
        if (updatingProductIds.current.has(product._id)) return;
        const newQuantity = Number(product.quantity || 0) + change;
        if (newQuantity < 0) return;

        updatingProductIds.current.add(product._id);
        setUpdatingProducts((current) => ({ ...current, [product._id]: true }));

        // Optimistic UI update
        setProducts((current) =>
            current.map((item) => item._id === product._id ? { ...item, quantity: newQuantity } : item)
        );

        try {
            await apiRequest(`/products/${product._id}/stock`, {
                method: "PATCH",
                body: JSON.stringify({ quantity: newQuantity })
            });
            // Reload to get exact backend status and data
            loadInventory();
        } catch (err) {
            console.error("Stock update error:", err);
            alert(err.message || "Unable to update stock.");
            loadInventory(); // Revert on failure
        } finally {
            updatingProductIds.current.delete(product._id);
            setUpdatingProducts((current) => {
                const next = { ...current };
                delete next[product._id];
                return next;
            });
        }
    };

    const getStatusColor = (statusStr) => {
        if (statusStr === "Healthy") return { bg: "#e8f5ed", text: "#147a55", dot: "#22a66f" };
        if (statusStr === "Low Stock") return { bg: "#fff2d4", text: "#9c6b04", dot: "#e6a917" };
        if (statusStr === "Out of Stock") return { bg: "#fbe8e6", text: "#c8544c", dot: "#e15e55" };
        if (statusStr === "Near Expiry") return { bg: "#f1ecff", text: "#7959bb", dot: "#8968cf" };
        return { bg: "#f1f6f3", text: "#68766f", dot: "#68766f" };
    };

    const getProgressWidth = (product) => {
        const min = Number(product.minimumStock || 0);
        if (min === 0) return 100;
        const max = min * 2; // visually, 2x minimum is full bar
        return Math.min(100, Math.round((Number(product.quantity) / max) * 100));
    };

    const getProgressColor = (statusStr) => {
        if (statusStr === "Healthy") return "#20ae79";
        if (statusStr === "Low Stock") return "#e8a03b";
        if (statusStr === "Out of Stock") return "#e36060";
        if (statusStr === "Near Expiry") return "#8b6ad0";
        return "#20ae79";
    };

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Inventory / Stock Management
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Inventory
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Monitor stock levels, expiry dates and inventory health.
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={loadInventory}>Retry</button>
                    </div>
                )}

                {/* STATS GRID */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontSize: '20px' }}>◇</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Products</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{totalProducts}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f1fc', color: '#4e8edc', display: 'grid', placeItems: 'center', fontSize: '20px' }}>▤</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Stock</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{totalUnits}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3d7', color: '#b47c08', display: 'grid', placeItems: 'center', fontSize: '20px' }}>!</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Low Stock</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{lowStock}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fbe9e7', color: '#d85d54', display: 'grid', placeItems: 'center', fontSize: '20px' }}>×</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Out of Stock</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{outOfStock}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#f6f1ff', color: '#8563cb', display: 'grid', placeItems: 'center', fontSize: '20px' }}>⌛</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Near Expiry</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{nearExpiry}</div>
                        </div>
                    </div>
                </div>

                {/* HEALTH CARD */}
                <div style={{ background: '#f1faf6', border: '1px solid #dcefe5', borderRadius: '16px', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#d9f4e7', color: '#159965', display: 'grid', placeItems: 'center', fontSize: '20px', fontWeight: '800' }}>✓</div>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '15px', color: '#214c3b', fontWeight: '700' }}>Inventory Health</h3>
                            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#789188' }}>Keep your stock levels above the minimum threshold to avoid delays.</p>
                        </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: '#168d60' }}>{healthPercentage}%</div>
                        <div style={{ fontSize: '11px', color: '#82918a', fontWeight: '600', textTransform: 'uppercase' }}>Healthy stock</div>
                    </div>
                </div>

                {/* TOOLBAR */}
                <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', borderBottomLeftRadius: 0, borderBottomRightRadius: 0, padding: '20px', borderBottom: 'none', display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#fbfcfb', border: '1px solid var(--border)', padding: '0 16px', height: '44px', borderRadius: '12px', flex: '1 1 300px', maxWidth: '400px' }}>
                        <span style={{ color: '#9aa49f', fontSize: '18px' }}>⌕</span>
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search products or SKU..."
                            style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', height: '100%', fontSize: '13px' }}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}>
                            {categories.map((item) => <option value={item} key={item}>{item === "All" ? "All Categories" : item}</option>)}
                        </select>
                        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}>
                            <option value="All">All Status</option>
                            <option value="Healthy">Healthy</option>
                            <option value="Low Stock">Low Stock</option>
                            <option value="Out of Stock">Out of Stock</option>
                            <option value="Near Expiry">Near Expiry</option>
                        </select>
                    </div>
                </div>

                {/* TABLE */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderTop: 'none', borderBottomLeftRadius: '18px', borderBottomRightRadius: '18px', overflow: 'hidden' }}>
                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading inventory...</div>
                    ) : filteredProducts.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>◇</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No products found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Try changing your search or filters.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PRODUCT</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>CATEGORY</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STOCK LEVEL</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>MINIMUM</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>EXPIRY</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px', textAlign: 'right' }}>ADJUST</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredProducts.map((product) => {
                                        const realStatus = getRealStatus(product);
                                        const statusColors = getStatusColor(realStatus);
                                        const progressWidth = getProgressWidth(product);
                                        const progressColor = getProgressColor(realStatus);

                                        return (
                                            <tr key={product._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                        {product.image ? (
                                                            <img src={product.image} alt={product.name} style={{ width: '42px', height: '42px', borderRadius: '10px', objectFit: 'cover', background: '#f4f7f5' }} />
                                                        ) : (
                                                            <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontWeight: '800', fontSize: '16px' }}>
                                                                {(product.name || "?").charAt(0).toUpperCase()}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '14px' }}>{product.name}</div>
                                                            <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '2px' }}>{product.productId}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '4px 10px', background: '#f1f6f3', color: '#68766f', borderRadius: '6px', fontSize: '12px', fontWeight: '600' }}>{product.category}</span>
                                                </td>
                                                <td style={{ padding: '16px 20px', width: '180px' }}>
                                                    <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text)', marginBottom: '6px' }}>{product.quantity} units</div>
                                                    <div style={{ width: '100%', height: '6px', background: '#edf0ee', borderRadius: '6px', overflow: 'hidden' }}>
                                                        <div style={{ width: `${progressWidth}%`, height: '100%', background: progressColor, borderRadius: '6px' }}></div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>{product.minimumStock} units</td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>
                                                    {(product.stockBatches || []).filter((batch) => Number(batch.quantity) > 0).length > 0
                                                        ? product.stockBatches
                                                            .filter((batch) => Number(batch.quantity) > 0)
                                                            .map((batch, index) => (
                                                                <div key={batch._id || `${product._id}-batch-${index}`} style={{ whiteSpace: 'nowrap', marginBottom: '3px' }}>
                                                                    {batch.quantity} units · {batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString("en-IN") : "No expiry"}
                                                                </div>
                                                            ))
                                                        : product.expiryDate
                                                            ? new Date(product.expiryDate).toLocaleDateString("en-IN")
                                                            : "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: statusColors.bg, color: statusColors.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColors.dot }}></span>
                                                        {realStatus}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                                    <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                                                        <button onClick={() => updateStock(product, -1)} disabled={Number(product.quantity) <= 0 || updatingProducts[product._id]} style={{ width: '32px', height: '32px', border: 'none', background: '#f8faf9', cursor: Number(product.quantity) <= 0 || updatingProducts[product._id] ? 'not-allowed' : 'pointer', fontSize: '16px', color: 'var(--text)' }}>−</button>
                                                        <span style={{ width: '36px', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}>{product.quantity}</span>
                                                        <button onClick={() => updateStock(product, 1)} disabled={updatingProducts[product._id]} style={{ width: '32px', height: '32px', border: 'none', background: '#f8faf9', cursor: updatingProducts[product._id] ? 'not-allowed' : 'pointer', fontSize: '16px', color: 'var(--text)' }}>+</button>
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

                {/* LEGEND */}
                <div style={{ display: 'flex', gap: '24px', padding: '16px 4px', color: 'var(--text-light)', fontSize: '12px', fontWeight: '500' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#20ae79' }}></span> Healthy</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#e8a03b' }}></span> Low Stock</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#e36060' }}></span> Out of Stock</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b6ad0' }}></span> Near Expiry</div>
                </div>

            </div>
        </div>
    );
}

export default Inventory;