import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useCustomerAuth } from "./context/useCustomerAuth";

const API_BASE_URL = "https://a1-basket-backend.onrender.com/api";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

export default function CustomerLogin() {
    const buttonRef = useRef(null);
    const initializedRef = useRef(false);
    const navigate = useNavigate();
    const { isAuthenticated, login } = useCustomerAuth();
    const [mode, setMode] = useState("login");
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });
    const [error, setError] = useState("");
    const [signingIn, setSigningIn] = useState(false);

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) {
            return undefined;
        }

        let disposed = false;
        let script;

        const handleCredential = async ({ credential }) => {
            if (!credential || disposed) return;

            setSigningIn(true);
            setError("");

            try {
                const response = await fetch(`${API_BASE_URL}/auth/google`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ credential })
                });
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Google sign-in failed.");
                }

                login(data);
                navigate("/", { replace: true });
            } catch (requestError) {
                setError(requestError.message || "Google sign-in failed.");
            } finally {
                setSigningIn(false);
            }
        };

        const initializeGoogleButton = () => {
            if (
                disposed ||
                initializedRef.current ||
                !buttonRef.current ||
                !window.google?.accounts?.id
            ) {
                return;
            }

            initializedRef.current = true;
            window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: handleCredential
            });
            window.google.accounts.id.renderButton(buttonRef.current, {
                theme: "outline",
                size: "large",
                shape: "pill",
                text: "continue_with",
                width: Math.min(320, buttonRef.current.clientWidth || 320)
            });
        };

        if (window.google?.accounts?.id) {
            initializeGoogleButton();
        } else {
            script = document.querySelector("#google-identity-services");
            if (!script) {
                script = document.createElement("script");
                script.id = "google-identity-services";
                script.src = "https://accounts.google.com/gsi/client";
                script.async = true;
                script.defer = true;
                document.head.appendChild(script);
            }

            script.addEventListener("load", initializeGoogleButton);
            script.addEventListener("error", () => {
                if (!disposed) setError("Could not load Google sign-in. Check your connection.");
            });
        }

        return () => {
            disposed = true;
            script?.removeEventListener("load", initializeGoogleButton);
        };
    }, [login, navigate]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSigningIn(true);
        setError("");

        try {
            const endpoint = mode === "register" ? "register" : "login";
            const response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formData,
                    name: formData.name.trim(),
                    email: formData.email.trim()
                })
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to sign in.");
            }

            login(data);
            navigate("/", { replace: true });
        } catch (requestError) {
            setError(requestError.message || "Unable to sign in. Please try again.");
        } finally {
            setSigningIn(false);
        }
    };

    const changeMode = (nextMode) => {
        setMode(nextMode);
        setError("");
    };

    if (isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    return (
        <main className="customer-login-page">
            <div className="customer-login-shell">
                <section className="customer-login-brand-panel">
                    <div className="customer-login-brand">
                        <div className="customer-login-logo-frame">
                            <img src="/a1-basket-logo.png" alt="" />
                        </div>
                        <span>A1 Basket</span>
                    </div>

                    <div className="customer-login-copy">
                        <p className="customer-login-eyebrow">YOUR NEIGHBORHOOD GROCERY STORE</p>
                        <h1>Fresh finds.<br /><em>Feel-good days.</em></h1>
                        <p>
                            Bring home the good stuff with everyday groceries selected
                            for your table.
                        </p>
                    </div>

                    <div className="customer-login-highlights">
                        <span><strong>01</strong>Fresh picks</span>
                        <span><strong>02</strong>Easy checkout</span>
                        <span><strong>03</strong>Order updates</span>
                    </div>

                    <div className="customer-login-orbit" aria-hidden="true">
                        <span>🥑</span>
                        <span>🍊</span>
                        <span>🌿</span>
                    </div>

                    <p className="customer-login-brand-footer">A little fresher, every day.</p>
                </section>

                <section className="customer-login-card">
                    <p className="customer-login-panel-kicker">
                        {mode === "register" ? "CREATE YOUR ACCOUNT" : "MEMBER SIGN IN"}
                    </p>
                    <h2>{mode === "register" ? "Join the A1 Basket family." : "Welcome to your fresh start."}</h2>
                    <p className="customer-login-description">
                        {mode === "register"
                            ? "Create an account to shop and keep all your orders in one place."
                            : "Sign in to shop and keep all your orders in one place."}
                    </p>

                    <form className="customer-auth-form" onSubmit={handleSubmit}>
                        {mode === "register" && (
                            <label>
                                Full name
                                <input
                                    type="text"
                                    name="name"
                                    autoComplete="name"
                                    value={formData.name}
                                    onChange={(event) => setFormData((current) => ({
                                        ...current,
                                        name: event.target.value
                                    }))}
                                    required
                                    maxLength={100}
                                    disabled={signingIn}
                                />
                            </label>
                        )}
                        <label>
                            Email address
                            <input
                                type="email"
                                name="email"
                                autoComplete="email"
                                value={formData.email}
                                onChange={(event) => setFormData((current) => ({
                                    ...current,
                                    email: event.target.value
                                }))}
                                required
                                disabled={signingIn}
                            />
                        </label>
                        <label>
                            Password
                            <input
                                type="password"
                                name="password"
                                autoComplete={mode === "register" ? "new-password" : "current-password"}
                                value={formData.password}
                                onChange={(event) => setFormData((current) => ({
                                    ...current,
                                    password: event.target.value
                                }))}
                                required
                                minLength={mode === "register" ? 8 : undefined}
                                disabled={signingIn}
                            />
                        </label>
                        {error && <p className="customer-login-error" role="alert">{error}</p>}
                        {signingIn && <p className="customer-login-status">Signing you in…</p>}
                        <button className="customer-auth-submit" type="submit" disabled={signingIn}>
                            {signingIn
                                ? (mode === "register" ? "Creating account…" : "Signing in…")
                                : (mode === "register" ? "Create account" : "Sign in")}
                        </button>
                    </form>

                    <p className="customer-auth-switch">
                        {mode === "register" ? "Already have an account?" : "New to A1 Basket?"}
                        {" "}
                        <button
                            type="button"
                            onClick={() => changeMode(mode === "register" ? "login" : "register")}
                            disabled={signingIn}
                        >
                            {mode === "register" ? "Sign in" : "Create an account"}
                        </button>
                    </p>

                    {GOOGLE_CLIENT_ID && (
                        <>
                            <div className="customer-auth-divider"><span>or continue with Google</span></div>
                            <div className="google-signin-button" ref={buttonRef} />
                        </>
                    )}
                    <div className="customer-login-note">
                        <span aria-hidden="true">✓</span>
                        <p>Your password is securely hashed before it is stored.</p>
                    </div>
                    <p className="customer-login-privacy">
                        Never share your password or payment details.
                    </p>
                </section>
            </div>
        </main>
    );
}
