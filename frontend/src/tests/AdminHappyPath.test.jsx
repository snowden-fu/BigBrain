import React from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from '../App'
import { api } from '../api'

let quiz

jest.mock('../api', () => ({
  ApiError: class ApiError extends Error {},
  api: {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    getQuizzes: jest.fn(),
    createQuiz: jest.fn(),
    getQuiz: jest.fn(),
    updateQuiz: jest.fn(),
    deleteQuiz: jest.fn(),
    startQuiz: jest.fn(),
    advanceQuiz: jest.fn(),
    endQuiz: jest.fn(),
    getSessionStatus: jest.fn(),
    getSessionResults: jest.fn()
  }
}))

describe('administrator happy path', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.pushState({}, '', '/register')
    quiz = null
    api.register.mockResolvedValue({ token: 'registered-token' })
    api.login.mockResolvedValue({ token: 'login-token' })
    api.logout.mockResolvedValue({})
    api.getQuizzes.mockImplementation(() => Promise.resolve({ quizzes: quiz ? [{ id: 7, ...quiz }] : [] }))
    api.createQuiz.mockImplementation(name => {
      quiz = { name, questions: [], thumbnail: null, active: null, oldSessions: [] }
      return Promise.resolve({ quizId: 7 })
    })
    api.getQuiz.mockImplementation(() => Promise.resolve({ ...quiz }))
    api.startQuiz.mockImplementation(() => {
      quiz.active = 654321
      return Promise.resolve({})
    })
    api.endQuiz.mockImplementation(() => {
      quiz.active = null
      quiz.oldSessions = [654321]
      return Promise.resolve({})
    })
    api.getSessionStatus.mockResolvedValue({ results: { questions: [] } })
    api.getSessionResults.mockResolvedValue({ results: [] })
  })

  test('registers, creates, starts, ends, views results, logs out, and logs in', async () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Tutor Demo' } })
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: /register/i }))
    expect(await screen.findByRole('heading', { name: /your quizzes/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /new quiz/i }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/quiz name/i), { target: { value: 'Happy Path Quiz' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /^create$/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('Happy Path Quiz')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^start$/i }))
    expect(await screen.findByText(/session id:/i)).toHaveTextContent('654321')
    fireEvent.click(screen.getByRole('button', { name: /^close$/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /^stop$/i }))
    expect(await screen.findByText(/would you like to view the results/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /yes, view results/i }))
    expect(await screen.findByRole('heading', { name: /session 654321 results/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /logout/i }))
    expect(await screen.findByRole('heading', { name: /admin login/i })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(api.login).toHaveBeenCalled())
    expect(await screen.findByRole('heading', { name: /your quizzes/i })).toBeInTheDocument()
  })
})
