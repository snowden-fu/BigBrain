import React, { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography
} from '@mui/material'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'

export default function JoinGame () {
  const { sessionId = '' } = useParams()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async event => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setSubmitting(true)
    try {
      const response = await api.joinSession(values.sessionId.trim(), values.name.trim())
      localStorage.setItem('player_id', response.playerId)
      localStorage.setItem('player_session_id', values.sessionId.trim())
      setSubmitting(false)
      navigate(`/player/play/${values.sessionId.trim()}`)
    } catch (requestError) {
      setError(requestError.message)
      setSubmitting(false)
    }
  }

  return (
    <Container maxWidth="sm">
      <Paper elevation={4} sx={{ p: { xs: 3, sm: 5 }, mt: 4, borderRadius: 3, textAlign: 'center' }}>
        <Typography component="h1" variant="h3" fontWeight={800}>Join a game</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>Enter the session code shared by your quiz host.</Typography>
        {error && <Alert severity="error" sx={{ mt: 3 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField
            required
            fullWidth
            margin="normal"
            name="sessionId"
            label="Session ID"
            defaultValue={sessionId}
            inputProps={{ inputMode: 'numeric' }}
          />
          <TextField required fullWidth margin="normal" name="name" label="Your name" autoComplete="name" />
          <Button disabled={submitting} fullWidth type="submit" variant="contained" size="large" sx={{ mt: 3 }}>
            {submitting ? 'Joining…' : 'Join session'}
          </Button>
        </Box>
      </Paper>
    </Container>
  )
}
