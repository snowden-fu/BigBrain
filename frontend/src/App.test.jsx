import {
  buildSessionAnalytics,
  normaliseQuestion,
  validateImportedQuiz
} from './quizUtils'

describe('quiz schema helpers', () => {
  test('normalises legacy question types and answer IDs', () => {
    const question = normaliseQuestion({
      type: 0,
      time: '15',
      points: '200',
      options: [{ id: 8, content: 'A' }, { id: 9, content: 'B' }],
      answers: [2]
    })

    expect(question.type).toBe('multiple')
    expect(question.time).toBe(15)
    expect(question.options.map(option => option.id)).toEqual([1, 2])
    expect(question.answers).toEqual([2])
  })

  test('rejects imported questions with blank answers', () => {
    expect(() => validateImportedQuiz({
      name: 'Broken',
      questions: [{
        content: 'Question',
        options: [{ content: 'Yes' }, { content: '' }],
        answers: [1]
      }]
    })).toThrow('Every answer')
  })

  test('calculates speed-weighted leaderboard and question analytics', () => {
    const questions = [{ time: 10, points: 100 }]
    const players = [
      {
        name: 'Fast',
        answers: [{
          correct: true,
          questionStartedAt: '2026-01-01T00:00:00.000Z',
          answeredAt: '2026-01-01T00:00:02.000Z'
        }]
      },
      {
        name: 'Wrong',
        answers: [{
          correct: false,
          questionStartedAt: '2026-01-01T00:00:00.000Z',
          answeredAt: '2026-01-01T00:00:03.000Z'
        }]
      }
    ]

    const analytics = buildSessionAnalytics(players, questions)
    expect(analytics.leaderboard[0]).toMatchObject({ name: 'Fast', score: 90 })
    expect(analytics.perQuestion[0]).toMatchObject({ correctPercent: 50, averageTime: 2.5 })
  })
})
