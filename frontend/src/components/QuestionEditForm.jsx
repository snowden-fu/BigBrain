import React, { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteIcon from '@mui/icons-material/Delete'
import SaveIcon from '@mui/icons-material/Save'
import PropTypes from 'prop-types'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { normaliseQuestion } from '../quizUtils'

export default function QuestionEditForm () {
  const { gameId, questionId } = useParams()
  const index = Number(questionId)
  const [quiz, setQuiz] = useState(null)
  const [question, setQuestion] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.getQuiz(gameId)
      .then(data => {
        if (!data.questions || !data.questions[index]) throw new Error('Question not found.')
        setQuiz(data)
        setQuestion(normaliseQuestion(data.questions[index]))
      })
      .catch(requestError => setError(requestError.message))
  }, [gameId, index])

  const updateOption = (optionIndex, content) => {
    setQuestion(current => ({
      ...current,
      options: current.options.map((option, indexValue) => indexValue === optionIndex ? { ...option, content } : option)
    }))
  }

  const addOption = () => {
    setQuestion(current => ({
      ...current,
      options: [...current.options, { id: current.options.length + 1, content: '' }]
    }))
  }

  const removeOption = optionIndex => {
    setQuestion(current => {
      const options = current.options
        .filter((option, indexValue) => indexValue !== optionIndex)
        .map((option, indexValue) => ({ ...option, id: indexValue + 1 }))
      const removedId = optionIndex + 1
      let answers = current.answers
        .filter(answer => answer !== removedId)
        .map(answer => answer > removedId ? answer - 1 : answer)
      if (answers.length === 0) answers = [1]
      return { ...current, options, answers }
    })
  }

  const setAnswer = (optionId, checked) => {
    setQuestion(current => ({
      ...current,
      answers: current.type === 'single'
        ? [optionId]
        : checked
          ? [...new Set([...current.answers, optionId])]
          : current.answers.filter(answer => answer !== optionId)
    }))
  }

  const setType = type => {
    setQuestion(current => ({
      ...current,
      type,
      answers: type === 'single' ? [current.answers[0] || 1] : current.answers
    }))
  }

  const readImage = event => {
    const file = event.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('Please choose an image smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setQuestion(current => ({ ...current, image: reader.result }))
    reader.readAsDataURL(file)
  }

  const save = async () => {
    if (!question.content.trim()) return setError('Question text is required.')
    if (question.options.some(option => !option.content.trim())) return setError('Every answer needs text.')
    if (question.answers.length === 0) return setError('Choose at least one correct answer.')
    if (question.type === 'single' && question.answers.length !== 1) return setError('Single choice questions need exactly one correct answer.')

    setSaving(true)
    setError('')
    try {
      const questions = quiz.questions.map((existing, questionIndex) => questionIndex === index ? question : existing)
      await api.updateQuiz(gameId, { ...quiz, questions })
      navigate(`/admin/edit/${gameId}`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  if (!question && !error) return <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>

  return (
    <Container maxWidth="md">
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`/admin/edit/${gameId}`)}>Back to quiz</Button>
      <Typography component="h1" variant="h3" fontWeight={800} sx={{ mt: 2 }}>Edit question {index + 1}</Typography>
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mt: 2 }}>{error}</Alert>}
      {question && (
        <Paper sx={{ p: { xs: 2, sm: 4 }, mt: 3, borderRadius: 3 }}>
          <Stack gap={3}>
            <FormControl>
              <InputLabel id="question-type-label">Question type</InputLabel>
              <Select labelId="question-type-label" label="Question type" value={question.type} onChange={event => setType(event.target.value)}>
                <MenuItem value="single">Single choice</MenuItem>
                <MenuItem value="multiple">Multiple choice</MenuItem>
              </Select>
            </FormControl>
            <TextField required multiline minRows={2} label="Question" value={question.content} onChange={event => setQuestion({ ...question, content: event.target.value })} />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
              <TextField fullWidth type="number" label="Time limit (seconds)" inputProps={{ min: 1 }} value={question.time} onChange={event => setQuestion({ ...question, time: Math.max(1, Number(event.target.value)) })} />
              <TextField fullWidth type="number" label="Points" inputProps={{ min: 0 }} value={question.points} onChange={event => setQuestion({ ...question, points: Math.max(0, Number(event.target.value)) })} />
            </Stack>

            <FormControl>
              <InputLabel id="media-type-label">Media</InputLabel>
              <Select labelId="media-type-label" label="Media" value={question.mediaType} onChange={event => setQuestion({ ...question, mediaType: event.target.value })}>
                <MenuItem value="none">None</MenuItem>
                <MenuItem value="image">Image upload</MenuItem>
                <MenuItem value="video">YouTube video</MenuItem>
              </Select>
            </FormControl>
            {question.mediaType === 'image' && (
              <>
                <Button component="label" variant="outlined">
                  Choose image
                  <input hidden type="file" accept="image/*" onChange={readImage} />
                </Button>
                {question.image && <img className="media-preview" src={question.image} alt="Question media preview" />}
              </>
            )}
            {question.mediaType === 'video' && (
              <TextField label="YouTube URL or video ID" value={question.videoCode} onChange={event => setQuestion({ ...question, videoCode: event.target.value })} />
            )}

            <FormControl>
              <FormLabel>Answers ({question.options.length}/6)</FormLabel>
              {question.type === 'single'
                ? (
                  <RadioGroup value={String(question.answers[0])} onChange={event => setAnswer(Number(event.target.value), true)}>
                    {question.options.map((option, optionIndex) => (
                      <AnswerRow key={option.id} option={option} optionIndex={optionIndex} input={<Radio value={String(option.id)} />} onUpdate={updateOption} onRemove={removeOption} canRemove={question.options.length > 2} />
                    ))}
                  </RadioGroup>
                  )
                : question.options.map((option, optionIndex) => (
                  <AnswerRow
                    key={option.id}
                    option={option}
                    optionIndex={optionIndex}
                    input={<Checkbox checked={question.answers.includes(option.id)} onChange={event => setAnswer(option.id, event.target.checked)} />}
                    onUpdate={updateOption}
                    onRemove={removeOption}
                    canRemove={question.options.length > 2}
                  />
                ))}
              <Button disabled={question.options.length >= 6} startIcon={<AddIcon />} onClick={addOption} sx={{ alignSelf: 'flex-start', mt: 1 }}>Add answer</Button>
            </FormControl>

            <Button disabled={saving} startIcon={<SaveIcon />} variant="contained" size="large" onClick={save}>
              {saving ? 'Saving…' : 'Save question'}
            </Button>
          </Stack>
        </Paper>
      )}
    </Container>
  )
}

function AnswerRow ({ option, optionIndex, input, onUpdate, onRemove, canRemove }) {
  return (
    <Stack direction="row" alignItems="center" gap={1} sx={{ my: 1 }}>
      <FormControlLabel control={input} label="" sx={{ m: 0 }} />
      <TextField
        fullWidth
        label={`Answer ${optionIndex + 1}`}
        value={option.content}
        onChange={event => onUpdate(optionIndex, event.target.value)}
      />
      <IconButton disabled={!canRemove} onClick={() => onRemove(optionIndex)} aria-label={`Remove answer ${optionIndex + 1}`}>
        <DeleteIcon />
      </IconButton>
    </Stack>
  )
}

AnswerRow.propTypes = {
  option: PropTypes.shape({
    id: PropTypes.number.isRequired,
    content: PropTypes.string.isRequired
  }).isRequired,
  optionIndex: PropTypes.number.isRequired,
  input: PropTypes.node.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  canRemove: PropTypes.bool.isRequired
}
