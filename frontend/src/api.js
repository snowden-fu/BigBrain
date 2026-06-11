import { AUTH, PLAYER, QUIZ, SESSION } from './config'

export class ApiError extends Error {
  constructor (message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request (url, options = {}, authenticated = false) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  }

  if (authenticated) {
    const token = localStorage.getItem('auth_token')
    if (token) headers.Authorization = token
  }

  const response = await fetch(url, { ...options, headers })
  const text = await response.text()
  const data = text ? JSON.parse(text) : {}

  if (!response.ok) {
    throw new ApiError(data.error || `${response.status} ${response.statusText}`, response.status)
  }

  return data
}

export const api = {
  login: credentials => request(AUTH.LOGIN_URL, {
    method: 'POST',
    body: JSON.stringify(credentials)
  }),
  register: details => request(AUTH.REGISTER_URL, {
    method: 'POST',
    body: JSON.stringify(details)
  }),
  logout: () => request(AUTH.LOGOUT_URL, { method: 'POST' }, true),
  getQuizzes: () => request(QUIZ.GET_LIST_URL, {}, true),
  createQuiz: name => request(QUIZ.ADD_URL, {
    method: 'POST',
    body: JSON.stringify({ name })
  }, true),
  getQuiz: quizId => request(QUIZ.GET_SINGLE_URL(quizId), {}, true),
  updateQuiz: (quizId, quiz) => request(QUIZ.UPDATE_URL(quizId), {
    method: 'PUT',
    body: JSON.stringify(quiz)
  }, true),
  deleteQuiz: quizId => request(QUIZ.DELETE_URL(quizId), { method: 'DELETE' }, true),
  startQuiz: quizId => request(QUIZ.START_URL(quizId), { method: 'POST' }, true),
  advanceQuiz: quizId => request(QUIZ.ADVANCE_URL(quizId), { method: 'POST' }, true),
  endQuiz: quizId => request(QUIZ.END_URL(quizId), { method: 'POST' }, true),
  getSessionStatus: sessionId => request(SESSION.STATUS_URL(sessionId), {}, true),
  getSessionResults: sessionId => request(SESSION.RESULTS_URL(sessionId), {}, true),
  joinSession: (sessionId, name) => request(PLAYER.JOIN_URL(sessionId), {
    method: 'POST',
    body: JSON.stringify({ name })
  }),
  getPlayerStatus: playerId => request(PLAYER.STATUS_URL(playerId)),
  getPlayerQuestion: playerId => request(PLAYER.QUESTION_URL(playerId)),
  submitPlayerAnswer: (playerId, answerIds) => request(PLAYER.ANSWER_URL(playerId), {
    method: 'PUT',
    body: JSON.stringify({ answerIds })
  }),
  getPlayerAnswer: playerId => request(PLAYER.ANSWER_URL(playerId)),
  getPlayerResults: playerId => request(PLAYER.RESULTS_URL(playerId))
}
