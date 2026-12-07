import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

const API = "https://a1-basket-backend.onrender.com/api";

function Attendance() {
    const { token } = useAuth();
    
    const [employees, setEmployees] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        employeeId: "",
        date: "",
        status: "PRESENT"
    });

    const getHeaders = useCallback(() => {
        return {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        };
    }, [token]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API}/employees`, { headers: getHeaders() });
            const data = await response.json();
            if (response.ok) setEmployees(data);
        } catch (error) {
            console.error("Failed to fetch employees:", error);
        }
    }, [getHeaders]);

    const fetchAttendance = useCallback(async () => {
        try {
            const response = await fetch(`${API}/attendance`, { headers: getHeaders() });
            const data = await response.json();
            if (response.ok) setAttendance(data);
        } catch (error) {
            console.error("Failed to fetch attendance:", error);
        } finally {
            setLoading(false);
        }
    }, [getHeaders]);

    useEffect(() => {
        fetchEmployees();
        fetchAttendance();

        const attendanceRefresh = setInterval(fetchAttendance, 10000);
        return () => clearInterval(attendanceRefresh);
    }, [fetchEmployees, fetchAttendance]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const createAttendance = async (e) => {
        e.preventDefault();
        if (!formData.employeeId || !formData.date) return alert("Please select employee and date.");

        try {
            setSaving(true);
            const response = await fetch(`${API}/attendance`, {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to create attendance");

            setAttendance((current) => [data, ...current]);
            setFormData({ employeeId: "", date: "", status: "PRESENT" });
            alert("Attendance record created!");
        } catch (error) {
            console.error("Attendance error:", error);
            alert("Could not connect to backend.");
        } finally {
            setSaving(false);
        }
    };

    const checkIn = async (record) => {
        try {
            const response = await fetch(`${API}/attendance/${record._id}/check-in`, {
                method: "PATCH",
                headers: getHeaders()
            });
            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to check in");

            setAttendance((current) => current.map((item) => item._id === record._id ? data : item));
        } catch (error) {
            console.error("Check-in error:", error);
        }
    };

    const checkOut = async (record) => {
        try {
            const response = await fetch(`${API}/attendance/${record._id}/check-out`, {
                method: "PATCH",
                headers: getHeaders()
            });
            const data = await response.json();
            if (!response.ok) return alert(data.message || "Failed to check out");

            setAttendance((current) => current.map((item) => item._id === record._id ? data : item));
        } catch (error) {
            console.error("Check-out error:", error);
        }
    };

    const presentCount = attendance.filter((r) => r.status === "PRESENT").length;
    const absentCount = attendance.filter((r) => r.status === "ABSENT").length;
    const leaveCount = attendance.filter((r) => r.status === "LEAVE").length;

    const getStatusStyle = (status) => {
        if (status === "PRESENT") return { bg: "#e8f5ed", text: "var(--green)" };
        if (status === "ABSENT") return { bg: "#ffeded", text: "#c34747" };
        if (status === "LEAVE") return { bg: "#fff3dc", text: "#a66a0b" };
        return { bg: "#f4f7f5", text: "var(--text-light)" };
    };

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
                            Attendance
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Record employee attendance and working hours.
                        </p>
                    </div>
                </div>

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eaf1ff', color: '#3b76bd', display: 'grid', placeItems: 'center', fontSize: '20px' }}>📋</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Total Records</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{attendance.length}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e8f5ed', color: 'var(--green)', display: 'grid', placeItems: 'center', fontSize: '20px' }}>✓</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Present</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{presentCount}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ffeded', color: '#c34747', display: 'grid', placeItems: 'center', fontSize: '20px' }}>⊘</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>Absent</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{absentCount}</div>
                        </div>
                    </div>
                    <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fff3dc', color: '#a66a0b', display: 'grid', placeItems: 'center', fontSize: '20px' }}>⏳</div>
                        <div>
                            <span style={{ display: 'block', color: 'var(--text-light)', fontSize: '13px', fontWeight: '600' }}>On Leave</span>
                            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text)' }}>{leaveCount}</div>
                        </div>
                    </div>
                </div>

                {/* CREATE ATTENDANCE FORM */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', marginBottom: '30px', overflow: 'hidden' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>🕒 Mark Attendance</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Create a new attendance record for an employee.</p>
                    </div>
                    <form onSubmit={createAttendance} style={{ padding: '24px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Employee</label>
                                <select name="employeeId" value={formData.employeeId} onChange={handleChange} required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb' }}>
                                    <option value="">Select Employee</option>
                                    {employees.filter((e) => e.status === "ACTIVE").map((employee) => (
                                        <option key={employee._id} value={employee._id}>{employee.employeeId} - {employee.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Date</label>
                                <input type="date" name="date" value={formData.date} onChange={handleChange} required style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Status</label>
                                <select name="status" value={formData.status} onChange={handleChange} style={{ width: '100%', height: '44px', padding: '0 12px', borderRadius: '10px', border: '1px solid var(--border)', background: '#fbfcfb' }}>
                                    <option value="PRESENT">PRESENT</option>
                                    <option value="ABSENT">ABSENT</option>
                                    <option value="HALF DAY">HALF DAY</option>
                                    <option value="LEAVE">LEAVE</option>
                                </select>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="primary-button" disabled={saving} style={{ height: '44px' }}>
                                {saving ? "Saving..." : "Mark Attendance"}
                            </button>
                        </div>
                    </form>
                </section>

                {/* ATTENDANCE TABLE */}
                <section style={{ background: 'white', border: '1px solid var(--border)', borderRadius: '18px', overflow: 'hidden' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>📋 Attendance Records</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Manage employee attendance and working hours.</p>
                    </div>

                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading attendance...</div>
                    ) : attendance.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>📋</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No attendance records</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Mark attendance for an employee to create the first record.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                                <thead>
                                    <tr style={{ background: '#f7faf8', borderBottom: '1px solid var(--border)' }}>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>EMPLOYEE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>DATE</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>STATUS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>CHECK IN</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>CHECK OUT</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px' }}>WORKING HRS</th>
                                        <th style={{ padding: '16px 20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-light)', letterSpacing: '0.5px', textAlign: 'right' }}>ACTION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {attendance.map((record) => {
                                        const statusStyle = getStatusStyle(record.status);

                                        return (
                                            <tr key={record._id} style={{ borderBottom: '1px solid #edf1ee' }}>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#edf1ff', color: '#465fe5', display: 'grid', placeItems: 'center', fontWeight: '800', fontSize: '14px' }}>
                                                            {(record.employee?.name || "?").charAt(0).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: '700', color: 'var(--text)', fontSize: '14px' }}>{record.employee?.name || "Unknown"}</div>
                                                            <div style={{ color: 'var(--text-light)', fontSize: '11px', marginTop: '2px' }}>{record.employee?.employeeId}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text)', fontSize: '13px' }}>
                                                    {new Date(record.date).toLocaleDateString("en-IN", { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </td>
                                                <td style={{ padding: '16px 20px' }}>
                                                    <span style={{ padding: '6px 10px', background: statusStyle.bg, color: statusStyle.text, borderRadius: '20px', fontSize: '11px', fontWeight: '700' }}>
                                                        {record.status}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>
                                                    {record.checkIn ? new Date(record.checkIn).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px', color: 'var(--text-light)', fontSize: '13px' }}>
                                                    {record.checkOut ? new Date(record.checkOut).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"}
                                                </td>
                                                <td style={{ padding: '16px 20px', fontWeight: '700', color: 'var(--text)', fontSize: '13px' }}>
                                                    {record.workingHours ? `${record.workingHours} hrs` : "-"}
                                                </td>
                                                <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                                                    {!record.checkIn && record.status === "PRESENT" && (
                                                        <button onClick={() => checkIn(record)} style={{ padding: '8px 12px', background: '#e8f5ed', color: 'var(--green)', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            Check In
                                                        </button>
                                                    )}
                                                    {record.checkIn && !record.checkOut && record.status === "PRESENT" && (
                                                        <button onClick={() => checkOut(record)} style={{ padding: '8px 12px', background: '#fff3dc', color: '#a66a0b', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                                                            Check Out
                                                        </button>
                                                    )}
                                                    {record.checkOut && (
                                                        <span style={{ color: 'var(--green)', fontWeight: '700', fontSize: '12px' }}>✓ Completed</span>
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

            </div>
        </div>
    );
}

export default Attendance;