import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('studymind_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('studymind_token')
    }
    return Promise.reject(error)
  },
)

export function apiError(error, fallback = 'Something went wrong') {
  return error.response?.data?.detail || error.message || fallback
}

export default api
