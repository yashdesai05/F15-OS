import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import axios from 'axios';
import { useAuthStore } from './store.js';
import { API_URL } from './config.js';

console.log('main.jsx: API_URL is', API_URL);
axios.defaults.baseURL = API_URL;

axios.interceptors.request.use(config => {
    const token = useAuthStore.getState().token;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axios.interceptors.response.use(
    response => response,
    error => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            console.warn('[Auth] Token expired or invalid. Logging out...');
            useAuthStore.getState().logout();
        }
        return Promise.reject(error);
    }
);

console.log('main.jsx: Attempting to render root...');
try {
  const root = createRoot(document.getElementById('root'));
  root.render(
    <StrictMode>
      <ErrorBoundary>
          <App />
      </ErrorBoundary>
    </StrictMode>,
  );
  console.log('main.jsx: Render called.');
} catch (error) {
  console.error('main.jsx: Critical render error:', error);
}
