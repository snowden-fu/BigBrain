import React, { useContext, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Container,
  Link,
  Paper,
  TextField,
  Typography
} from '@mui/material'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { userContext } from '../App'
import { api } from '../api'

export default function Login () {
  const [token, setToken] = useContext(userContext)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  if (token) return <Navigate to="/admin/dashboard" replace />

  const handleSubmit = async event => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setSubmitting(true)
    try {
      const response = await api.login(values)
      localStorage.setItem('auth_token', response.token)
      setToken(response.token)
      setSubmitting(false)
      navigate('/admin/dashboard')
    } catch (requestError) {
      setError(requestError.message)
      setSubmitting(false)
    }
  }

  return (
    <Container maxWidth="sm">
      <Paper elevation={4} sx={{ p: { xs: 3, sm: 5 }, mt: 4, borderRadius: 3 }}>
        <Typography component="h1" variant="h3" fontWeight={800}>Admin login</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>Manage quizzes and run live sessions.</Typography>
        {error && <Alert severity="error" sx={{ mt: 3 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField required fullWidth margin="normal" name="email" label="Email address" type="email" autoComplete="email" />
          <TextField required fullWidth margin="normal" name="password" label="Password" type="password" autoComplete="current-password" />
          <Button disabled={submitting} fullWidth type="submit" variant="contained" size="large" sx={{ mt: 3 }}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </Box>
        <Link component={RouterLink} to="/register" display="inline-block" sx={{ mt: 3 }}>Create an admin account</Link>
      </Paper>
    </Container>
  )
}
