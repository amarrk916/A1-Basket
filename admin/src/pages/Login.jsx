import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

export default function Login() {
    const { login, isAuthenticated, user } = useAuth();
    const navigate = useNavigate();

    const [isRegistering, setIsRegistering] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // If already logged in as Admin/Owner, redirect to dashboard
    if (isAuthenticated && ["OWNER", "ADMIN"].includes(user?.role)) {
        return <Navigate to="/" replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (isRegistering) {
                // --- CUSTOMER SIGN UP ---
                const res = await fetch("https://a1-basket-backend.onrender.com/api/auth/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, password })
                });
                const data = await res.json();
                
                if (!res.ok) throw new Error(data.message);
                
                // Save token and user
                sessionStorage.setItem("ai_basket_token", data.token);
                sessionStorage.setItem("ai_basket_user", JSON.stringify(data.user));
                
                // Redirect to Customer App (Assuming it runs on port 5174)
                window.location.href = `http://localhost:5174?token=${data.token}`;
                
            } else {
                // --- NORMAL LOGIN ---
                await login(email.trim(), password);
                
                // Determine where to send them based on role
                const savedUser = JSON.parse(sessionStorage.getItem("ai_basket_user") || "{}");
                const token = sessionStorage.getItem("ai_basket_token");
                
                if (savedUser.role === "CUSTOMER") {
                    window.location.href = `http://localhost:5174?token=${token}`;
                } else if (savedUser.role === "DRIVER" || savedUser.role === "EMPLOYEE") {
                    window.location.href = `http://localhost:5175?token=${token}`;
                } else {
                    navigate("/admin", { replace: true });
                }
            }
        } catch (err) {
            setError(err.message || "Unable to authenticate.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div className="login-decoration login-decoration-one" />
            <div className="login-decoration login-decoration-two" />

            <section className="login-brand-panel">
                <div className="login-brand">
                    <div className="login-logo">
                        <span>▰</span>
                        <span>▰</span>
                        <span>▰</span>
                    </div>

                    <div>
                        <h1>AI Basket</h1>
                        <p>SMART COMMERCE PLATFORM</p>
                    </div>
                </div>

                <div className="login-brand-content">
                    <span className="login-eyebrow">
                        INTELLIGENT RETAIL MANAGEMENT
                    </span>

                    <h2>
                        Everything in your store.
                        <br />
                        <span>Under control.</span>
                    </h2>

                    <p>
                        Manage your people, inventory, procurement
                        and logistics from one intelligent workspace.
                    </p>

                    <div className="login-feature-list">
                        <div>
                            <span>✓</span>
                            Real-time inventory management
                        </div>
                        <div>
                            <span>✓</span>
                            Connected operations and logistics
                        </div>
                        <div>
                            <span>✓</span>
                            One centralized workspace
                        </div>
                    </div>
                </div>

                <div className="login-brand-footer">
                    © {new Date().getFullYear()} AI Basket
                    <span>Built for smarter retail.</span>
                </div>
            </section>

            <section className="login-form-panel">
                <div className="login-form-container">
                    <div className="login-mobile-brand">
                        <div className="login-logo">
                            <span>▰</span>
                            <span>▰</span>
                            <span>▰</span>
                        </div>
                        <h2>AI Basket</h2>
                    </div>

                    <div className="login-heading">
                        <span className="login-welcome">
                            {isRegistering ? "JOIN AI BASKET" : "WELCOME BACK"}
                        </span>

                        <h2>{isRegistering ? "Create an account" : "Sign in to your workspace"}</h2>

                        <p>
                            {isRegistering 
                                ? "Enter your details to start shopping." 
                                : "Enter your credentials to access AI Basket."}
                        </p>
                    </div>

                    <form className="login-form" onSubmit={handleSubmit}>
                        
                        {/* Name Field (Only shows during Sign Up) */}
                        {isRegistering && (
                            <>
                                <label htmlFor="name">Full Name</label>
                                <div className="login-input-wrapper">
                                    <span className="login-input-icon">👤</span>
                                    <input
                                        id="name"
                                        type="text"
                                        placeholder="John Doe"
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        required
                                    />
                                </div>
                            </>
                        )}

                        <label htmlFor="email">Email address</label>
                        <div className="login-input-wrapper">
                            <span className="login-input-icon">✉</span>
                            <input
                                id="email"
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <div className="login-password-label">
                            <label htmlFor="password">Password</label>
                        </div>

                        <div className="login-input-wrapper">
                            <span className="login-input-icon">♙</span>
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                autoComplete={isRegistering ? "new-password" : "current-password"}
                                required
                            />
                            <button
                                type="button"
                                className="login-show-password"
                                onClick={() => setShowPassword((previous) => !previous)}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>

                        {error && (
                            <div className="login-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button className="login-submit" type="submit" disabled={loading}>
                            {loading ? (
                                "Processing..."
                            ) : (
                                <>
                                    {isRegistering ? "Create Account" : "Sign in to AI Basket"}
                                    <span>→</span>
                                </>
                            )}
                        </button>
                    </form>

                    {/* Toggle Login/Signup */}
                    <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '13px', color: '#82918a' }}>
                        {isRegistering ? "Already have an account? " : "New to AI Basket? "}
                        <button 
                            type="button" 
                            onClick={() => { setIsRegistering(!isRegistering); setError(""); }} 
                            style={{ background: 'none', border: 'none', color: '#13865a', fontWeight: '700', cursor: 'pointer', padding: 0 }}
                        >
                            {isRegistering ? "Sign in here" : "Create a customer account"}
                        </button>
                    </div>

                    <div className="login-security-note">
                        <span>🔒</span>
                        Secure access for authorized personnel
                    </div>

                    <p className="login-help">
                        Need access? Contact your AI Basket owner.
                    </p>
                </div>
            </section>
        </div>
    );
}