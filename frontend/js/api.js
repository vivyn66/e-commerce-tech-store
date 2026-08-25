import { API_BASE_URL } from './config.js';

// Get authentication headers
function getHeaders(requiresAuth = false) {
    const headers = {
        'Content-Type': 'application/json'
    };
    if (requiresAuth) {
        const token = localStorage.getItem('token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }
    return headers;
}

// Handle HTTP response errors centrally
async function handleResponse(response) {
    if (response.status === 401) {
        // Token has expired or is invalid, redirect to login page
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('role');
        if (!window.location.pathname.endsWith('auth.html')) {
            window.location.href = 'auth.html';
        }
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || errData.message || `Request failed with status ${response.status}`);
    }

    // Return JSON if present, otherwise text, otherwise null
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
        return await response.json();
    }
    return await response.text();
}

export const api = {
    async get(endpoint, requiresAuth = false) {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'GET',
            headers: getHeaders(requiresAuth)
        });
        return handleResponse(response);
    },

    async post(endpoint, body, requiresAuth = false) {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: getHeaders(requiresAuth),
            body: JSON.stringify(body)
        });
        return handleResponse(response);
    },

    async put(endpoint, body, requiresAuth = false) {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'PUT',
            headers: getHeaders(requiresAuth),
            body: JSON.stringify(body)
        });
        return handleResponse(response);
    },

    async delete(endpoint, requiresAuth = false) {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'DELETE',
            headers: getHeaders(requiresAuth)
        });
        return handleResponse(response);
    }
};
