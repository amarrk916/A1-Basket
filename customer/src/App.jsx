import { BrowserRouter, Routes, Route } from "react-router-dom";
import CustomerLayout from "./CustomerLayout";
import "./App.css";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/*" element={<CustomerLayout />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;