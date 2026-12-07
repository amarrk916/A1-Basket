import { useEffect, useMemo, useState, useCallback } from "react";

const API = "https://a1-basket-backend.onrender.com/api";

const getToken = () => sessionStorage.getItem("ai_basket_token");

const emptyForm = {
    name: "",
    category: "",
    price: "",
    quantity: "",
    minimumStock: "",
    expiryDate: "",
    image: ""
};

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

    if (response.status === 401 || response.status === 403) {
        throw new Error(data.message || "Access denied. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function Products() {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("ALL");
    const [stockFilter, setStockFilter] = useState("ALL");
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState(emptyForm);

    const loadProducts = useCallback(async () => {
        try {
            setError("");
            const data = await apiRequest("/products");
            setProducts(Array.isArray(data) ? data : data.products || []);
        } catch (err) {
            console.error("Failed to load products:", err);
            setError(err.message || "Unable to load products.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    const categories = useMemo(
        () => [...new Set(products.map((product) => product.category).filter(Boolean))],
        [products]
    );

    const getStatus = (product) => {
        const quantity = Number(product.quantity || 0);
        const minimum = Number(product.minimumStock || 0);
        if (quantity <= 0) return "Out of Stock";
        if (quantity <= minimum) return "Low Stock";
        return "Available";
    };

    const filteredProducts = useMemo(() => {
        return products.filter((product) => {
            const query = search.toLowerCase();
            const matchesSearch =
                product.name?.toLowerCase().includes(query) ||
                product.productId?.toLowerCase().includes(query);
            const matchesCategory = category === "ALL" || product.category === category;
            const status = getStatus(product);
            const matchesStock =
                stockFilter === "ALL" ||
                (stockFilter === "AVAILABLE" && status === "Available") ||
                (stockFilter === "LOW" && status === "Low Stock") ||
                (stockFilter === "OUT" && status === "Out of Stock");

            return matchesSearch && matchesCategory && matchesStock;
        });
    }, [products, search, category, stockFilter]);

    const totalProducts = products.length;
    const availableProducts = products.filter((p) => getStatus(p) === "Available").length;
    const lowStockProducts = products.filter((p) => getStatus(p) === "Low Stock").length;
    const outOfStockProducts = products.filter((p) => getStatus(p) === "Out of Stock").length;

    const updateStock = async (productId, change) => {
        try {
            const product = products.find((item) => item._id === productId);
            if (!product) throw new Error("Product not found.");

            const newQuantity = Number(product.quantity || 0) + change;
            if (newQuantity < 0) return;

            await apiRequest(`/products/${productId}/stock`, {
                method: "PATCH",
                body: JSON.stringify({ quantity: newQuantity })
            });
            await loadProducts();
        } catch (err) {
            console.error("Stock update error:", err);
            alert(err.message || "Unable to update stock.");
        }
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    };

    // --- NEW: Image Upload Handler ---
    const handleImageUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        setUploadingImage(true);
        const formData = new FormData();
        formData.append("image", file);

        try {
            const response = await fetch(`${API}/products/upload`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${getToken()}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Upload failed");
            }

            // Save the Cloudinary URL to the form state
            setForm((prev) => ({ ...prev, image: data.imageUrl }));
        } catch (err) {
            console.error("Image upload error:", err);
            alert(err.message || "Failed to upload image.");
        } finally {
            setUploadingImage(false);
        }
    };

    const openAddModal = () => {
        setEditingProduct(null);
        setForm(emptyForm);
        setShowModal(true);
    };

    const openEditModal = (product) => {
        setEditingProduct(product);
        setForm({
            name: product.name || "",
            category: product.category || "",
            price: String(product.price ?? ""),
            quantity: String(product.quantity ?? ""),
            minimumStock: String(product.minimumStock ?? ""),
            expiryDate: product.expiryDate ? String(product.expiryDate).slice(0, 10) : "",
            image: product.image || ""
        });
        setShowModal(true);
    };

    const handleSaveProduct = async (event) => {
        event.preventDefault();
        setSaving(true);

        try {
            const payload = {
                name: form.name.trim(),
                category: form.category.trim(),
                price: Number(form.price),
                quantity: Number(form.quantity),
                minimumStock: Number(form.minimumStock),
                expiryDate: form.expiryDate || undefined,
                image: form.image
            };

            if (!payload.name || !payload.category || !Number.isFinite(payload.price) || !Number.isFinite(payload.quantity) || !Number.isFinite(payload.minimumStock) || payload.price < 0 || payload.quantity < 0 || payload.minimumStock < 0) {
                throw new Error("Enter valid product details and stock values.");
            }

            if (editingProduct) {
                await apiRequest(`/products/${editingProduct._id}`, {
                    method: "PATCH",
                    body: JSON.stringify(payload)
                });
            } else {
                await apiRequest("/products", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });
            }

            setShowModal(false);
            setEditingProduct(null);
            setForm(emptyForm);
            await loadProducts();
        } catch (err) {
            console.error("Product save error:", err);
            alert(err.message || "Unable to save product.");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteProduct = async (product) => {
        const confirmed = window.confirm(`Are you sure you want to delete "${product.name}"?`);
        if (!confirmed) return;

        try {
            await apiRequest(`/products/${product._id}`, { method: "DELETE" });
            await loadProducts();
        } catch (err) {
            console.error("Delete product error:", err);
            alert(err.message || "Unable to delete product.");
        }
    };

    const getStatusClass = (status) => {
        if (status === "Available") return "status-badge success";
        if (status === "Low Stock") return "status-badge warning";
        return "status-badge danger";
    };

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Inventory / Products
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Products
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage your supermarket catalogue, pricing and product availability.
                        </p>
                    </div>
                    <button className="primary-button" onClick={openAddModal} style={{ flexShrink: 0 }}>
                        + Add new product
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={loadProducts}>Retry</button>
                    </div>
                )}

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontSize: '20px' }}>◇</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Products</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{totalProducts}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f1fc', color: '#4e8edc', display: 'grid', placeItems: 'center', fontSize: '20px' }}>✓</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Available</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{availableProducts}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3d7', color: '#b47c08', display: 'grid', placeItems: 'center', fontSize: '20px' }}>!</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Low Stock</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{lowStockProducts}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fbe9e7', color: '#d85d54', display: 'grid', placeItems: 'center', fontSize: '20px' }}>×</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Out of Stock</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{outOfStockProducts}</div>
                        </div>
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
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search products..."
                                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', height: '100%', fontSize: '13px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            <select
                                value={category}
                                onChange={(event) => setCategory(event.target.value)}
                                style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}
                            >
                                <option value="ALL">All categories</option>
                                {categories.map((item) => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </select>
                            <select
                                value={stockFilter}
                                onChange={(event) => setStockFilter(event.target.value)}
                                style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}
                            >
                                <option value="ALL">All status</option>
                                <option value="AVAILABLE">Available</option>
                                <option value="LOW">Low stock</option>
                                <option value="OUT">Out of stock</option>
                            </select>
                        </div>
                    </div>

                    {/* TABLE */}
                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading products...</div>
                    ) : filteredProducts.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>◇</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No products found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Try changing your search or filters.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PRODUCT</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>CATEGORY</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PRICE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STOCK</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>MINIMUM</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredProducts.map((product) => {
                                        const status = getStatus(product);

                                        return (
                                            <tr key={product._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                        {product.image ? (
                                                            <img
                                                                src={product.image}
                                                                alt={product.name}
                                                                style={{ width: '42px', height: '42px', borderRadius: '10px', objectFit: 'cover', background: '#f4f7f5' }}
                                                            />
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
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)' }}>
                                                    ₹{Number(product.price || 0).toLocaleString("en-IN")}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', width: 'fit-content' }}>
                                                        <button onClick={() => updateStock(product._id, -1)} disabled={Number(product.quantity) <= 0} style={{ width: '32px', height: '32px', border: 'none', background: '#f8faf9', cursor: 'pointer', fontSize: '16px', color: 'var(--text)' }}>−</button>
                                                        <span style={{ width: '36px', textAlign: 'center', fontSize: '13px', fontWeight: '600' }}>{product.quantity}</span>
                                                        <button onClick={() => updateStock(product._id, 1)} style={{ width: '32px', height: '32px', border: 'none', background: '#f8faf9', cursor: 'pointer', fontSize: '16px', color: 'var(--text)' }}>+</button>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>{product.minimumStock}</td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span className={getStatusClass(status)}>{status}</span>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        <button onClick={() => openEditModal(product)} style={{ padding: '6px 12px', background: '#e8f1fc', color: '#3b76bd', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>Edit</button>
                                                        <button onClick={() => handleDeleteProduct(product)} style={{ padding: '6px 12px', background: '#fbe9e7', color: '#d9574e', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>Delete</button>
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

                {/* MODAL */}
                {showModal && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17, 30, 24, 0.4)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowModal(false); }}>
                        <div style={{ background: 'white', width: '100%', maxWidth: '600px', borderRadius: '20px', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', maxHeight: '90vh', overflowY: 'auto' }}>
                            
                            <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <span style={{ fontSize: '10px', fontWeight: '800', color: 'var(--text-light)', letterSpacing: '1.5px' }}>INVENTORY</span>
                                    <h2 style={{ margin: '4px 0 0', fontFamily: 'Manrope, sans-serif', fontSize: '22px' }}>{editingProduct ? "Edit product" : "Add new product"}</h2>
                                </div>
                                <button onClick={() => setShowModal(false)} style={{ width: '36px', height: '36px', borderRadius: '10px', border: 'none', background: '#f3f6f4', cursor: 'pointer', fontSize: '20px' }}>×</button>
                            </div>

                            <form onSubmit={handleSaveProduct} style={{ padding: '24px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                                    
                                    <div style={{ gridColumn: '1 / -1' }}>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Product name</label>
                                        <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Basmati Rice" required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Category</label>
                                        <input name="category" value={form.category} onChange={handleChange} placeholder="e.g. Groceries" required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Price (₹)</label>
                                        <input type="number" name="price" value={form.price} onChange={handleChange} min="0" step="0.01" required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Initial stock</label>
                                        <input type="number" name="quantity" value={form.quantity} onChange={handleChange} min="0" step="1" required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Minimum stock</label>
                                        <input type="number" name="minimumStock" value={form.minimumStock} onChange={handleChange} min="0" step="1" required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>{editingProduct ? "Expiry date (applies to all current batches)" : "Expiry date"}</label>
                                        <input type="date" name="expiryDate" value={form.expiryDate} onChange={handleChange} style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                                    </div>

                                    {/* NEW IMAGE UPLOAD FIELD */}
                                    <div style={{ gridColumn: '1 / -1', padding: '16px', border: '1px dashed var(--border)', borderRadius: '12px', background: '#fbfcfb' }}>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Product Image</label>
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            onChange={handleImageUpload} 
                                            disabled={uploadingImage}
                                            style={{ width: '100%', fontSize: '13px' }} 
                                        />
                                        {uploadingImage && <p style={{ fontSize: '12px', color: 'var(--green)', margin: '8px 0 0' }}>Uploading image to Cloudinary...</p>}
                                        
                                        {form.image && (
                                            <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <img src={form.image} alt="Preview" style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border)' }} />
                                                <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Image ready</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                                    <button type="button" onClick={() => setShowModal(false)} disabled={saving || uploadingImage} style={{ height: '44px', padding: '0 20px', borderRadius: '10px', border: '1px solid var(--border)', background: 'white', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                                    <button type="submit" className="primary-button" disabled={saving || uploadingImage} style={{ height: '44px' }}>
                                        {saving ? "Saving..." : editingProduct ? "Save changes" : "Add product"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

export default Products;