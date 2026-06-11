import React, { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import SaveIcon from '@mui/icons-material/Save'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { EMPTY_QUESTION, normaliseQuestion } from '../quizUtils'

export default function GameEditForm () {
  const { gameId } = useParams()
  const [quiz, setQuiz] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.getQuiz(gameId)
      .then(data => setQuiz({ ...data, questions: (data.questions || []).map(normaliseQuestion) }))
      .catch(requestError => setError(requestError.message))
  }, [gameId])

  const save = async nextQuiz => {
    setSaving(true)
    setError('')
    try {
      await api.updateQuiz(gameId, nextQuiz)
      setQuiz(nextQuiz)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const addQuestion = async () => {
    const nextQuiz = {
      ...quiz,
      questions: [...quiz.questions, { ...EMPTY_QUESTION, options: EMPTY_QUESTION.options.map(option => ({ ...option })) }]
    }
    await save(nextQuiz)
    navigate(`/admin/edit/${gameId}/question/${nextQuiz.questions.length - 1}`)
  }

  const removeQuestion = async index => {
    await save({ ...quiz, questions: quiz.questions.filter((question, questionIndex) => questionIndex !== index) })
  }

  const readThumbnail = event => {
    const file = event.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('Please choose an image smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setQuiz(current => ({ ...current, thumbnail: reader.result }))
    reader.readAsDataURL(file)
  }

  if (!quiz && !error) return <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>

  return (
    <Container maxWidth="md">
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin/dashboard')}>Dashboard</Button>
      <Typography component="h1" variant="h3" fontWeight={800} sx={{ mt: 2 }}>Edit quiz</Typography>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {quiz && (
        <>
          <Card sx={{ mt: 3, borderRadius: 3 }}>
            <CardContent>
              <Stack gap={2}>
                <TextField label="Quiz title" value={quiz.name} onChange={event => setQuiz({ ...quiz, name: event.target.value })} />
                <Button component="label" variant="outlined">
                  Upload thumbnail
                  <input hidden type="file" accept="image/*" onChange={readThumbnail} />
                </Button>
                {quiz.thumbnail && <img className="media-preview" src={quiz.thumbnail} alt="Quiz thumbnail preview" />}
              </Stack>
            </CardContent>
            <CardActions sx={{ p: 2, pt: 0 }}>
              <Button disabled={saving || !quiz.name.trim()} startIcon={<SaveIcon />} variant="contained" onClick={() => save(quiz)}>
                Save quiz details
              </Button>
            </CardActions>
          </Card>

          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 4 }}>
            <Typography component="h2" variant="h4" fontWeight={700}>Questions</Typography>
            <Button startIcon={<AddIcon />} variant="contained" onClick={addQuestion}>Add question</Button>
          </Stack>

          <Stack gap={2} sx={{ mt: 2 }}>
            {quiz.questions.map((question, index) => (
              <Card key={`${index}-${question.content}`} variant="outlined">
                <CardContent>
                  <Typography variant="overline">Question {index + 1} · {question.type} choice</Typography>
                  <Typography variant="h6">{question.content || 'Untitled question'}</Typography>
                  <Typography color="text.secondary">{question.time}s · {question.points} points · {question.options.length} answers</Typography>
                </CardContent>
                <CardActions>
                  <Button startIcon={<EditIcon />} onClick={() => navigate(`/admin/edit/${gameId}/question/${index}`)}>Edit</Button>
                  <Button color="error" startIcon={<DeleteIcon />} onClick={() => removeQuestion(index)}>Delete</Button>
                </CardActions>
              </Card>
            ))}
            {quiz.questions.length === 0 && <Alert severity="info">Add at least one question before starting this quiz.</Alert>}
          </Stack>
        </>
      )}
    </Container>
  )
}
