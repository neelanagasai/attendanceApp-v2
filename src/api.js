import axios from 'axios';

// Log the environment variable to debug sync issues
console.log('Attempting to configure API. REACT_APP_API_BASE_URL:', process.env.REACT_APP_API_BASE_URL);

// Default to XAMPP-style backend path if no env var is set.
// Exported so other modules (like NetworkContext) can reuse the same base.
export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '/attendance_api/';
console.log('Using API base URL:', API_BASE_URL);

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    }
});

// Add a request interceptor to log every outgoing request for debugging
api.interceptors.request.use(request => {
    const fullUrl = `${request.baseURL || ''}${request.url}`;
    console.log('Starting API Request:', {
        method: request.method,
        url: fullUrl,
        data: request.data,
    });
    return request;
}, error => {
    console.error('API Request Error Interceptor:', error);
    return Promise.reject(error);
});

// Add a response interceptor to log responses for debugging
api.interceptors.response.use(response => {
    console.log('Received API Response:', {
        status: response.status,
        url: response.config.url,
        data: response.data,
    });
    return response;
}, error => {
    console.error('API Response Error Interceptor:', {
        message: error.message,
        url: error.config.url,
        status: error.response?.status,
        data: error.response?.data,
    });
    return Promise.reject(error);
});

export default api;