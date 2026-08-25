// Centralized API configuration
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

export const API_BASE_URL = isLocal 
    ? 'http://localhost:8080/api' 
    : 'https://e-commerce-tech-store-backend.onrender.com/api';
