import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import FileUploadIcon from '@mui/icons-material/FileUpload'
import HistoryIcon from '@mui/icons-material/History'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import StopIcon from '@mui/icons-material/Stop'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api'
import { questionDurationTotal, validateImportedQuiz } from '../quizUtils'

function QuizCard ({ quiz, onRefresh, onError }) {
  const [busy, setBusy] = useState(false)
  const [sessionId, setSessionId] = useState(quiz.active)
  const [resultsSessionId, setResultsSessionId] = useState(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [stopOpen, setStopOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const navigate = useNavigate()
  const questions = quiz.questions || []

  const runAction = async action => {
    setBusy(true)
    onError('')
    try {
      await action()
    } catch (error) {
      onError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const start = () => runAction(async () => {
    await api.startQuiz(quiz.id)
    const updated = await api.getQuiz(quiz.id)
    setSessionId(updated.active)
    setShareOpen(true)
    onRefresh()
  })

  const stop = () => runAction(async () => {
    setResultsSessionId(sessionId)
    await api.endQuiz(quiz.id)
    setSessionId(null)
    setStopOpen(true)
    onRefresh()
  })

  const advance = () => runAction(async () => {
    await api.advanceQuiz(quiz.id)
    const updated = await api.getQuiz(quiz.id)
    if (!updated.active) {
      setSessionId(null)
      onRefresh()
      navigate(`/admin/results/${sessionId}`)
    }
  })

  const copyLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/player/join/${sessionId}`)
    setShareOpen(false)
  }

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3 }}>
      {quiz.thumbnail
        ? <CardMedia component="img" height="160" image={quiz.thumbnail} alt={`${quiz.name} thumbnail`} />
        : (
          <Box sx={{ height: 160, display: 'grid', placeItems: 'center', bgcolor: 'primary.light', color: 'primary.contrastText' }}>
            <Typography variant="h2" aria-hidden="true">?</Typography>
          </Box>
          )}
      <CardContent sx={{ flexGrow: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
          <Typography variant="h5" fontWeight={800}>{quiz.name}</Typography>
          <Chip label={sessionId ? 'Live' : 'Stopped'} color={sessionId ? 'success' : 'default'} size="small" />
        </Stack>
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          {questions.length} question{questions.length === 1 ? '' : 's'} · {questionDurationTotal(questions)} seconds
        </Typography>
        {quiz.oldSessions && quiz.oldSessions.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2">Past sessions</Typography>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
              {quiz.oldSessions.map(oldSession => (
                <Chip
                  key={oldSession}
                  icon={<HistoryIcon />}
                  label={oldSession}
                  onClick={() => navigate(`/admin/results/${oldSession}`)}
                />
              ))}
            </Stack>
          </Box>
        )}
      </CardContent>
      <CardActions sx={{ flexWrap: 'wrap', p: 2, pt: 0 }}>
        <Button startIcon={<EditIcon />} onClick={() => navigate(`/admin/edit/${quiz.id}`)}>Edit</Button>
        {!sessionId && <Button disabled={busy} startIcon={<PlayArrowIcon />} onClick={start}>Start</Button>}
        {sessionId && <Button disabled={busy} startIcon={<SkipNextIcon />} onClick={advance}>Next</Button>}
        {sessionId && <Button disabled={busy} color="warning" startIcon={<StopIcon />} onClick={stop}>Stop</Button>}
        <Tooltip title="Delete quiz">
          <span>
            <IconButton disabled={busy || Boolean(sessionId)} color="error" onClick={() => setDeleteOpen(true)} aria-label={`Delete ${quiz.name}`}>
              <DeleteIcon />
            </IconButton>
          </span>
        </Tooltip>
      </CardActions>

      <Dialog open={shareOpen} onClose={() => setShareOpen(false)}>
        <DialogTitle>Session started</DialogTitle>
        <DialogContent>
          <Typography>Session ID: <strong>{sessionId}</strong></Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>Players can join while you wait in the lobby.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShareOpen(false)}>Close</Button>
          <Button variant="contained" onClick={copyLink}>Copy link</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={stopOpen} onClose={() => setStopOpen(false)}>
        <DialogTitle>Session stopped</DialogTitle>
        <DialogContent>Would you like to view the results?</DialogContent>
        <DialogActions>
          <Button onClick={() => setStopOpen(false)}>No</Button>
          <Button variant="contained" onClick={() => navigate(`/admin/results/${resultsSessionId}`)}>Yes, view results</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Delete “{quiz.name}”?</DialogTitle>
        <DialogContent>This cannot be undone.</DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={() => runAction(async () => {
            await api.deleteQuiz(quiz.id)
            setDeleteOpen(false)
            onRefresh()
          })}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

QuizCard.propTypes = {
  quiz: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string.isRequired,
    thumbnail: PropTypes.string,
    active: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    questions: PropTypes.arrayOf(PropTypes.object),
    oldSessions: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number]))
  }).isRequired,
  onRefresh: PropTypes.func.isRequired,
  onError: PropTypes.func.isRequired
}

export default function Dashboard () {
  const [quizzes, setQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const fileInput = useRef(null)
  const navigate = useNavigate()

  const loadQuizzes = useCallback(async () => {
    try {
      const list = await api.getQuizzes()
      const detailed = await Promise.all(list.quizzes.map(async quiz => ({
        ...quiz,
        ...await api.getQuiz(quiz.id)
      })))
      setQuizzes(detailed)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 403) navigate('/login')
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    loadQuizzes()
  }, [loadQuizzes])

  const createQuiz = async () => {
    if (!name.trim()) return
    try {
      await api.createQuiz(name.trim())
      setName('')
      setCreateOpen(false)
      await loadQuizzes()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const importQuiz = async event => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      const imported = validateImportedQuiz(JSON.parse(await file.text()))
      const created = await api.createQuiz(imported.name)
      await api.updateQuiz(created.quizId, imported)
      await loadQuizzes()
    } catch (importError) {
      setError(importError.message)
    }
  }

  return (
    <Container maxWidth="xl">
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2}>
        <Box>
          <Typography component="h1" variant="h3" fontWeight={800}>Your quizzes</Typography>
          <Typography color="text.secondary">Create, host, and review every BigBrain session.</Typography>
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
          <input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={importQuiz} />
          <Button variant="outlined" startIcon={<FileUploadIcon />} onClick={() => fileInput.current.click()}>Import JSON</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>New quiz</Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mt: 3 }}>{error}</Alert>}
      {loading
        ? <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>
        : (
          <Grid container spacing={3} sx={{ mt: 1 }}>
            {quizzes.map(quiz => (
              <Grid item xs={12} sm={6} lg={4} key={quiz.id}>
                <QuizCard quiz={quiz} onRefresh={loadQuizzes} onError={setError} />
              </Grid>
            ))}
            {quizzes.length === 0 && (
              <Grid item xs={12}>
                <PaperEmpty onCreate={() => setCreateOpen(true)} />
              </Grid>
            )}
          </Grid>
          )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create a quiz</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth label="Quiz name" value={name} onChange={event => setName(event.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!name.trim()} onClick={createQuiz}>Create</Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export function PaperEmpty ({ onCreate }) {
  return (
    <Box sx={{ textAlign: 'center', py: 10, bgcolor: 'background.paper', borderRadius: 3 }}>
      <Typography variant="h5">No quizzes yet</Typography>
      <Button onClick={onCreate} sx={{ mt: 2 }}>Create your first quiz</Button>
    </Box>
  )
}

PaperEmpty.propTypes = {
  onCreate: PropTypes.func.isRequired
}
