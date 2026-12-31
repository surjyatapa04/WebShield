
import api from './api'

// Add a new website
export const addWebsite = async (websiteData) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.post('/api/websites', websiteData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

// Get all websites belonging to the logged-in user
export const getWebsites = async () => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.get('/api/websites', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

// Get DNS verification instructions
export const getVerificationInstructions = async (websiteId) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.get(
    `/api/websites/${websiteId}/verification-instructions`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}

// Request website ownership verification
export const verifyWebsite = async (websiteId) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.post(
    `/api/websites/${websiteId}/verify`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}
