import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

const API_URL = "https://a1-basket-backend.onrender.com/api/employees";

function Employees() {
    const { token, logout } = useAuth();

    const [employees, setEmployees] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savingRfidEmployeeId, setSavingRfidEmployeeId] = useState("");
    const [rfidDrafts, setRfidDrafts] = useState({});
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const emptyForm = {
        name: "",
        phone: "",
        email: "",
        role: "",
        department: "",
        salary: "",
        joiningDate: "",
        rfidCardUid: ""
    };

    const [formData, setFormData] = useState(emptyForm);

    const apiRequest = useCallback(async (url, options = {}) => {
        const response = await fetch(url, {
            ...options,
            headers: {
                ...(options.headers || {}),
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            logout();
            throw new Error("Your session has expired. Please log in again.");
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Request failed.");
        }

        return data;
    }, [token, logout]);

    const fetchEmployees = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const data = await apiRequest(API_URL);
            const employeeList = Array.isArray(data) ? data : [];
            setEmployees(employeeList);
            setRfidDrafts(
                Object.fromEntries(
                    employeeList.map((employee) => [
                        employee._id,
                        employee.rfidCardUid || ""
                    ])
                )
            );
        } catch (err) {
            console.error("Failed to fetch employees:", err);
            setError(err.message || "Failed to load employees.");
        } finally {
            setLoading(false);
        }
    }, [apiRequest]);

    useEffect(() => {
        fetchEmployees();
    }, [fetchEmployees]);

    const handleChange = (e) => {
        setFormData((current) => ({
            ...current,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");

        try {
            const data = await apiRequest(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formData,
                    salary: Number(formData.salary),
                    rfidCardUid: formData.rfidCardUid.trim().toUpperCase()
                })
            });

            setEmployees((current) => [data, ...current]);
            setRfidDrafts((current) => ({
                ...current,
                [data._id]: data.rfidCardUid || ""
            }));
            setFormData(emptyForm);
            setShowForm(false);
        } catch (err) {
            console.error("Failed to add employee:", err);
            setError(err.message || "Failed to add employee.");
        } finally {
            setSaving(false);
        }
    };

    const updateRfidCard = async (employee) => {
        setSavingRfidEmployeeId(employee._id);
        setError("");

        try {
            const rfidCardUid = (
                rfidDrafts[employee._id] ??
                employee.rfidCardUid ??
                ""
            ).trim().toUpperCase();
            const data = await apiRequest(
                `${API_URL}/${employee._id}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ rfidCardUid })
                }
            );

            setEmployees((current) =>
                current.map((item) => item._id === employee._id ? data : item)
            );
            setRfidDrafts((current) => ({
                ...current,
                [employee._id]: data.rfidCardUid || ""
            }));
        } catch (err) {
            console.error("Failed to update employee RFID card:", err);
            setError(err.message || "Failed to update employee RFID card.");
        } finally {
            setSavingRfidEmployeeId("");
        }
    };

    const updateStatus = async (employee, status) => {
        const previousStatus = employee.status;

        setEmployees((current) =>
            current.map((item) =>
                item._id === employee._id ? { ...item, status } : item
            )
        );

        setError("");

        try {
            const data = await apiRequest(
                `${API_URL}/${employee._id}/status`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status })
                }
            );

            setEmployees((current) =>
                current.map((item) =>
                    item._id === employee._id ? data : item
                )
            );
        } catch (err) {
            console.error("Failed to update employee status:", err);

            setEmployees((current) =>
                current.map((item) =>
                    item._id === employee._id
                        ? { ...item, status: previousStatus }
                        : item
                )
            );

            setError(err.message || "Failed to update employee status.");
        }
    };

    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((emp) => emp.status === "ACTIVE").length;
    const inactiveEmployees = employees.filter((emp) => emp.status === "INACTIVE").length;

    const departments = [
        ...new Set(employees.map((employee) => employee.department).filter(Boolean))
    ];

    const filteredEmployees = employees.filter((employee) => {
        const searchText = search.toLowerCase();

        const matchesSearch = [
            employee.employeeId, employee.name, employee.email, employee.phone, employee.role, employee.department
        ].some((value) => String(value || "").toLowerCase().includes(searchText));

        const matchesDepartment = departmentFilter === "ALL" || employee.department === departmentFilter;
        const matchesStatus = statusFilter === "ALL" || employee.status === statusFilter;

        return matchesSearch && matchesDepartment && matchesStatus;
    });

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">
                
                {/* HEADER */}
                <div className="page-header-flex">
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Staff Management
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Employees
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage your team, employee details and work status.
                        </p>
                    </div>

                    <button
                        className="primary-button"
                        onClick={() => setShowForm((current) => !current)}
                    >
                        {showForm ? "✕ Close Form" : "+ Add Employee"}
                    </button>
                </div>

                {error && (
                    <div className="dashboard-error" role="alert">
                        <span>{error}</span>
                        <button type="button" onClick={fetchEmployees}>Retry</button>
                    </div>
                )}

                {/* STATS */}
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '30px' }}>
                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon blue">👥</div>
                        <div>
                            <span className="stat-title">Total Employees</span>
                            <div className="stat-value" style={{ fontSize: '28px' }}>{totalEmployees}</div>
                        </div>
                    </div>

                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon green">✓</div>
                        <div>
                            <span className="stat-title">Active</span>
                            <div className="stat-value" style={{ fontSize: '28px' }}>{activeEmployees}</div>
                        </div>
                    </div>

                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon red">⊘</div>
                        <div>
                            <span className="stat-title">Inactive</span>
                            <div className="stat-value" style={{ fontSize: '28px' }}>{inactiveEmployees}</div>
                        </div>
                    </div>

                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon gold">▦</div>
                        <div>
                            <span className="stat-title">Departments</span>
                            <div className="stat-value" style={{ fontSize: '28px' }}>{departments.length}</div>
                        </div>
                    </div>
                </div>

                {/* FORM */}
                {showForm && (
                    <section className="premium-table-card" style={{ marginBottom: '30px' }}>
                        <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
                            <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>Add New Employee</h3>
                            <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Enter the employee's information below.</p>
                        </div>

                        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Employee Name *</label>
                                    <input type="text" name="name" placeholder="Enter full name" value={formData.name} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Phone Number *</label>
                                    <input type="tel" name="phone" placeholder="Enter phone number" value={formData.phone} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Email Address</label>
                                    <input type="email" name="email" placeholder="employee@example.com" value={formData.email} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Role / Designation *</label>
                                    <input type="text" name="role" placeholder="e.g. Store Assistant" value={formData.role} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Department</label>
                                    <select name="department" value={formData.department} onChange={handleChange}>
                                        <option value="">Select Department</option>
                                        <option value="Store">Store</option>
                                        <option value="Inventory">Inventory</option>
                                        <option value="Procurement">Procurement</option>
                                        <option value="Delivery">Delivery</option>
                                        <option value="Accounts">Accounts</option>
                                        <option value="Management">Management</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Monthly Salary (₹) *</label>
                                    <input type="number" name="salary" min="0" placeholder="18000" value={formData.salary} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Joining Date *</label>
                                    <input type="date" name="joiningDate" value={formData.joiningDate} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>RFID Card UID</label>
                                    <input type="text" name="rfidCardUid" placeholder="e.g. 04A1B2C3" value={formData.rfidCardUid} onChange={handleChange} maxLength={20} autoCapitalize="characters" />
                                    <small style={{ display: 'block', marginTop: '6px', color: 'var(--text-light)' }}>Scan the card with the ESP32 and enter the UID shown in Serial Monitor.</small>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button type="button" className="action-btn delete" style={{ padding: '0 24px', height: '44px' }} onClick={() => { setShowForm(false); setFormData(emptyForm); }}>
                                    Cancel
                                </button>
                                <button type="submit" className="primary-button" style={{ height: '44px' }} disabled={saving}>
                                    {saving ? "Saving..." : "Save Employee"}
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {/* TABLE SECTION */}
                <section className="premium-table-card">
                    <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>Employee Directory</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Search and manage your registered employees.</p>
                    </div>

                    <div className="page-toolbar">
                        <div className="page-search">
                            <span>⌕</span>
                            <input
                                type="search"
                                placeholder="Search name, ID, phone or role..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <select
                                aria-label="Filter by department"
                                value={departmentFilter}
                                onChange={(e) => setDepartmentFilter(e.target.value)}
                                style={{ height: '44px', padding: '0 16px', width: '180px' }}
                            >
                                <option value="ALL">All Departments</option>
                                {departments.map((department) => (
                                    <option key={department} value={department}>{department}</option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter by status"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                style={{ height: '44px', padding: '0 16px', width: '140px' }}
                            >
                                <option value="ALL">All Statuses</option>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading employees...</div>
                    ) : filteredEmployees.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>👥</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No employees found</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>
                                {employees.length === 0 ? "Add your first employee to get started." : "Try changing your search or filters."}
                            </p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table className="premium-table">
                                <thead>
                                    <tr>
                                        <th>EMPLOYEE</th>
                                        <th>CONTACT</th>
                                        <th>ROLE & DEPARTMENT</th>
                                        <th>MONTHLY SALARY</th>
                                        <th>JOINING DATE</th>
                                        <th>STATUS</th>
                                        <th>RFID CARD UID</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredEmployees.map((employee) => (
                                        <tr key={employee._id}>
                                            <td>
                                                <div className="table-user-cell">
                                                    <div className="table-avatar">
                                                        {(employee.name || "?").charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="table-user-info">
                                                        <strong>{employee.name}</strong>
                                                        <span>{employee.employeeId || "ID not assigned"}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="table-user-info">
                                                    <strong style={{ fontSize: '13px' }}>{employee.phone}</strong>
                                                    <span>{employee.email || "No email provided"}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="table-user-info">
                                                    <strong style={{ fontSize: '13px' }}>{employee.role}</strong>
                                                    <span>{employee.department || "Not assigned"}</span>
                                                </div>
                                            </td>
                                            <td style={{ fontWeight: '600', color: 'var(--text)' }}>
                                                ₹{Number(employee.salary || 0).toLocaleString("en-IN")}
                                            </td>
                                            <td style={{ color: 'var(--text-light)' }}>
                                                {employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString("en-IN") : "—"}
                                            </td>
                                            <td>
                                                <span className={`status-badge ${employee.status === "ACTIVE" ? "success" : "danger"}`}>
                                                    {employee.status || "UNKNOWN"}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '220px' }}>
                                                    <input
                                                        type="text"
                                                        aria-label={`RFID card UID for ${employee.name}`}
                                                        placeholder="Card UID"
                                                        value={rfidDrafts[employee._id] ?? employee.rfidCardUid ?? ""}
                                                        onChange={(event) => setRfidDrafts((current) => ({
                                                            ...current,
                                                            [employee._id]: event.target.value.toUpperCase()
                                                        }))}
                                                        maxLength={20}
                                                        style={{ minWidth: 0, width: '130px', height: '34px', padding: '0 8px', fontFamily: 'monospace' }}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => updateRfidCard(employee)}
                                                        disabled={savingRfidEmployeeId === employee._id}
                                                        style={{ height: '34px', padding: '0 10px', border: 'none', borderRadius: '6px', background: '#e8f5ed', color: 'var(--green)', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                                                    >
                                                        {savingRfidEmployeeId === employee._id ? "Saving..." : "Save"}
                                                    </button>
                                                </div>
                                            </td>
                                            <td>
                                                <select
                                                    aria-label={`Change status for ${employee.name}`}
                                                    value={employee.status || "INACTIVE"}
                                                    onChange={(e) => updateStatus(employee, e.target.value)}
                                                    style={{ height: '34px', fontSize: '12px', width: '110px', border: 'none', background: '#f4f7f5', fontWeight: '600' }}
                                                >
                                                    <option value="ACTIVE">Active</option>
                                                    <option value="INACTIVE">Inactive</option>
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Employees;