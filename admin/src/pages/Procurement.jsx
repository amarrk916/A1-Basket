import { useEffect, useState, useCallback, useMemo } from "react";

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

function Procurement() {
    const [requests, setRequests] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [products, setProducts] = useState([]);
    
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    // Modals state
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(null); // holds the request object
    
    // Form states
    const [newRequestItems, setNewRequestItems] = useState([{ productId: "", quantity: 1, expiryDate: "" }]);
    const [selectedVehicleId, setSelectedVehicleId] = useState("");

    const loadData = useCallback(async () => {
        try {
            setError("");
            const [procurementsData, vehiclesData, productsData] = await Promise.all([
                apiRequest("/procurement"),
                apiRequest("/vehicles"), // Assuming you have a GET all vehicles route
                apiRequest("/products")
            ]);
            setRequests(Array.isArray(procurementsData) ? procurementsData : []);
            setVehicles(Array.isArray(vehiclesData) ? vehiclesData : []);
            setProducts(Array.isArray(productsData) ? productsData : []);
        } catch (err) {
            console.error("Failed to load data:", err);
            setError(err.message || "Unable to load procurement data.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Stats
    const pendingCount = requests.filter((r) => r.status === "PENDING").length;
    const assignedCount = requests.filter((r) => r.status === "ASSIGNED" || r.status === "IN PROGRESS").length;
    const completedCount = requests.filter((r) => r.status === "COMPLETED").length;
    
    // Calculate total value based on populated products
    const totalValue = requests.reduce((total, req) => {
        const reqValue = req.products.reduce((sum, item) => {
            const price = item.productId?.price || 0;
            return sum + (price * item.quantity);
        }, 0);
        return total + reqValue;
    }, 0);

    const filteredRequests = useMemo(() => {
        return requests.filter((request) => {
            const matchesSearch =
                request.procurementId?.toLowerCase().includes(search.toLowerCase()) ||
                request.driver?.toLowerCase().includes(search.toLowerCase());
            
            // Map backend ENUM to frontend display
            const displayStatus = 
                request.status === "PENDING" ? "Pending" :
                request.status === "ASSIGNED" ? "Assigned" :
                request.status === "IN PROGRESS" ? "In Progress" : "Completed";

            const matchesFilter = filter === "All" || displayStatus === filter;

            return matchesSearch && matchesFilter;
        });
    }, [requests, search, filter]);

    const handleCreateRequest = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            // Filter out empty rows and ensure valid data
            const validProducts = newRequestItems
                .filter(item => item.productId && item.quantity > 0)
                .map(item => ({
                    ...item,
                    expiryDate: item.expiryDate || undefined
                }));
            if (validProducts.length === 0) throw new Error("Please add at least one valid product.");

            await apiRequest("/procurement", {
                method: "POST",
                body: JSON.stringify({ products: validProducts })
            });
            
            setShowCreateModal(false);
            setNewRequestItems([{ productId: "", quantity: 1, expiryDate: "" }]);
            await loadData();
        } catch (err) {
            alert(err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleAssignVehicle = async (e) => {
        e.preventDefault();
        if (!selectedVehicleId) return alert("Please select a vehicle.");
        
        setActionLoading(true);
        try {
            await apiRequest(`/procurement/${showAssignModal._id}/assign`, {
                method: "PATCH",
                body: JSON.stringify({ vehicleId: selectedVehicleId })
            });
            
            setShowAssignModal(null);
            setSelectedVehicleId("");
            await loadData();
        } catch (err) {
            alert(err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleUpdateStatus = async (id, newStatus) => {
        if (!window.confirm(`Mark this request as ${newStatus}? This will update vehicle and driver availability.`)) return;
        
        setActionLoading(true);
        try {
            await apiRequest(`/procurement/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status: newStatus })
            });
            await loadData();
        } catch (err) {
            alert(err.message);
        } finally {
            setActionLoading(false);
        }
    };

    // Only show Tempos that are AVAILABLE and have a driver assigned
    const availableVehicles = vehicles.filter(v => v.type === "TEMPO" && v.status === "AVAILABLE" && v.driver);

    const getStatusStyle = (status) => {
        if (status === "PENDING") return { bg: "#fff3df", text: "#c47b1e", label: "Pending" };
        if (status === "ASSIGNED") return { bg: "#edf3ff", text: "#5278ca", label: "Assigned" };
        if (status === "IN PROGRESS") return { bg: "#edf3ff", text: "#5278ca", label: "In Progress" };
        if (status === "COMPLETED") return { bg: "#e9f8f1", text: "#16895e", label: "Completed" };
        return { bg: "#f4f7f5", text: "#68766f", label: status };
    };

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Inventory / Procurement
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Procurement
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage stock purchases, market trips and procurement operations.
                        </p>
                    </div>
                    <button className="primary-button" onClick={() => setShowCreateModal(true)} style={{ flexShrink: 0 }}>
                        + New Procurement
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={loadData}>Retry</button>
                    </div>
                )}

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3d7', color: '#b47c08', display: 'grid', placeItems: 'center', fontSize: '20px' }}>!</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Pending</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{pendingCount}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f1fc', color: '#4e8edc', display: 'grid', placeItems: 'center', fontSize: '20px' }}>↗</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Active Trips</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{assignedCount}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontSize: '20px' }}>✓</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Completed</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{completedCount}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#f6f1ff', color: '#8563cb', display: 'grid', placeItems: 'center', fontSize: '20px' }}>₹</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Value</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>₹{totalValue.toLocaleString("en-IN")}</div>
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
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by ID or Driver..."
                                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', height: '100%', fontSize: '13px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}>
                                <option value="All">All Status</option>
                                <option value="Pending">Pending</option>
                                <option value="Assigned">Assigned</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </div>
                    </div>

                    {/* TABLE */}
                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading procurement requests...</div>
                    ) : filteredRequests.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>▱</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No requests found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Create a new request to get started.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>REQUEST</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>ITEMS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>VEHICLE / DRIVER</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>VALUE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px', textAlign: 'right' }}>ACTION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRequests.map((req) => {
                                        const statusStyle = getStatusStyle(req.status);
                                        
                                        // Calculate total request items
                                        const totalItems = req.products.reduce((sum, item) => sum + item.quantity, 0);
                                        const totalUnits = totalItems; // Using quantity as units here
                                        
                                        // Calculate request value
                                        const reqValue = req.products.reduce((sum, item) => sum + ((item.productId?.price || 0) * item.quantity), 0);

                                        return (
                                            <tr key={req._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontWeight: '800', fontSize: '16px' }}>
                                                            ▱
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '14px' }}>{req.procurementId}</div>
                                                            <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '2px' }}>{new Date(req.createdAt).toLocaleDateString("en-IN")}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '14px' }}>{req.products.length} Items</div>
                                                    <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '2px' }}>{totalUnits} units</div>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    {req.vehicle ? (
                                                        <div>
                                                            <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>{req.vehicle.registrationNumber}</div>
                                                            <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '2px' }}>{req.driver}</div>
                                                        </div>
                                                    ) : (
                                                        <span style={{ padding: '4px 10px', background: '#f4f7f5', color: '#68766f', borderRadius: '6px', fontSize: '12px', fontWeight: '600' }}>Not Assigned</span>
                                                    )}
                                                </td>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)' }}>
                                                    ₹{reqValue.toLocaleString("en-IN")}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 12px', background: statusStyle.bg, color: statusStyle.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {statusStyle.label}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                                    {req.status === "PENDING" && (
                                                        <button onClick={() => setShowAssignModal(req)} style={{ padding: '8px 16px', background: 'var(--green)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Assign</button>
                                                    )}
                                                    {req.status === "ASSIGNED" && (
                                                        <button onClick={() => handleUpdateStatus(req._id, "IN PROGRESS")} style={{ padding: '8px 16px', background: '#edf3ff', color: '#5278ca', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Start Trip</button>
                                                    )}
                                                    {req.status === "IN PROGRESS" && (
                                                        <button onClick={() => handleUpdateStatus(req._id, "COMPLETED")} style={{ padding: '8px 16px', background: '#e9f8f1', color: '#16895e', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Complete</button>
                                                    )}
                                                    {req.status === "COMPLETED" && (
                                                        <span style={{ color: 'var(--green)', fontWeight: '700', fontSize: '12px' }}>✓ Done</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* CREATE MODAL */}
                {showCreateModal && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17, 30, 24, 0.4)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                        <div style={{ background: 'white', width: '100%', maxWidth: '600px', borderRadius: '20px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                            <h2 style={{ margin: '0 0 20px', fontFamily: 'Manrope, sans-serif' }}>New Procurement Request</h2>
                            <form onSubmit={handleCreateRequest}>
                                {newRequestItems.map((item, index) => (
                                    <div key={index} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(70px, 0.7fr) minmax(130px, 1.3fr) 44px', gap: '10px', marginBottom: '12px' }}>
                                        <select 
                                            value={item.productId} 
                                            onChange={(e) => {
                                                const newItems = [...newRequestItems];
                                                newItems[index].productId = e.target.value;
                                                setNewRequestItems(newItems);
                                            }}
                                            required
                                            style={{ width: '100%', minWidth: 0, height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }}
                                        >
                                            <option value="">Select Product</option>
                                            {products.map(p => (
                                                <option key={p._id} value={p._id}>{p.name} ({p.productId})</option>
                                            ))}
                                        </select>
                                        <input 
                                            type="number" 
                                            min="1" 
                                            value={item.quantity} 
                                            onChange={(e) => {
                                                const newItems = [...newRequestItems];
                                                newItems[index].quantity = Number(e.target.value);
                                                setNewRequestItems(newItems);
                                            }}
                                            required
                                            style={{ width: '100%', minWidth: 0, height: '44px', padding: '0 8px', borderRadius: '10px', border: '1px solid var(--border)' }}
                                            placeholder="Qty"
                                        />
                                        <input
                                            type="date"
                                            value={item.expiryDate}
                                            onChange={(e) => {
                                                const newItems = [...newRequestItems];
                                                newItems[index].expiryDate = e.target.value;
                                                setNewRequestItems(newItems);
                                            }}
                                            aria-label={`Expiry date for item ${index + 1}`}
                                            title="Expiry date for this stock batch (optional)"
                                            style={{ width: '100%', minWidth: 0, height: '44px', padding: '0 8px', borderRadius: '10px', border: '1px solid var(--border)' }}
                                        />
                                        <button type="button" onClick={() => {
                                            const newItems = newRequestItems.filter((_, i) => i !== index);
                                            setNewRequestItems(newItems.length ? newItems : [{ productId: "", quantity: 1, expiryDate: "" }]);
                                        }} style={{ width: '44px', height: '44px', borderRadius: '10px', border: '1px solid #fbe9e7', background: '#fbe9e7', color: '#d85d54', cursor: 'pointer', fontSize: '20px' }}>×</button>
                                    </div>
                                ))}
                                <button type="button" onClick={() => setNewRequestItems([...newRequestItems, { productId: "", quantity: 1, expiryDate: "" }])} style={{ marginBottom: '24px', padding: '8px 16px', background: '#e8f5ed', color: 'var(--green)', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>+ Add Item</button>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                                    <button type="button" onClick={() => setShowCreateModal(false)} style={{ height: '44px', padding: '0 20px', borderRadius: '10px', border: '1px solid var(--border)', background: 'white', cursor: 'pointer' }}>Cancel</button>
                                    <button type="submit" className="primary-button" disabled={actionLoading} style={{ height: '44px' }}>{actionLoading ? "Creating..." : "Create Request"}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* ASSIGN MODAL */}
                {showAssignModal && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17, 30, 24, 0.4)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                        <div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '20px', padding: '24px' }}>
                            <h2 style={{ margin: '0 0 10px', fontFamily: 'Manrope, sans-serif' }}>Assign Vehicle</h2>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px', marginBottom: '20px' }}>Select an available Tempo to assign to {showAssignModal.procurementId}.</p>
                            
                            <form onSubmit={handleAssignVehicle}>
                                <select 
                                    value={selectedVehicleId} 
                                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                                    required
                                    style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)', marginBottom: '24px' }}
                                >
                                    <option value="">Select an available Tempo...</option>
                                    {availableVehicles.map(v => (
                                        <option key={v._id} value={v._id}>
                                            {v.registrationNumber} - Driver: {v.driver.name}
                                        </option>
                                    ))}
                                </select>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                    <button type="button" onClick={() => setShowAssignModal(null)} style={{ height: '44px', padding: '0 20px', borderRadius: '10px', border: '1px solid var(--border)', background: 'white', cursor: 'pointer' }}>Cancel</button>
                                    <button type="submit" className="primary-button" disabled={actionLoading} style={{ height: '44px' }}>{actionLoading ? "Assigning..." : "Assign"}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

export default Procurement;