// v2

const BASE_URL = "https://a1-basket-backend.onrender.com/api";

export const apiRequest = async (endpoint, options = {}) => {
    const token = sessionStorage.getItem("ai_basket_token") || localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
};