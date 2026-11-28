import {
    createContext,
    useContext,
    useState
} from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(
        () => sessionStorage.getItem("ai_basket_token")
    );

    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(
                sessionStorage.getItem("ai_basket_user")
            );
        } catch {
            return null;
        }
    });

    async function login(email, password) {
        const response = await fetch(
            "https://a1-basket-backend.onrender.com/api/auth/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Login failed."
            );
        }

        if (!["OWNER", "ADMIN"].includes(data.user.role)) {
            throw new Error(
                "This account cannot access the admin portal."
            );
        }

        sessionStorage.setItem(
            "ai_basket_token",
            data.token
        );

        sessionStorage.setItem(
            "ai_basket_user",
            JSON.stringify(data.user)
        );

        setToken(data.token);
        setUser(data.user);

        return data.user;
    }

    function logout() {
        sessionStorage.removeItem("ai_basket_token");
        sessionStorage.removeItem("ai_basket_user");

        setToken(null);
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                login,
                logout,
                isAuthenticated: Boolean(token && user)
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}