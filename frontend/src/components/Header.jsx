import React, { useContext } from 'react'
import { AppBar, Box, Button, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { userContext } from '../App'
import { api } from '../api'

export default function HeaderBar () {
  const [token, setToken] = useContext(userContext)
  const navigate = useNavigate()

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      // A stale token should still be removed locally.
    }
    localStorage.removeItem('auth_token')
    setToken(null)
    navigate('/login')
  }

  return (
    <AppBar position="sticky">
      <Toolbar>
        <Typography
          component={RouterLink}
          to={token ? '/admin/dashboard' : '/'}
          variant="h6"
          color="inherit"
          sx={{ flexGrow: 1, textDecoration: 'none', fontWeight: 800 }}
        >
          BigBrain
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {!token && <Button component={RouterLink} to="/player/join" color="inherit">Join</Button>}
          {!token && <Button component={RouterLink} to="/login" color="inherit">Admin login</Button>}
          {token && <Button component={RouterLink} to="/admin/dashboard" color="inherit">Dashboard</Button>}
          {token && <Button onClick={logout} color="inherit">Logout</Button>}
        </Box>
      </Toolbar>
    </AppBar>
  )
}
