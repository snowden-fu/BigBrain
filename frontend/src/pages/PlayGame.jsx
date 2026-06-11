import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Container,
  FormControlLabel,
  Grid,
  LinearProgress,
  Radio,
  Stack,
  Typography
} from '@mui/material'
import { Link as RouterLink, Navigate, useParams } from 'react-router-dom'
import PropTypes from 'prop-types'
import { api } from '../api'

function youtubeId (value = '') {
  const match = value.match(/(?:youtu\.be\/|v=|embed\/)([^?&/]+)/)
  return match ? match[1] : value
}

export function QuestionMedia ({ question }) {
  if (question.mediaType === 'image' && question.image) {
    return <img className="media-preview" src={question.image} alt="Question media" />
  }
  if (question.mediaType === 'video' && question.videoCode) {
    return (
      <iframe
        className="media-preview"
        height="315"
        title="Question video"
        src={`https://www.youtube.com/embed/${youtubeId(question.videoCode)}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    )
  }
  return null
}

QuestionMedia.propTypes = {
  question: PropTypes.shape({
    mediaType: PropTypes.string,
    image: PropTypes.string,
    videoCode: PropTypes.string
  }).isRequired
}

export default function PlayGame () {
  const { sessionId } = useParams()
  const playerId = localStorage.getItem('player_id')
  const storedSession = localStorage.getItem('player_session_id')
  const [phase, setPhase] = useState('lobby')
  const [question, setQuestion] = useState(null)
  const [selected, setSelected] = useState([])
  const [correctAnswers, setCorrectAnswers] = useState([])
  const [remaining, setRemaining] = useState(0)
  const [error, setError] = useState('')
  const startedOnce = useRef(false)
  const questionStartedAt = question && question.isoTimeLastQuestionStarted

  const load = useCallback(async () => {
    try {
      const status = await api.getPlayerStatus(playerId)
      if (!status.started) {
        setPhase('lobby')
        return
      }
      startedOnce.current = true
    } catch (requestError) {
      if (startedOnce.current) setPhase('results')
      else setError(requestError.message)
      return
    }

    try {
      const response = await api.getPlayerQuestion(playerId)
      const nextQuestion = response.question
      const sameQuestion = questionStartedAt === nextQuestion.isoTimeLastQuestionStarted
      const elapsed = Math.floor((Date.now() - Date.parse(nextQuestion.isoTimeLastQuestionStarted)) / 1000)
      const nextRemaining = Math.max(0, Number(nextQuestion.time) - elapsed)
      if (!sameQuestion) {
        setQuestion(nextQuestion)
        setSelected([])
        setCorrectAnswers([])
      }
      setRemaining(nextRemaining)
      if (nextRemaining > 0) {
        setPhase('question')
      } else {
        setPhase('answer')
        try {
          const answer = await api.getPlayerAnswer(playerId)
          setCorrectAnswers(answer.answerIds)
        } catch {
          // The server timer can trail the browser countdown by a fraction of a second.
        }
      }
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [playerId, questionStartedAt])

  useEffect(() => {
    load()
    const interval = setInterval(load, 1000)
    return () => clearInterval(interval)
  }, [load])

  if (!playerId || storedSession !== sessionId) return <Navigate to={`/player/join/${sessionId}`} replace />

  const choose = async optionId => {
    let answers
    if (question.type === 'multiple' || question.type === 0) {
      answers = selected.includes(optionId)
        ? selected.filter(id => id !== optionId)
        : [...selected, optionId]
    } else {
      answers = [optionId]
    }
    setSelected(answers)
    if (answers.length > 0) {
      try {
        await api.submitPlayerAnswer(playerId, answers)
      } catch (requestError) {
        setError(requestError.message)
      }
    }
  }

  if (phase === 'results') return <PlayerResults playerId={playerId} />

  return (
    <Container maxWidth="md">
      {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
      {phase === 'lobby' && (
        <Card sx={{ mt: 6, textAlign: 'center', borderRadius: 4 }}>
          <CardContent sx={{ py: 8 }}>
            <CircularProgress />
            <Typography component="h1" variant="h3" fontWeight={800} sx={{ mt: 3 }}>You’re in the lobby</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>Session {sessionId}. The host will begin shortly.</Typography>
          </CardContent>
        </Card>
      )}

      {question && phase !== 'lobby' && (
        <Stack gap={3}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Chip label={phase === 'answer' ? 'Answer revealed' : 'Question open'} color={phase === 'answer' ? 'info' : 'success'} />
            <Typography variant="h4" fontWeight={800}>{remaining}s</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, remaining / Number(question.time) * 100))} />
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <QuestionMedia question={question} />
              <Typography component="h1" variant="h3" fontWeight={800} sx={{ mt: question.mediaType === 'none' ? 0 : 3 }}>
                {question.content}
              </Typography>
            </CardContent>
          </Card>
          <Grid container spacing={2}>
            {question.options.map(option => {
              const chosen = selected.includes(option.id)
              const correct = correctAnswers.includes(option.id)
              return (
                <Grid item xs={12} sm={6} key={option.id}>
                  <Button
                    fullWidth
                    disabled={phase === 'answer'}
                    variant={chosen || correct ? 'contained' : 'outlined'}
                    color={phase === 'answer' ? (correct ? 'success' : 'error') : 'primary'}
                    onClick={() => choose(option.id)}
                    sx={{ minHeight: 88, justifyContent: 'flex-start', textAlign: 'left', fontSize: '1rem' }}
                  >
                    <FormControlLabel
                      control={(question.type === 'multiple' || question.type === 0)
                        ? <Checkbox checked={chosen} tabIndex={-1} />
                        : <Radio checked={chosen} tabIndex={-1} />}
                      label={option.content}
                      sx={{ pointerEvents: 'none' }}
                    />
                  </Button>
                </Grid>
              )
            })}
          </Grid>
          {phase === 'answer' && (
            <Alert severity={selected.length > 0 && selected.slice().sort().join(',') === correctAnswers.slice().sort().join(',') ? 'success' : 'info'}>
              Correct answer shown. Waiting for the host to advance.
            </Alert>
          )}
        </Stack>
      )}
    </Container>
  )
}

function PlayerResults ({ playerId }) {
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getPlayerResults(playerId)
      .then(setResults)
      .catch(requestError => setError(requestError.message))
  }, [playerId])

  if (error) return <Alert severity="error">{error}</Alert>
  if (!results) return <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>

  const correct = results.filter(result => result.correct).length
  return (
    <Card sx={{ mt: 4, borderRadius: 3 }}>
      <CardContent>
        <Typography component="h1" variant="h3" fontWeight={800}>Your results</Typography>
        <Typography variant="h5" sx={{ mt: 1 }}>{correct} of {results.length} correct</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Scores reward correctness and speed: a correct answer earns between 50% and 100% of its question points.
        </Typography>
        <Stack gap={1} sx={{ mt: 3 }}>
          {results.map((result, index) => (
            <Alert key={index} severity={result.correct ? 'success' : 'error'}>
              Question {index + 1}: {result.correct ? 'Correct' : 'Incorrect'}
            </Alert>
          ))}
        </Stack>
        <Button component={RouterLink} to="/player/join" variant="contained" sx={{ mt: 3 }}>Join another game</Button>
      </CardContent>
    </Card>
  )
}

PlayerResults.propTypes = {
  playerId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired
}
