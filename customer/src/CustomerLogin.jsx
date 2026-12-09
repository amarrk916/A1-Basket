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
    const [error, setError] = useState(
        GOOGLE_CLIENT_ID ? "" : "Google sign-in is not configured for this store yet."
    );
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
                    <p className="customer-login-panel-kicker">MEMBER SIGN IN</p>
                    <h2>Welcome to your fresh start.</h2>
                    <p className="customer-login-description">
                        Sign in with Google to shop and keep all your orders in one place.
                    </p>
                    <div className="google-signin-button" ref={buttonRef} />
                    {signingIn && <p className="customer-login-status">Signing you in…</p>}
                    {error && <p className="customer-login-error" role="alert">{error}</p>}
                    <div className="customer-login-note">
                        <span aria-hidden="true">✓</span>
                        <p>Secure sign-in with Google. No new password to remember.</p>
                    </div>
                    <p className="customer-login-privacy">
                        Your Google account is used only to sign you in.
                    </p>
                </section>
            </div>
        </main>
    );
}
