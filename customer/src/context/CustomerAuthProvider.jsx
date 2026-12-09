import { useCallback, useMemo, useState } from "react";
import { CustomerAuthContext } from "./AuthContext";

function readStoredUser() {
    try {
        return JSON.parse(sessionStorage.getItem("ai_basket_user"));
    } catch {
        return null;
    }
}

export function CustomerAuthProvider({ children }) {
    const [token, setToken] = useState(
        () => sessionStorage.getItem("ai_basket_token")
    );
    const [user, setUser] = useState(readStoredUser);

    const login = useCallback(({ token: nextToken, user: nextUser }) => {
        if (!nextToken || nextUser?.role !== "CUSTOMER") {
            throw new Error("A valid customer account is required.");
        }

        sessionStorage.setItem("ai_basket_token", nextToken);
        sessionStorage.setItem("ai_basket_user", JSON.stringify(nextUser));
        setToken(nextToken);
        setUser(nextUser);
    }, []);

    const logout = useCallback(() => {
        sessionStorage.removeItem("ai_basket_token");
        sessionStorage.removeItem("ai_basket_user");
        setToken(null);
        setUser(null);
    }, []);

    const value = useMemo(() => ({
        token,
        user,
        login,
        logout,
        isAuthenticated: Boolean(token && user?.role === "CUSTOMER")
    }), [token, user, login, logout]);

    return (
        <CustomerAuthContext.Provider value={value}>
            {children}
        </CustomerAuthContext.Provider>
    );
}
