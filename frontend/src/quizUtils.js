export const EMPTY_QUESTION = {
  content: '',
  type: 'single',
  time: 30,
  points: 100,
  mediaType: 'none',
  image: '',
  videoCode: '',
  options: [
    { id: 1, content: '' },
    { id: 2, content: '' }
  ],
  answers: [1]
}

export function normaliseQuestion (question = {}) {
  const options = Array.isArray(question.options) && question.options.length >= 2
    ? question.options.slice(0, 6).map((option, index) => ({
      id: index + 1,
      content: option.content || ''
    }))
    : EMPTY_QUESTION.options

  const rawType = question.type
  const type = rawType === 0 || rawType === 'multiple' || rawType === 'multi'
    ? 'multiple'
    : 'single'
  const validIds = options.map(option => option.id)
  let answers = Array.isArray(question.answers)
    ? question.answers.map(Number).filter(id => validIds.includes(id))
    : []

  if (type === 'single') answers = answers.slice(0, 1)
  if (answers.length === 0) answers = [1]

  return {
    ...EMPTY_QUESTION,
    ...question,
    type,
    time: Math.max(1, Number(question.time) || EMPTY_QUESTION.time),
    points: Math.max(0, Number(question.points) || EMPTY_QUESTION.points),
    mediaType: ['image', 'video'].includes(question.mediaType) ? question.mediaType : 'none',
    options,
    answers
  }
}

export function validateImportedQuiz (value) {
  if (!value || typeof value !== 'object') throw new Error('The file must contain a JSON object.')
  if (typeof value.name !== 'string' || !value.name.trim()) throw new Error('The quiz needs a name.')
  if (!Array.isArray(value.questions)) throw new Error('The quiz needs a questions array.')

  const questions = value.questions.map((rawQuestion, index) => {
    const question = normaliseQuestion(rawQuestion)
    if (!question.content.trim()) throw new Error(`Question ${index + 1} needs text.`)
    if (question.options.some(option => !option.content.trim())) {
      throw new Error(`Every answer in question ${index + 1} needs text.`)
    }
    if (question.type === 'single' && question.answers.length !== 1) {
      throw new Error(`Question ${index + 1} must have exactly one correct answer.`)
    }
    return question
  })

  return {
    name: value.name.trim(),
    thumbnail: typeof value.thumbnail === 'string' ? value.thumbnail : null,
    questions
  }
}

export function questionDurationTotal (questions = []) {
  return questions.reduce((total, question) => total + (Number(question.time) || 0), 0)
}

export function responseTime (answer) {
  if (!answer || !answer.answeredAt || !answer.questionStartedAt) return null
  return Math.max(0, (Date.parse(answer.answeredAt) - Date.parse(answer.questionStartedAt)) / 1000)
}

export function scoreAnswer (answer, question) {
  if (!answer || !answer.correct) return 0
  const duration = Math.max(1, Number(question.time) || 1)
  const elapsed = Math.min(duration, responseTime(answer) || duration)
  const speedMultiplier = 0.5 + (duration - elapsed) / duration * 0.5
  return Math.round((Number(question.points) || 0) * speedMultiplier)
}

export function buildSessionAnalytics (players = [], questions = []) {
  const leaderboard = players.map(player => ({
    name: player.name,
    score: questions.reduce((total, question, index) => (
      total + scoreAnswer(player.answers[index], question)
    ), 0),
    correct: player.answers.filter(answer => answer && answer.correct).length
  })).sort((a, b) => b.score - a.score)

  const perQuestion = questions.map((question, index) => {
    const answers = players.map(player => player.answers[index]).filter(Boolean)
    const correctCount = answers.filter(answer => answer.correct).length
    const times = answers.map(responseTime).filter(time => time !== null)
    return {
      question: `Q${index + 1}`,
      correctPercent: players.length ? Math.round(correctCount / players.length * 100) : 0,
      averageTime: times.length
        ? Number((times.reduce((sum, time) => sum + time, 0) / times.length).toFixed(1))
        : 0
    }
  })

  return { leaderboard, perQuestion }
}
