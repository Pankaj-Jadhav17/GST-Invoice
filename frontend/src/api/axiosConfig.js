import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const axiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data) {
    const data = error.response.data;
    if (data.message) return data.message;
    if (data.validationErrors) {
      const first = Object.values(data.validationErrors)[0];
      if (first) return first;
    }
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Unable to connect to the backend server. Please ensure Spring Boot is running on http://localhost:8080.';
  }
  return error?.message || fallback;
}

export default axiosInstance;
