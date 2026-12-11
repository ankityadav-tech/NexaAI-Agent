
import { useEffect } from 'react'
import Home from './pages/Home.jsx'
import { useDispatch } from 'react-redux'
import { setUserdata } from './redux/userSlice.js'
import getCurrentUser from './Features/getCurrentUser.js'

function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    const getUser = async () => {
      const data = await getCurrentUser()

      // API response ke user data ko Redux mein save karo
      dispatch(setUserdata(data?.userData || data?.user || data?.data || data || null))
    }

    getUser()
  }, [dispatch])

  return <Home />
}

export default App
