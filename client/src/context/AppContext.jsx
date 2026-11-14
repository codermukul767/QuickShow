
import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth, useUser } from '@clerk/clerk-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { AppContext } from './appContext'

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL

export const AppProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false)
  const [isAdminChecked, setIsAdminChecked] = useState(false)
  const [adminCheckError, setAdminCheckError] = useState('')
  const [shows, setShows] = useState([])
  const [favoriteMovies, setFavoriteMovies] = useState([])

  const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL

  const { user } = useUser()
  const { getToken, isLoaded: authLoaded, isSignedIn, sessionId } = useAuth()
  const navigate = useNavigate()

  const fetchIsAdmin = useCallback(async () => {
    setIsAdminChecked(false)
    setAdminCheckError('')
    try {
      if (!sessionId) {
        throw new Error('No active Clerk session was found. Sign out and sign back in, then try again.')
      }

      const token = await getToken()
      if (!token) {
        throw new Error('Clerk did not provide a session token. Sign out and sign back in, then try again.')
      }

      const { data } = await axios.get('/api/admin/is-admin', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!data.success || typeof data.isAdmin !== 'boolean') {
        throw new Error(data.message || 'Could not verify admin access.')
      }
      setIsAdmin(data.isAdmin)
      return data.isAdmin
    } catch (error) {
      console.error(error.message)
      setIsAdmin(false)
      setAdminCheckError(error.response?.data?.message || error.message || 'Could not verify admin access.')
      return false
    } finally {
      setIsAdminChecked(true)
    }
  }, [getToken, sessionId])

  const fetchShows = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/show/all')
      if (data.success) {
        setShows(data.shows)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.error(error)
    }
  }, [])

  const fetchFavoriteMovies = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/user/favorites', {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })

      if (data.success) {
        setFavoriteMovies(data.movies)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.error(error)
    }
  }, [getToken])

  useEffect(() => {
    fetchShows()
  }, [fetchShows])

  useEffect(() => {
    if (!authLoaded) return

    if (isSignedIn && user) {
      fetchIsAdmin()
      fetchFavoriteMovies()
    } else {
      setIsAdmin(false)
      setIsAdminChecked(true)
      setAdminCheckError('')
      setFavoriteMovies([])
    }
  }, [authLoaded, fetchFavoriteMovies, fetchIsAdmin, isSignedIn, user])

  const value = {
    axios,
    fetchIsAdmin,
    user,
    getToken,
    navigate,
    isAdmin,
    isAdminChecked,
    adminCheckError,
    shows,
    favoriteMovies,
    fetchFavoriteMovies,
    image_base_url,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppProvider
