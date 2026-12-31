
import api from './api'

// Start a security scan for a verified website
export const createScan = async (websiteId) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.post(
    `/api/websites/${websiteId}/scans`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}

// Get the latest status and progress of a scan
export const getScanDetails = async (scanId) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.get(
    `/api/scans/${scanId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}
// Get scan history for a specific website
// Get scan history for a specific website
export const getWebsiteScanHistory = async (websiteId) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.get(
    `/api/websites/${websiteId}/scans`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  return response.data
}
// Download a PDF security report for a completed scan
export const downloadScanReport = async (scanId) => {
  const token = sessionStorage.getItem('access_token')

  const response = await api.get(
    `/api/scans/${scanId}/report`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      responseType: 'blob',
    }
  )

  return response.data
}