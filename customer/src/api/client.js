// customer/src/api/client.js
const BASE_URL = "https://a1-basket-backend.onrender.com/api";

export const apiRequest = async (endpoint, options = {}) => {
    // 1. Get the token from local storage
    const token = localStorage.getItem("token"); 

    const headers = {
        "Content-Type": "application/json",
        // 2. Add the token if it exists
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