import {
    BrowserRouter,
    Routes,
    Route,
    NavLink,
    Navigate,
    useNavigate
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

// Admin Pages
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Payroll from "./pages/Payroll";
import Products from "./pages/Products";
import Inventory from "./pages/Inventory";
import Procurement from "./pages/Procurement";
import Orders from "./pages/Orders";
import Vehicles from "./pages/Vehicles";
import Drivers from "./pages/Drivers";
import FleetTracking from "./pages/FleetTracking";
import Alerts from "./pages/Alerts";
import Reports from "./pages/Reports";
import Login from "./pages/Login";
import Attendance from "./pages/Attendance";

// Global Components
import Footer from "./components/Footer";

import "./App.css";

function Logo() {
    return (
        <div className="brand">
            <div className="brand-logo">
                <div className="logo-bars">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>

            <div className="brand-text">
                <h1>AI Basket</h1>
                <span>SMART COMMERCE</span>
            </div>
        </div>
    );
}

const navigation = [
    {
        title: "WORKSPACE",
        items: [
            { path: "/admin", label: "Overview", icon: "▦" }
        ]
    },
    {
        title: "MANAGEMENT",
        items: [
            { path: "/admin/employees", label: "Employees", icon: "♙" },
            { path: "/admin/attendance", label: "Attendance", icon: "🕒" },
            { path: "/admin/payroll", label: "Payroll", icon: "₹" }
        ]
    },
    {
        title: "INVENTORY",
        items: [
            { path: "/admin/products", label: "Products", icon: "◇" },
            { path: "/admin/inventory", label: "Inventory", icon: "▤" },
            { path: "/admin/procurement", label: "Procurement", icon: "▱" }
        ]
    },
    {
        title: "ORDERS & DELIVERY",
        items: [
            { path: "/admin/orders", label: "Orders", icon: "▣" },
            { path: "/admin/vehicles", label: "Vehicles", icon: "▰" },
            { path: "/admin/drivers", label: "Drivers", icon: "♙" },
            { path: "/admin/fleet", label: "Fleet & Tracking", icon: "⌖" }
        ]
    },
    {
        title: "INSIGHTS",
        items: [
            { path: "/admin/alerts", label: "Alerts", icon: "△" },
            { path: "/admin/reports", label: "Reports", icon: "⌁" }
        ]
    }
];

function ProtectedLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

    return (
        <div className="app-shell">

            {/* SIDEBAR */}
            <aside className="sidebar">
                <Logo />

                <div className="sidebar-scroll">
                    {navigation.map((section) => (
                        <div className="nav-section" key={section.title}>
                            <div className="nav-section-title">
                                {section.title}
                            </div>

                            {section.items.map((item) => (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={item.path === "/admin"}
                                    className={({ isActive }) =>
                                        `nav-link ${isActive ? "active" : ""}`
                                    }
                                >
                                    <span className="nav-link-icon">
                                        {item.icon}
                                    </span>
                                    <span>{item.label}</span>
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </div>

                {/* SUPPORT */}
                <div className="sidebar-support">
                    <div className="support-icon">△</div>
                    <div>
                        <strong>Need assistance?</strong>
                        <p>Our support team is always here.</p>
                    </div>
                </div>
            </aside>

            {/* MAIN */}
            <main 
                className="main-content" 
                style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
            >
                {/* HEADER */}
                <header className="topbar">
                    <div className="search-box">
                        <span className="search-icon">⌕</span>
                        <input type="text" placeholder="Search orders, products, customers..." />
                        <span className="search-key">Ctrl K</span>
                    </div>

                    <div className="topbar-actions">
                        <button type="button" className="notification-button" aria-label="Notifications">
                            ♧
                        </button>

                        <div className="admin-user">
                            <div className="admin-avatar">
                                {(user?.name || "A")
                                    .trim()
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((part) => part[0])
                                    .join("")
                                    .toUpperCase()}
                            </div>

                            <div className="admin-details">
                                <strong>{user?.name || "Admin"}</strong>
                                <span>
                                    {user?.role === "OWNER" ? "System Owner" : "Store Admin"}
                                </span>
                            </div>

                            <button type="button" onClick={handleLogout} className="logout-button">
                                Logout
                            </button>
                        </div>
                    </div>
                </header>

                {/* ADMIN CONTENT */}
                <div className="page-content" style={{ flex: 1 }}>
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/employees" element={<Employees />} />
                        <Route path="/attendance" element={<Attendance />} />
                        <Route path="/payroll" element={<Payroll />} />
                        <Route path="/products" element={<Products />} />
                        <Route path="/inventory" element={<Inventory />} />
                        <Route path="/procurement" element={<Procurement />} />
                        <Route path="/orders" element={<Orders />} />
                        <Route path="/vehicles" element={<Vehicles />} />
                        <Route path="/drivers" element={<Drivers />} />
                        <Route path="/fleet" element={<FleetTracking />} />
                        <Route path="/alerts" element={<Alerts />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="*" element={<Navigate to="/admin" replace />} />
                    </Routes>
                </div>

                {/* GLOBAL FOOTER */}
                <Footer />
            </main>
        </div>
    );
}

function AppRoutes() {
    const { isAuthenticated, user } = useAuth();
    const role = user?.role;

    return (
        <Routes>
            {/* LOGIN ROUTE */}
            <Route
                path="/login"
                element={
                    isAuthenticated ? (
                        ["OWNER", "ADMIN"].includes(role) ? <Navigate to="/admin" replace /> : <Navigate to="/" replace />
                    ) : (
                        <Login />
                    )
                }
            />

            {/* ADMIN & OWNER DASHBOARD */}
            <Route
                path="/admin/*"
                element={
                    isAuthenticated && ["OWNER", "ADMIN"].includes(role)
                        ? <ProtectedLayout />
                        : <Navigate to="/login" replace />
                }
            />

            {/* FALLBACK - If a customer or employee logs in here, 
                it will push them to the /login route, which will then 
                redirect them to their respective apps based on the logic in Login.jsx */}
            <Route 
                path="*" 
                element={
                    isAuthenticated ? (
                        ["OWNER", "ADMIN"].includes(role) ? <Navigate to="/admin" replace /> : <Navigate to="/customer" replace />
                    ) : (
                        <Navigate to="/login" replace />
                    )
                } 
            />
        </Routes>
    );
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <AppRoutes />
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;