import { useEffect, useMemo, useState } from "react";

const API = "https://a1-basket-backend.onrender.com/api";

function Drivers() {
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [form, setForm] = useState({
        name: "",
        phone: "",
        licenseNumber: "",
        licenseExpiry: ""
    });

    const fetchDrivers = async () => {
        try {
            setError("");
            const response = await fetch(`${API}/drivers`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Failed to load drivers");
            setDrivers(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Failed to fetch drivers:", err);
            setError("Unable to load drivers. Please check your backend connection.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDrivers();
    }, []);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const addDriver = async (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.phone.trim() || !form.licenseNumber.trim() || !form.licenseExpiry) {
            return alert("Please fill in all fields.");
        }

        try {
            setSaving(true);
            const response = await fetch(`${API}/drivers`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name.trim(),
                    phone: form.phone.trim(),
                    licenseNumber: form.licenseNumber.trim().toUpperCase(),
                    licenseExpiry: form.licenseExpiry
                })
            });

            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to add driver.");

            alert("Driver added successfully!");
            setForm({ name: "", phone: "", licenseNumber: "", licenseExpiry: "" });
            await fetchDrivers();
        } catch (err) {
            console.error(err);
            alert("Unable to connect to the backend.");
        } finally {
            setSaving(false);
        }
    };

    const updateStatus = async (driverId, status) => {
        const message = status === "AVAILABLE" ? "Are you sure you want to activate this driver?" : "Are you sure you want to deactivate this driver?";
        if (!window.confirm(message)) return;

        try {
            const response = await fetch(`${API}/drivers/${driverId}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status })
            });

            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to update driver status.");

            await fetchDrivers();
        } catch (err) {
            console.error(err);
            alert("Unable to update driver status.");
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";
        return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    };

    const getLicenseStatus = (date) => {
        if (!date) return "Unknown";
        const expiry = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        expiry.setHours(0, 0, 0, 0);

        if (expiry < today) return "Expired";
        const days = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
        if (days <= 30) return "Expiring Soon";
        return "Valid";
    };

    const totalDrivers = drivers.length;
    const availableDrivers = drivers.filter(d => d.status === "AVAILABLE").length;
    const assignedDrivers = drivers.filter(d => d.status === "ASSIGNED").length;
    const inactiveDrivers = drivers.filter(d => d.status === "INACTIVE").length;

    const filteredDrivers = useMemo(() => {
        return drivers.filter(driver => {
            const searchText = search.toLowerCase();
            const matchesSearch = [driver.driverId, driver.name, driver.phone, driver.licenseNumber].some(value =>
                String(value || "").toLowerCase().includes(searchText)
            );
            const matchesStatus = statusFilter === "ALL" || driver.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [drivers, search, statusFilter]);

    const getStatusStyle = (status) => {
        if (status === "AVAILABLE") return { bg: "#e6f7ed", text: "#16834b" };
        if (status === "ASSIGNED") return { bg: "#fff3dc", text: "#a66a0b" };
        if (status === "INACTIVE") return { bg: "#ffeded", text: "#c34747" };
        return { bg: "#edf0f4", text: "#687386" };
    };

    const getLicenseStyle = (status) => {
        if (status === "Valid") return { color: "#16834b" };
        if (status === "Expiring Soon") return { color: "#c27b13" };
        if (status === "Expired") return { color: "#c34747" };
        return { color: "#8992a5" };
    };

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Fleet / Drivers
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Driver Management
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage your delivery and procurement drivers.
                        </p>
                    </div>
                    <button className="primary-button" onClick={fetchDrivers} style={{ flexShrink: 0 }}>
                        ↻ Refresh Data
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={fetchDrivers}>Try again</button>
                    </div>
                )}

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eaf1ff', color: '#3b76bd', display: 'grid', placeItems: 'center', fontSize: '20px' }}>👥</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Drivers</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{totalDrivers}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e7f8ef', color: '#16834b', display: 'grid', placeItems: 'center', fontSize: '20px' }}>✓</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Available</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{availableDrivers}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3e5', color: '#d48a27', display: 'grid', placeItems: 'center', fontSize: '20px' }}>🚚</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Assigned</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{assignedDrivers}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ffeded', color: '#c34747', display: 'grid', placeItems: 'center', fontSize: '20px' }}>⊘</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Inactive</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{inactiveDrivers}</div>
                        </div>
                    </div>
                </div>

                {/* ADD DRIVER FORM */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', marginBottom: '30px', overflow: 'hidden' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>＋ Add New Driver</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Register a driver and enter their valid driving license details.</p>
                    </div>
                    <form onSubmit={addDriver} style={{ padding: '24px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Driver Name</label>
                                <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Enter driver name" style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Phone Number</label>
                                <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="Enter phone number" style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>License Number</label>
                                <input type="text" name="licenseNumber" value={form.licenseNumber} onChange={handleChange} placeholder="Enter license number" style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>License Expiry Date</label>
                                <input type="date" name="licenseExpiry" value={form.licenseExpiry} onChange={handleChange} style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="primary-button" disabled={saving} style={{ height: '44px' }}>
                                {saving ? "Adding Driver..." : "+ Add Driver"}
                            </button>
                        </div>
                    </form>
                </section>

                {/* DRIVER LIST */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden' }}>
                    
                    <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#fbfcfb', border: '1px solid var(--border)', padding: '0 16px', height: '44px', borderRadius: '12px', flex: '1 1 300px', maxWidth: '400px' }}>
                            <span style={{ color: '#9aa49f', fontSize: '18px' }}>⌕</span>
                            <input
                                type="text"
                                placeholder="Search by name, ID, phone or license..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', height: '100%', fontSize: '13px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb', fontSize: '13px', color: 'var(--text)' }}>
                                <option value="ALL">All Statuses</option>
                                <option value="AVAILABLE">Available</option>
                                <option value="ASSIGNED">Assigned</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading drivers...</div>
                    ) : filteredDrivers.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>👥</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No drivers found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Try changing your search or status filter.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '950px' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>DRIVER ID</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>DRIVER NAME</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PHONE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>LICENSE NUMBER</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>LICENSE EXPIRY</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px', textAlign: 'right' }}>ACTION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredDrivers.map(driver => {
                                        const licenseStatus = getLicenseStatus(driver.licenseExpiry);
                                        const statusStyle = getStatusStyle(driver.status);

                                        return (
                                            <tr key={driver._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8', fontSize: '14px' }}>
                                                    {driver.driverId || "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#edf1ff', color: '#465fe5', display: 'grid', placeItems: 'center', fontWeight: '800', fontSize: '14px' }}>
                                                            {(driver.name || "D").charAt(0).toUpperCase()}
                                                        </div>
                                                        <span style={{ fontWeight: '700', color: 'var(--text)' }}>{driver.name || "—"}</span>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{driver.phone || "—"}</td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text)' }}>{driver.licenseNumber || "—"}</td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ color: 'var(--text)', fontSize: '13px' }}>{formatDate(driver.licenseExpiry)}</div>
                                                    <div style={{ ...getLicenseStyle(licenseStatus), fontSize: '11px', fontWeight: '700', marginTop: '4px' }}>
                                                        {licenseStatus}
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '6px 10px', background: statusStyle.bg, color: statusStyle.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {driver.status || "UNKNOWN"}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                                    {driver.status === "INACTIVE" && (
                                                        <button onClick={() => updateStatus(driver._id, "AVAILABLE")} style={{ padding: '8px 12px', background: '#e6f7ed', color: '#16834b', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            ✓ Activate
                                                        </button>
                                                    )}
                                                    {driver.status === "AVAILABLE" && (
                                                        <button onClick={() => updateStatus(driver._id, "INACTIVE")} style={{ padding: '8px 12px', background: '#ffeded', color: '#c34747', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            Deactivate
                                                        </button>
                                                    )}
                                                    {driver.status === "ASSIGNED" && (
                                                        <span style={{ color: '#8992a5', fontSize: '12px' }}>Assigned</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-light)', fontWeight: '600' }}>
                        Showing {filteredDrivers.length} of {totalDrivers} drivers
                    </div>
                </section>

            </div>
        </div>
    );
}

export default Drivers;