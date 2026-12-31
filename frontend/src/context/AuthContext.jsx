
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import {
  loginUser,
  registerUser,
  getCurrentUser,
  updateMyProfile,
  changeMyPassword,
} from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore an existing login session
  useEffect(() => {
    const restoreSession = async () => {
      const token = sessionStorage.getItem('access_token')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser(token)
        setUser(currentUser)
      } catch (error) {
        sessionStorage.removeItem('access_token')
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  // Register a new user
  const register = async (userData) => {
    return await registerUser(userData)
  }

  // Log in an existing user
  const login = async (credentials) => {
    const tokenResponse = await loginUser(credentials)

    sessionStorage.setItem(
      'access_token',
      tokenResponse.access_token
    )

    try {
      const currentUser = await getCurrentUser(
        tokenResponse.access_token
      )

      setUser(currentUser)
      return currentUser
    } catch (error) {
      sessionStorage.removeItem('access_token')
      setUser(null)
      throw error
    }
  }

  // Update the logged-in user's profile
  const updateProfile = async (profileData) => {
    const updatedUser = await updateMyProfile(profileData)
    setUser(updatedUser)
    return updatedUser
  }

  // Change the logged-in user's password
  const changePassword = async (passwordData) => {
    return await changeMyPassword(passwordData)
  }

  // Log out the current user
  const logout = () => {
    sessionStorage.removeItem('access_token')
    setUser(null)
  }

  const value = {
    user,
    loading,
    register,
    login,
    logout,
    updateProfile,
    changePassword,
    isAuthenticated: Boolean(user),
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Access authentication state from any component
export function useAuth() {
  return useContext(AuthContext)
}
