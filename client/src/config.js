const isDev = import.meta.env.DEV;
const defaultHost = isDev ? window.location.hostname : 'your-production-url.com';

export const API_URL = import.meta.env.VITE_API_URL || '';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;
