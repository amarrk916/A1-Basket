import { BrowserRouter, Navigate, Route, Routes, useOutletContext } from "react-router-dom";
import CustomerDashboard from "./CustomerDashboard";
import CustomerLayout from "./CustomerLayout";
import CustomerLogin from "./CustomerLogin";
import CustomerOrders from "./CustomerOrders";
import { CustomerAuthProvider } from "./context/CustomerAuthProvider";
import "./App.css";

function CustomerShopRoute() {
    const { cart, setCart } = useOutletContext();
    return <CustomerDashboard cart={cart} setCart={setCart} />;
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<CustomerLogin />} />
            <Route path="/" element={<CustomerLayout />}>
                <Route index element={<CustomerShopRoute />} />
                <Route path="orders" element={<CustomerOrders />} />
                <Route path="customer" element={<Navigate to="/" replace />} />
                <Route path="customer/orders" element={<Navigate to="/orders" replace />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <CustomerAuthProvider>
                <AppRoutes />
            </CustomerAuthProvider>
        </BrowserRouter>
    );
}

export default App;
