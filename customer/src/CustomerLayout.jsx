import { useState } from "react";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import Footer from "./Footer";
import ShoppingAssistant from "./ShoppingAssistant";
import { useCustomerAuth } from "./context/useCustomerAuth";

export default function CustomerLayout() {
    const navigate = useNavigate();
    const { user, logout, isAuthenticated } = useCustomerAuth();
    const [cart, setCart] = useState([]);

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    const handleLogout = () => {
        logout();
        setCart([]);
        navigate("/login", { replace: true });
    };

    return (
        <div className="customer-app">
            <header className="customer-header">
                <NavLink className="customer-brand" to="/" aria-label="A1 Basket home">
                    <img src="/a1-basket-logo.png" alt="" />
                    <span>A1 Basket</span>
                </NavLink>

                <nav className="customer-nav" aria-label="Customer navigation">
                    <NavLink to="/" end>Shop</NavLink>
                    <NavLink to="/orders">My Orders</NavLink>
                </nav>

                <div className="customer-header-actions">
                    <div className="customer-cart-count" aria-label={`${cart.reduce((total, item) => total + Number(item.qty || 0), 0)} items in cart`}>
                        <span aria-hidden="true">🛒</span>
                        <span>{cart.reduce((total, item) => total + Number(item.qty || 0), 0)}</span>
                    </div>
                    <div className="customer-account">
                        <span className="customer-account-name">
                            Hi, {user?.name || "Customer"}
                        </span>
                        <button type="button" onClick={handleLogout}>Sign out</button>
                    </div>
                </div>
            </header>

            <main className="customer-main">
                <Outlet context={{ cart, setCart }} />
            </main>

            <Footer />
            <ShoppingAssistant />
        </div>
    );
}
