import { useState } from "react";
import { Routes, Route, NavLink, useNavigate } from "react-router-dom";
import CustomerDashboard from "./CustomerDashboard";
import CustomerOrders from "./CustomerOrders";
import Footer from "./Footer"; // Make sure you created Footer.jsx in src/
import ShoppingAssistant from "./ShoppingAssistant";

export default function CustomerLayout() {
    const navigate = useNavigate();
    const [cart, setCart] = useState([]);

    // Temporary fake user so the UI doesn't break
    const user = { name: "Customer" };
    
    const handleLogout = () => {
        navigate("/login");
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--background)' }}>
            
            {/* TOP NAVBAR */}
            <header style={{ background: 'white', padding: '0 40px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 100 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--green)', display: 'grid', placeItems: 'center' }}>
                            <span style={{ color: 'white', fontSize: '18px', fontWeight: '800' }}>AI</span>
                        </div>
                        <h1 style={{ margin: 0, fontSize: '20px', fontFamily: 'Manrope, sans-serif', fontWeight: '800' }}>AI Basket Store</h1>
                    </div>

                    <nav style={{ display: 'flex', gap: '20px' }}>
                        <NavLink to="/customer" end style={({ isActive }) => ({ textDecoration: 'none', color: isActive ? 'var(--green)' : 'var(--text-light)', fontWeight: '600', fontSize: '14px' })}>Shop</NavLink>
                        <NavLink to="/customer/orders" style={({ isActive }) => ({ textDecoration: 'none', color: isActive ? 'var(--green)' : 'var(--text-light)', fontWeight: '600', fontSize: '14px' })}>My Orders</NavLink>
                    </nav>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f4f7f5', padding: '8px 16px', borderRadius: '20px', fontSize: '14px', fontWeight: '700', color: 'var(--text)' }}>
                        <span>🛒 Cart</span>
                        <span style={{ background: 'var(--green)', color: 'white', padding: '2px 8px', borderRadius: '10px', fontSize: '12px' }}>
                            {cart.reduce((total, item) => total + Number(item.qty || 0), 0)}
                        </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderLeft: '1px solid var(--border)', paddingLeft: '24px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '600' }}>Hi, {user?.name || "Customer"}</span>
                        <button onClick={handleLogout} className="logout-button">Logout</button>
                    </div>
                </div>
            </header>

            {/* MAIN CONTENT */}
            <main style={{ flex: 1, padding: '40px', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
                <Routes>
                    <Route path="/" element={<CustomerDashboard cart={cart} setCart={setCart} />} />
                    <Route path="/orders" element={<CustomerOrders />} />
                </Routes>
            </main>

            {/* GLOBAL FOOTER */}
            <Footer />
            <ShoppingAssistant />

        </div>
    );
}