import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { userContext } from '../App'
import Login from '../pages/Login'
import Register from '../pages/Register'
import JoinGame from '../pages/JoinGame'
import { api } from '../api'

jest.mock('../api', () => ({
  api: {
    login: jest.fn(),
    register: jest.fn(),
    joinSession: jest.fn()
  }
}))

function renderPublicPage (component) {
  return render(
    <userContext.Provider value={[null, jest.fn()]}>
      <MemoryRouter>{component}</MemoryRouter>
    </userContext.Provider>
  )
}

describe('authentication and join forms', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  test('Login displays an API error without leaving the form', async () => {
    api.login.mockRejectedValue(new Error('Invalid username or password'))
    renderPublicPage(<Login />)

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'person@example.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'bad' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText('Invalid username or password')).toBeInTheDocument()
  })

  test('Register submits name, email, and password', async () => {
    api.register.mockResolvedValue({ token: 'token' })
    renderPublicPage(<Register />)

    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Ada' } })
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'ada@example.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: /register/i }))

    await waitFor(() => expect(api.register).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'secret'
    }))
  })

  test('JoinGame stores the returned player identity', async () => {
    api.joinSession.mockResolvedValue({ playerId: 42 })
    renderPublicPage(<JoinGame />)

    fireEvent.change(screen.getByLabelText(/session id/i), { target: { value: '123456' } })
    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'Grace' } })
    fireEvent.click(screen.getByRole('button', { name: /join session/i }))

    await waitFor(() => expect(localStorage.getItem('player_id')).toBe('42'))
    expect(api.joinSession).toHaveBeenCalledWith('123456', 'Grace')
  })
})
