
import api from './api'

// Get the existing WebShield authentication token
const getAuthConfig = () => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Your session has expired. Please log in again.')
  }

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
}

// Create a new AI conversation
export const createConversation = async (data = {}) => {
  const response = await api.post(
    '/api/chat/conversations',
    {
      scan_id: data.scan_id ?? null,
      title: data.title || 'New conversation',
    },
    getAuthConfig()
  )

  return response.data
}

// Retrieve the user's conversation history
export const getConversations = async () => {
  const response = await api.get(
    '/api/chat/conversations',
    getAuthConfig()
  )

  return response.data
}

// Retrieve messages from a selected conversation
export const getChatMessages = async (conversationId) => {
  const response = await api.get(
    `/api/chat/conversations/${conversationId}/messages`,
    getAuthConfig()
  )

  return response.data
}

// Send a message and receive the Gemini response
export const sendChatMessage = async (
  conversationId,
  message
) => {
  const response = await api.post(
    `/api/chat/conversations/${conversationId}/messages`,
    { message },
    getAuthConfig()
  )

  return response.data
}
