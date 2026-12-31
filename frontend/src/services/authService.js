
import api from './api'

export const registerUser = async (userData) => {
  const response = await api.post('/api/auth/register', userData)
  return response.data
}

export const loginUser = async (credentials) => {
  const response = await api.post('/api/auth/login', credentials)
  return response.data
}

export const getCurrentUser = async (token) => {
  const response = await api.get('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

// Update the logged-in user's profile
export const updateMyProfile = async (profileData) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.patch('/api/auth/me', profileData, {
    headers: { Authorization: `Bearer ${token}` },
  })

  return response.data
}

// Change the logged-in user's password
export const changeMyPassword = async (passwordData) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.post(
    '/api/auth/change-password',
    passwordData,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )

  return response.data
}
