import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

const API_BASE_URL = "https://a1-basket-backend.onrender.com/api";

function Payroll() {
    const { token, logout } = useAuth();

    const [employees, setEmployees] = useState([]);
    const [payrolls, setPayrolls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        employeeId: "",
        month: "",
        allowance: ""
    });
    const [payrollPreviewState, setPayrollPreviewState] = useState(null);

    // Helper for secure API calls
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

    useEffect(() => {
        let isCurrent = true;
        const employeesRequest = apiRequest(`${API_BASE_URL}/employees`)
            .then((data) => {
                if (isCurrent) setEmployees(Array.isArray(data) ? data : []);
            })
            .catch((error) => {
                console.error("Failed to fetch employees:", error);
            });
        const payrollsRequest = apiRequest(`${API_BASE_URL}/payroll`)
            .then((data) => {
                if (isCurrent) setPayrolls(Array.isArray(data) ? data : []);
            })
            .catch((error) => {
                console.error("Failed to fetch payroll:", error);
            });

        Promise.all([employeesRequest, payrollsRequest]).finally(() => {
            if (isCurrent) setLoading(false);
        });

        return () => {
            isCurrent = false;
        };
    }, [apiRequest]);

    const previewKey = formData.employeeId && formData.month
        ? `${formData.employeeId}:${formData.month}`
        : "";
    const currentPreviewState =
        payrollPreviewState?.key === previewKey ? payrollPreviewState : null;
    const payrollPreview = currentPreviewState?.preview || null;
    const previewError = currentPreviewState?.error || "";
    const previewLoading = Boolean(previewKey && !currentPreviewState);

    useEffect(() => {
        if (!formData.employeeId || !formData.month) {
            return undefined;
        }

        let isCurrent = true;

        const query = new URLSearchParams({
            employeeId: formData.employeeId,
            month: formData.month
        });

        apiRequest(`${API_BASE_URL}/payroll/preview?${query}`)
            .then((preview) => {
                if (isCurrent) {
                    setPayrollPreviewState({
                        key: previewKey,
                        preview,
                        error: ""
                    });
                }
            })
            .catch((error) => {
                if (isCurrent) {
                    setPayrollPreviewState({
                        key: previewKey,
                        preview: null,
                        error: error.message || "Could not calculate payroll."
                    });
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [apiRequest, formData.employeeId, formData.month, previewKey]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const selectedEmployee = employees.find(
        (employee) => employee._id === formData.employeeId
    );

    const basicSalary = selectedEmployee ? Number(selectedEmployee.salary) : 0;
    const allowance = Number(formData.allowance || 0);
    const currentPayrollPreview =
        payrollPreview?.employee?._id === formData.employeeId &&
        payrollPreview?.month === formData.month
            ? payrollPreview
            : null;
    const attendanceDeduction = Number(currentPayrollPreview?.deduction || 0);
    const netSalary = basicSalary + allowance - attendanceDeduction;

    const createPayroll = async (e) => {
        e.preventDefault();

        if (!formData.employeeId || !formData.month) {
            alert("Please select an employee and month.");
            return;
        }

        if (!currentPayrollPreview || previewLoading) {
            alert("Wait for the attendance calculation to finish.");
            return;
        }

        if (netSalary < 0) {
            alert("Deduction cannot exceed total salary.");
            return;
        }

        try {
            setSaving(true);

            const data = await apiRequest(`${API_BASE_URL}/payroll`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    employeeId: formData.employeeId,
                    month: formData.month,
                    allowance
                })
            });

            setPayrolls((current) => [data, ...current]);
            setFormData({ employeeId: "", month: "", allowance: "" });
            alert("Payroll record created successfully!");

        } catch (error) {
            console.error("Payroll error:", error);
            alert(error.message || "Could not connect to backend.");
        } finally {
            setSaving(false);
        }
    };

    const markAsPaid = async (payroll) => {
        try {
            const data = await apiRequest(`${API_BASE_URL}/payroll/${payroll._id}/pay`, {
                method: "PATCH"
            });

            setPayrolls((current) =>
                current.map((item) => item._id === payroll._id ? data : item)
            );

        } catch (error) {
            console.error("Payment error:", error);
            alert(error.message || "Failed to mark payroll as paid.");
        }
    };

    const totalPayroll = payrolls.reduce((sum, payroll) => sum + Number(payroll.netSalary), 0);
    const pendingPayrolls = payrolls.filter((p) => p.paymentStatus === "PENDING").length;
    const paidPayrolls = payrolls.filter((p) => p.paymentStatus === "PAID").length;

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content">

                {/* HEADER */}
                <div className="page-header-flex">
                    <div>
                        <span style={{ color: 'var(--green)', fontSize: '11px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>
                            Financials
                        </span>
                        <h1 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '32px', letterSpacing: '-1.2px', color: 'var(--text)' }}>
                            Payroll
                        </h1>
                        <p style={{ margin: '8px 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                            Manage employee salaries and payment records.
                        </p>
                    </div>
                </div>

                {/* STATS */}
                <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
                    
                    {/* Records */}
                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon blue">📋</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span className="stat-title">Records</span>
                            <div className="stat-value" style={{ fontSize: '28px', whiteSpace: 'nowrap' }}>{payrolls.length}</div>
                        </div>
                    </div>

                    {/* Total Payroll */}
                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon green">₹</div>
                        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                            <span className="stat-title">Total Payroll</span>
                            <div className="stat-value" style={{ fontSize: '24px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                ₹{totalPayroll.toLocaleString("en-IN")}
                            </div>
                        </div>
                    </div>

                    {/* Pending */}
                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon red">⏳</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span className="stat-title">Pending</span>
                            <div className="stat-value" style={{ fontSize: '28px', whiteSpace: 'nowrap' }}>{pendingPayrolls}</div>
                        </div>
                    </div>

                    {/* Paid */}
                    <div className="stat-card" style={{ minHeight: 'auto', padding: '20px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                        <div className="stat-icon gold">✓</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span className="stat-title">Paid Records</span>
                            <div className="stat-value" style={{ fontSize: '28px', whiteSpace: 'nowrap' }}>{paidPayrolls}</div>
                        </div>
                    </div>
                </div>

                {/* CREATE PAYROLL FORM */}
                <section className="premium-table-card" style={{ marginBottom: '30px' }}>
                    <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>Create Payroll Record</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>Generate a new salary slip for an employee.</p>
                    </div>

                    <form onSubmit={createPayroll} style={{ padding: '24px' }}>
                        <div className="payroll-form-grid">
                            
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Employee *</label>
                                <select name="employeeId" value={formData.employeeId} onChange={handleChange} required>
                                    <option value="">Select Employee</option>
                                    {employees.filter((emp) => emp.status === "ACTIVE").map((employee) => (
                                        <option key={employee._id} value={employee._id}>
                                            {employee.employeeId} - {employee.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Salary Month *</label>
                                <input type="month" name="month" value={formData.month} onChange={handleChange} required />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Basic Salary (Auto)</label>
                                <input type="text" value={`₹${basicSalary.toLocaleString("en-IN")}`} readOnly style={{ background: '#f4f7f5', color: 'var(--text-light)', cursor: 'not-allowed' }} />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: '#59675f' }}>Extra Pay (Optional, ₹)</label>
                                <input type="number" name="allowance" min="0" placeholder="0" value={formData.allowance} onChange={handleChange} />
                                <small className="payroll-field-help">Overtime is tracked; enter any extra pay you approve.</small>
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '700', color: 'var(--green)' }}>Net Salary</label>
                                <input
                                    type="text"
                                    value={`₹${netSalary.toLocaleString("en-IN")}`}
                                    readOnly
                                    style={{ background: '#e5f5ed', color: 'var(--green)', fontWeight: '800', fontSize: '16px', border: '1px solid #c9efdc' }}
                                />
                            </div>

                        </div>

                        {formData.employeeId && formData.month && (
                            <div className="payroll-preview" aria-live="polite">
                                {previewLoading ? (
                                    <p>Calculating attendance…</p>
                                ) : previewError ? (
                                    <p className="payroll-preview-error" role="alert">{previewError}</p>
                                ) : currentPayrollPreview ? (
                                    <>
                                        <div><span>Hours worked</span><strong>{currentPayrollPreview.workedHours.toFixed(2)} / {currentPayrollPreview.expectedHours}</strong></div>
                                        <div><span>Exempt hours</span><strong>{currentPayrollPreview.exemptHours}</strong></div>
                                        <div><span>Deductible shortfall</span><strong>{currentPayrollPreview.deductionHours.toFixed(2)} hrs</strong></div>
                                        <div><span>Attendance deduction</span><strong>₹{currentPayrollPreview.deduction.toLocaleString("en-IN")}</strong></div>
                                        <div><span>Overtime (manual extra pay)</span><strong>{currentPayrollPreview.overtimeHours.toFixed(2)} hrs</strong></div>
                                    </>
                                ) : null}
                                <small>240 hours expected per calendar month; the first 16 shortfall hours are exempt. Extra pay is only added if you enter it.</small>
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="primary-button" style={{ height: '44px' }} disabled={saving || previewLoading || !currentPayrollPreview}>
                                {saving ? "Creating..." : "Create Payroll"}
                            </button>
                        </div>
                    </form>
                </section>

                {/* PAYROLL TABLE */}
                <section className="premium-table-card">
                    <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
                        <h3 style={{ margin: 0, fontFamily: 'Manrope, sans-serif', fontSize: '18px' }}>Payroll History</h3>
                        <p style={{ margin: '6px 0 0', color: 'var(--text-light)', fontSize: '13px' }}>View employee salary and payment records.</p>
                    </div>

                    {loading ? (
                        <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-light)' }}>Loading payroll...</div>
                    ) : payrolls.length === 0 ? (
                        <div style={{ padding: '50px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', marginBottom: '10px' }}>📋</div>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>No payroll records</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>Create a payroll record for an employee to begin.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table className="premium-table">
                                <thead>
                                    <tr>
                                        <th>PAYROLL ID</th>
                                        <th>EMPLOYEE</th>
                                        <th>MONTH</th>
                                        <th>BASIC SALARY</th>
                                        <th>ALLOWANCE</th>
                                        <th>DEDUCTION</th>
                                        <th>NET SALARY</th>
                                        <th>HOURS</th>
                                        <th>OVERTIME</th>
                                        <th>STATUS</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {payrolls.map((payroll) => (
                                        <tr key={payroll._id}>
                                            <td style={{ fontWeight: '700', color: 'var(--text)' }}>
                                                {payroll.payrollId}
                                            </td>
                                            <td>
                                                <div className="table-user-cell">
                                                    <div className="table-avatar">
                                                        {(payroll.employee?.name || "?").charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="table-user-info">
                                                        <strong>{payroll.employee?.name}</strong>
                                                        <span>{payroll.employee?.employeeId}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ color: 'var(--text-light)' }}>{payroll.month}</td>
                                            <td>₹{Number(payroll.basicSalary).toLocaleString("en-IN")}</td>
                                            <td style={{ color: 'var(--green)' }}>+₹{Number(payroll.allowance).toLocaleString("en-IN")}</td>
                                            <td style={{ color: 'var(--red)' }}>-₹{Number(payroll.deduction).toLocaleString("en-IN")}</td>
                                            <td style={{ fontWeight: '800', color: 'var(--text)' }}>
                                                ₹{Number(payroll.netSalary).toLocaleString("en-IN")}
                                            </td>
                                            <td>{Number(payroll.workedHours || 0).toFixed(2)} / {Number(payroll.expectedHours || 240)}</td>
                                            <td>{Number(payroll.overtimeHours || 0).toFixed(2)} hrs</td>
                                            <td>
                                                <span className={`status-badge ${payroll.paymentStatus === "PAID" ? "success" : "warning"}`}>
                                                    {payroll.paymentStatus}
                                                </span>
                                            </td>
                                            <td>
                                                {payroll.paymentStatus === "PENDING" ? (
                                                    <button
                                                        className="action-btn edit"
                                                        onClick={() => markAsPaid(payroll)}
                                                        style={{ padding: '8px 16px', fontSize: '12px' }}
                                                    >
                                                        Mark Paid
                                                    </button>
                                                ) : (
                                                    <span style={{ color: 'var(--green)', fontWeight: '700', fontSize: '12px' }}>✓ Paid</span>
                                                )}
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

export default Payroll;