import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { userContext } from '../App'
import HeaderBar from '../components/Header'
import { PaperEmpty } from '../components/Dashboard'
import { MetricBars } from '../pages/AdminResults'
import { QuestionMedia } from '../pages/PlayGame'

jest.mock('../api', () => ({
  api: { logout: jest.fn().mockResolvedValue({}) },
  ApiError: class ApiError extends Error {}
}))

describe('distinct interface components', () => {
  test('Header shows protected navigation and logs out locally', async () => {
    localStorage.setItem('auth_token', 'token')
    const setToken = jest.fn()
    render(
      <userContext.Provider value={['token', setToken]}>
        <MemoryRouter><HeaderBar /></MemoryRouter>
      </userContext.Provider>
    )

    fireEvent.click(screen.getByRole('button', { name: /logout/i }))
    await waitFor(() => expect(setToken).toHaveBeenCalledWith(null))
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  test('empty dashboard call to action is interactive', () => {
    const onCreate = jest.fn()
    render(<PaperEmpty onCreate={onCreate} />)
    fireEvent.click(screen.getByRole('button', { name: /create your first quiz/i }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })

  test('metric chart renders values with their units', () => {
    render(<MetricBars values={[{ question: 'Q1', correctPercent: 75 }]} field="correctPercent" suffix="%" />)
    expect(screen.getByText('Q1')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
  })

  test('question media renders uploaded images accessibly', () => {
    render(<QuestionMedia question={{ mediaType: 'image', image: 'data:image/png;base64,abc' }} />)
    expect(screen.getByRole('img', { name: /question media/i })).toHaveAttribute('src', 'data:image/png;base64,abc')
  })
})
