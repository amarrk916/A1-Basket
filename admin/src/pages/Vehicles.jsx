import { useEffect, useMemo, useState } from "react";

const API = "https://a1-basket-backend.onrender.com/api";

function Vehicles() {
    const [vehicles, setVehicles] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [error, setError] = useState("");

    const [form, setForm] = useState({
        type: "BIKE",
        registrationNumber: "",
        driver: "",
        purpose: "BOTH"
    });

    const fetchVehicles = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await fetch(`${API}/vehicles`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Unable to load vehicles");
            setVehicles(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to fetch vehicles:", error);
            setError("Unable to load vehicles. Please check whether your backend is running.");
        } finally {
            setLoading(false);
        }
    };

    const fetchDrivers = async () => {
        try {
            const response = await fetch(`${API}/drivers`);
            const data = await response.json();
            if (response.ok) setDrivers(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to fetch drivers:", error);
        }
    };

    useEffect(() => {
        fetchVehicles();
        fetchDrivers();
    }, []);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const addVehicle = async (e) => {
        e.preventDefault();
        if (!form.registrationNumber.trim()) return alert("Please enter the registration number.");

        try {
            setSaving(true);
            const response = await fetch(`${API}/vehicles`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type: form.type,
                    registrationNumber: form.registrationNumber.trim().toUpperCase(),
                    driver: form.driver || null,
                    purpose: form.purpose
                })
            });

            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to add vehicle.");

            alert("Vehicle added successfully!");
            setForm({ type: "BIKE", registrationNumber: "", driver: "", purpose: "BOTH" });
            await fetchVehicles();
            await fetchDrivers();
        } catch (error) {
            console.error(error);
            alert("Unable to connect to the backend.");
        } finally {
            setSaving(false);
        }
    };

    const updateStatus = async (vehicleId, status) => {
        const confirmation = window.confirm(
            status === "ON TRIP" ? "Are you sure you want to start this trip?" : "Are you sure you want to end this trip?"
        );
        if (!confirmation) return;

        try {
            const response = await fetch(`${API}/vehicles/${vehicleId}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status })
            });

            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to update vehicle status.");

            await fetchVehicles();
            await fetchDrivers();
        } catch (error) {
            console.error(error);
            alert("Unable to update vehicle status.");
        }
    };

    const getDriverName = (vehicle) => {
        if (vehicle.driver && typeof vehicle.driver === "object") return vehicle.driver.name || "Assigned";
        return vehicle.driver || "Not Assigned";
    };

    const totalVehicles = vehicles.length;
    const availableVehicles = vehicles.filter((v) => v.status === "AVAILABLE").length;
    const assignedVehicles = vehicles.filter((v) => v.status === "ASSIGNED").length;
    const onTripVehicles = vehicles.filter((v) => v.status === "ON TRIP").length;

    const filteredVehicles = useMemo(() => {
        return vehicles.filter((vehicle) => {
            const driverName = getDriverName(vehicle).toLowerCase();
            const searchMatch = [
                vehicle.vehicleId,
                vehicle.type,
                vehicle.registrationNumber,
                driverName,
                vehicle.purpose
            ].some((value) => String(value || "").toLowerCase().includes(search.toLowerCase()));

            const statusMatch = statusFilter === "ALL" || vehicle.status === statusFilter;
            return searchMatch && statusMatch;
        });
    }, [vehicles, search, statusFilter]);

    const getStatusStyle = (status) => {
        if (status === "AVAILABLE") return { bg: "#e6f7ed", text: "#16834b" };
        if (status === "ASSIGNED") return { bg: "#fff3dc", text: "#a66a0b" };
        if (status === "ON TRIP") return { bg: "#eaf0ff", text: "#315bc7" };
        return { bg: "#edf0f4", text: "#687386" };
    };

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Fleet / Vehicles
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Vehicle Management
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage your fleet, vehicle assignments and delivery trips.
                        </p>
                    </div>
                    <button className="primary-button" onClick={() => { fetchVehicles(); fetchDrivers(); }} style={{ flexShrink: 0 }}>
                        ↻ Refresh Data
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button onClick={fetchVehicles}>Try again</button>
                    </div>
                )}

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eaf1ff', color: '#3b76bd', display: 'grid', placeItems: 'center', fontSize: '20px' }}>🚚</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Vehicles</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{totalVehicles}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e7f8ef', color: '#16834b', display: 'grid', placeItems: 'center', fontSize: '20px' }}>✓</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Available</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{availableVehicles}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3e5', color: '#d48a27', display: 'grid', placeItems: 'center', fontSize: '20px' }}>👤</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Assigned</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{assignedVehicles}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#f1eaff', color: '#8362ca', display: 'grid', placeItems: 'center', fontSize: '20px' }}>🛣️</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>On Trip</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{onTripVehicles}</div>
                        </div>
                    </div>
                </div>

                {/* ADD VEHICLE FORM */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', marginBottom: '30px', overflow: 'hidden' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>＋ Add New Vehicle</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Register a vehicle and assign an available driver.</p>
                    </div>
                    <form onSubmit={addVehicle} style={{ padding: '24px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Vehicle Type</label>
                                <select name="type" value={form.type} onChange={handleChange} style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb' }}>
                                    <option value="BIKE">Bike</option>
                                    <option value="TEMPO">Tempo</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Registration Number</label>
                                <input type="text" name="registrationNumber" value={form.registrationNumber} onChange={handleChange} placeholder="KA01AB1234" style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Assign Driver</label>
                                <select name="driver" value={form.driver} onChange={handleChange} style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb' }}>
                                    <option value="">Select Driver</option>
                                    {drivers.filter((driver) => driver.status === "AVAILABLE").map((driver) => (
                                        <option key={driver._id} value={driver._id}>{driver.name} ({driver.driverId})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Vehicle Purpose</label>
                                <select name="purpose" value={form.purpose} onChange={handleChange} style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb' }}>
                                    <option value="BOTH">Both</option>
                                    <option value="HOME DELIVERY">Home Delivery</option>
                                    <option value="MARKET PROCUREMENT">Market Procurement</option>
                                </select>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="primary-button" disabled={saving} style={{ height: '44px' }}>
                                {saving ? "Adding Vehicle..." : "+ Add Vehicle"}
                            </button>
                        </div>
                    </form>
                </section>

                {/* VEHICLE LIST */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden' }}>
                    
                    <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#fbfcfb', border: '1px solid var(--border)', padding: '0 16px', height: '44px', borderRadius: '12px', flex: '1 1 300px', maxWidth: '400px' }}>
                            <span style={{ color: '#9aa49f', fontSize: '18px' }}>⌕</span>
                            <input
                                type="text"
                                placeholder="Search vehicle, registration or driver..."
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
                                <option value="ON TRIP">On Trip</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading vehicles...</div>
                    ) : filteredVehicles.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>🚚</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No vehicles found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Try changing your search or status filter.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>VEHICLE ID</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>TYPE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>REGISTRATION</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>DRIVER</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>PURPOSE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px', textAlign: 'right' }}>ACTION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredVehicles.map((vehicle) => {
                                        const statusStyle = getStatusStyle(vehicle.status);

                                        return (
                                            <tr key={vehicle._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: '#5268d8', fontSize: '14px' }}>
                                                    {vehicle.vehicleId || "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '4px 10px', background: '#f0f3fa', color: '#526078', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>{vehicle.type || "—"}</span>
                                                </td>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)', letterSpacing: '0.5px' }}>
                                                    {vehicle.registrationNumber || "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text)' }}>
                                                    {getDriverName(vehicle)}
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>
                                                    {vehicle.purpose || "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '6px 10px', background: statusStyle.bg, color: statusStyle.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {vehicle.status || "UNKNOWN"}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                                    {vehicle.status === "AVAILABLE" && (
                                                        <button onClick={() => updateStatus(vehicle._id, "ON TRIP")} style={{ padding: '8px 12px', background: '#e9efff', color: '#405bc7', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            ▶ Start Trip
                                                        </button>
                                                    )}
                                                    {vehicle.status === "ASSIGNED" && (
                                                        <button onClick={() => updateStatus(vehicle._id, "ON TRIP")} style={{ padding: '8px 12px', background: '#e9efff', color: '#405bc7', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            ▶ Start Trip
                                                        </button>
                                                    )}
                                                    {vehicle.status === "ON TRIP" && (
                                                        <button onClick={() => updateStatus(vehicle._id, "AVAILABLE")} style={{ padding: '8px 12px', background: '#ffeded', color: '#c34747', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            ■ End Trip
                                                        </button>
                                                    )}
                                                    {!["AVAILABLE", "ASSIGNED", "ON TRIP"].includes(vehicle.status) && (
                                                        <span style={{ color: '#929bad', fontSize: '12px' }}>No action</span>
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
                        Showing {filteredVehicles.length} of {totalVehicles} vehicles
                    </div>
                </section>

            </div>
        </div>
    );
}

export default Vehicles;