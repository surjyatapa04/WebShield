
import api from './api'

export const getDashboardStats = async () => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.get('/api/dashboard/stats', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}
