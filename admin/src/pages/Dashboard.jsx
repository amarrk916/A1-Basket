import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = "https://a1-basket-backend.onrender.com/api";

const currency = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

const getOrderDate = (order) =>
    new Date(order.orderDate || order.createdAt || 0);

const startOfDay = (date) => {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
};

const extractArray = (data, key) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    return [];
};

const getStatusClass = (status) => {
    switch ((status || "").toUpperCase()) {
        case "DELIVERED":
        case "PAID":
        case "ACTIVE":
            return "status-success";
        case "OUT FOR DELIVERY":
        case "PACKED":
            return "status-info";
        case "FAILED":
        case "CANCELLED":
            return "status-danger";
        default:
            return "status-warning";
    }
};

function Dashboard() {
    const navigate = useNavigate();
    const { token, logout, user } = useAuth();

    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);
    const [chartPeriod, setChartPeriod] = useState(7);

    // 1. We only fetch data when the token changes (login/logout)
    useEffect(() => {
        let isMounted = true;

        const fetchData = async (showLoading = false) => {
            if (showLoading) setLoading(true);

            try {
                setError("");
                const headers = { Authorization: `Bearer ${token}` };
                const urls = [`${API}/products`, `${API}/orders`, `${API}/vehicles`];

                const responses = await Promise.all(urls.map((url) => fetch(url, { headers })));

                if (responses.some((response) => response.status === 401)) {
                    logout();
                    throw new Error("Your session has expired. Please log in again.");
                }

                if (responses.some((response) => !response.ok)) {
                    throw new Error("Unable to load dashboard data. Please try again.");
                }

                const [productsData, ordersData, vehiclesData] = await Promise.all(
                    responses.map((response) => response.json())
                );

                if (isMounted) {
                    setProducts(extractArray(productsData, "products"));
                    setOrders(extractArray(ordersData, "orders"));
                    setVehicles(extractArray(vehiclesData, "vehicles"));
                    setLastUpdated(new Date());
                }
            } catch (err) {
                console.error("Dashboard loading error:", err);
                if (isMounted) setError(err.message || "Unable to load dashboard data.");
            } finally {
                if (isMounted && showLoading) setLoading(false);
            }
        };

        // Initial load
        fetchData(true);

        // Setup interval for auto-refresh
        const interval = setInterval(() => fetchData(false), 30000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [token, logout]); // <--- Only depends on token and logout

    const today = useMemo(() => startOfDay(new Date()), []);

    const tomorrow = useMemo(() => {
        const date = new Date(today);
        date.setDate(date.getDate() + 1);
        return date;
    }, [today]);

    const todayOrders = useMemo(() => {
        return orders.filter((order) => {
            const date = getOrderDate(order);
            return date >= today && date < tomorrow;
        });
    }, [orders, today, tomorrow]);

    const paidOrders = useMemo(
        () => orders.filter((order) => order.paymentStatus === "PAID"),
        [orders]
    );

    const todayRevenue = todayOrders
        .filter((order) => order.paymentStatus === "PAID")
        .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

    const totalPaidRevenue = paidOrders.reduce(
        (total, order) => total + Number(order.totalAmount || 0), 0
    );

    const lowStockProducts = useMemo(() => {
        return products.filter((product) => {
            const quantity = Number(product.quantity);
            const minimum = Number(product.minimumStock);
            return (
                Number.isFinite(quantity) &&
                Number.isFinite(minimum) &&
                quantity <= minimum
            );
        });
    }, [products]);

    const activeDeliveries = useMemo(
        () => orders.filter((order) => order.status === "OUT FOR DELIVERY"),
        [orders]
    );

    const recentOrders = useMemo(() => {
        return [...orders]
            .sort((a, b) => getOrderDate(b) - getOrderDate(a))
            .slice(0, 5);
    }, [orders]);

    const chartData = useMemo(() => {
        const now = new Date();
        const data = [];

        for (let i = chartPeriod - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(now.getDate() - i);

            const start = startOfDay(date);
            const end = new Date(start);
            end.setDate(end.getDate() + 1);

            const revenue = paidOrders
                .filter((order) => {
                    const orderDate = getOrderDate(order);
                    return orderDate >= start && orderDate < end;
                })
                .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

            data.push({
                date: start,
                revenue,
                label: start.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                }),
            });
        }

        return data;
    }, [paidOrders, chartPeriod]);

    const maxRevenue = Math.max(...chartData.map((item) => item.revenue), 1);
    const chartTotal = chartData.reduce((total, item) => total + item.revenue, 0);

    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    const formattedDate = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const stats = [
        {
            title: "Today's revenue",
            value: currency(todayRevenue),
            icon: "₹",
            tone: "green",
            description: `${todayOrders.length} orders placed today`,
            path: "/reports",
        },
        {
            title: "Total orders",
            value: orders.length.toLocaleString("en-IN"),
            icon: "▤",
            tone: "gold",
            description: `${paidOrders.length} paid orders`,
            path: "/orders",
        },
        {
            title: "Low stock items",
            value: lowStockProducts.length.toLocaleString("en-IN"),
            icon: "◇",
            tone: "red",
            description: "Products requiring attention",
            path: "/inventory",
        },
        {
            title: "Active deliveries",
            value: activeDeliveries.length.toLocaleString("en-IN"),
            icon: "➤",
            tone: "blue",
            description: "Orders out for delivery",
            path: "/fleet",
        },
    ];

    return (
        <div className="standard-page-wrapper">
            <div className="standard-page-content dashboard">
                
                {loading ? (
                    <div>
                        <div className="dashboard-heading">
                            <div>
                                <div className="dashboard-date">AI BASKET OVERVIEW</div>
                                <h1>Loading your dashboard...</h1>
                                <p>Fetching the latest store information.</p>
                            </div>
                        </div>
                        <div className="dashboard-loading" role="status">
                            Loading products, orders and vehicles...
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="dashboard-heading">
                            <div>
                                <div className="dashboard-date">
                                    {formattedDate.toUpperCase()}
                                </div>

                                <h1>
                                    {greeting}, {user?.name || "Administrator"}
                                </h1>

                                <p>
                                    Here's what's happening across your store today.
                                </p>

                                {lastUpdated && (
                                    <small className="dashboard-updated">
                                        Last updated: {lastUpdated.toLocaleTimeString("en-IN")}
                                    </small>
                                )}
                            </div>

                            <button
                                className="primary-button"
                                onClick={() => navigate("/products")}
                            >
                                <span>+</span> Add new product
                            </button>
                        </div>

                        {error && (
                            <div className="dashboard-error" role="alert">
                                <span>{error}</span>
                                {/* Note: we just reload the page to retry for simplicity now */}
                                <button onClick={() => window.location.reload()}>Retry</button>
                            </div>
                        )}

                        <div className="stats-grid">
                            {stats.map((stat) => (
                                <button
                                    className="stat-card dashboard-stat-button"
                                    key={stat.title}
                                    onClick={() => navigate(stat.path)}
                                    type="button"
                                >
                                    <div className="stat-top">
                                        <div className="stat-title">{stat.title}</div>
                                        <div className={`stat-icon ${stat.tone}`}>
                                            {stat.icon}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="stat-value">{stat.value}</div>
                                        <div className="stat-change">
                                            <span>{stat.description}</span>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        <div className="dashboard-card chart-card">
                            <div className="card-header">
                                <div>
                                    <h2 className="card-title">Revenue overview</h2>
                                    <p className="card-subtitle">
                                        Revenue from paid orders · {chartPeriod} days
                                    </p>
                                </div>

                                <div className="chart-tabs">
                                    {[
                                        { label: "7 days", value: 7 },
                                        { label: "30 days", value: 30 },
                                        { label: "3 months", value: 90 },
                                    ].map((period) => (
                                        <button
                                            key={period.value}
                                            className={`chart-tab ${chartPeriod === period.value ? "active" : ""}`}
                                            onClick={() => setChartPeriod(period.value)}
                                            type="button"
                                        >
                                            {period.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="chart-summary">
                                <strong>{currency(chartTotal)}</strong>
                                <span>Paid revenue in the selected period</span>
                            </div>

                            <div
                                className="chart-area dashboard-real-chart"
                                role="img"
                                aria-label={`Paid revenue over the last ${chartPeriod} days`}
                            >
                                <div className="chart-grid">
                                    {[0, 1, 2, 3].map((line) => (
                                        <div className="chart-line" key={line} />
                                    ))}
                                </div>

                                <div className="chart-bars">
                                    {chartData.map((item) => (
                                        <div
                                            className="chart-bar-wrap"
                                            key={item.date.toISOString()}
                                        >
                                            <div
                                                className={`chart-bar ${item.revenue > 0 ? "highlight" : ""}`}
                                                style={{
                                                    height: item.revenue > 0
                                                        ? `${Math.max((item.revenue / maxRevenue) * 100, 4)}%`
                                                        : "0%",
                                                }}
                                                title={`${item.label}: ${currency(item.revenue)}`}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="chart-labels">
                                {chartData.map((item, index) => {
                                    const showLabel =
                                        chartPeriod === 7 ||
                                        index === 0 ||
                                        index === chartData.length - 1 ||
                                        index % Math.ceil(chartPeriod / 6) === 0;

                                    return (
                                        <span key={item.date.toISOString()}>
                                            {showLabel ? item.label : ""}
                                        </span>
                                    );
                                })}
                            </div>

                            {chartTotal === 0 && (
                                <p className="dashboard-chart-empty">
                                    No paid orders recorded for this period yet.
                                </p>
                            )}
                        </div>

                        <div className="dashboard-lower-grid">
                            <div className="dashboard-card">
                                <div className="card-header">
                                    <div>
                                        <h2 className="card-title">Recent orders</h2>
                                        <p className="card-subtitle">
                                            Latest customer orders
                                        </p>
                                    </div>

                                    <button
                                        className="dashboard-text-button"
                                        onClick={() => navigate("/orders")}
                                        type="button"
                                    >
                                        View all →
                                    </button>
                                </div>

                                <div className="orders-list">
                                    {recentOrders.length === 0 ? (
                                        <div className="dashboard-empty">
                                            <strong>No orders yet</strong>
                                            <p>
                                                New customer orders will appear here.
                                            </p>
                                        </div>
                                    ) : (
                                        recentOrders.map((order) => (
                                            <div className="order-row" key={order._id}>
                                                <div className="order-avatar">
                                                    {(order.customer || "C")
                                                        .trim()
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <div className="order-info">
                                                    <strong>
                                                        {order.orderId || "Order"}
                                                    </strong>
                                                    <span>
                                                        {order.customer || "Customer"}
                                                    </span>
                                                    <span className="order-date">
                                                        {getOrderDate(order).toLocaleDateString("en-IN")}
                                                    </span>
                                                </div>

                                                <div className="order-right">
                                                    <div className="order-amount">
                                                        {currency(order.totalAmount)}
                                                    </div>
                                                    <span
                                                        className={`dashboard-status ${getStatusClass(order.status)}`}
                                                    >
                                                        {order.status || "PLACED"}
                                                    </span>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="dashboard-card">
                                <div className="card-header">
                                    <div>
                                        <h2 className="card-title">Inventory alerts</h2>
                                        <p className="card-subtitle">
                                            Products requiring attention
                                        </p>
                                    </div>

                                    <button
                                        className="dashboard-text-button"
                                        onClick={() => navigate("/inventory")}
                                        type="button"
                                    >
                                        View inventory →
                                    </button>
                                </div>

                                <div className="alert-list">
                                    {lowStockProducts.length === 0 ? (
                                        <div className="dashboard-empty">
                                            <strong>Inventory is healthy</strong>
                                            <p>
                                                No products are at or below minimum stock.
                                            </p>
                                        </div>
                                    ) : (
                                        lowStockProducts.slice(0, 5).map((product) => (
                                            <div className="alert-item" key={product._id}>
                                                <div className="alert-content">
                                                    <strong>{product.name}</strong>
                                                    <span>
                                                        Stock: {product.quantity} · Minimum: {product.minimumStock}
                                                    </span>
                                                </div>
                                                <span className="dashboard-status status-danger">
                                                    LOW STOCK
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="dashboard-footer-note">
                            Revenue includes orders marked PAID only. All-time paid revenue:{" "}
                            {currency(totalPaidRevenue)}. Vehicle records: {vehicles.length}.
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default Dashboard;