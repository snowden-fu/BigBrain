import React, { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PropTypes from 'prop-types'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { api } from '../api'
import { buildSessionAnalytics } from '../quizUtils'

export default function AdminResults () {
  const { sessionId } = useParams()
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getSessionStatus(sessionId), api.getSessionResults(sessionId)])
      .then(([statusResponse, resultsResponse]) => {
        setAnalytics(buildSessionAnalytics(resultsResponse.results, statusResponse.results.questions))
      })
      .catch(requestError => setError(requestError.message))
  }, [sessionId])

  return (
    <Container maxWidth="lg">
      <Button component={RouterLink} to="/admin/dashboard" startIcon={<ArrowBackIcon />}>Dashboard</Button>
      <Typography component="h1" variant="h3" fontWeight={800} sx={{ mt: 2 }}>Session {sessionId} results</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        A correct answer earns 50% of its points, plus up to another 50% based on response speed.
      </Typography>
      {error && <Alert severity="error" sx={{ mt: 3 }}>{error}</Alert>}
      {!analytics && !error && <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>}
      {analytics && (
        <Stack gap={3} sx={{ mt: 3 }}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography component="h2" variant="h5" fontWeight={700}>Top players</Typography>
              {analytics.leaderboard.length === 0
                ? <Alert severity="info" sx={{ mt: 2 }}>No players joined this session.</Alert>
                : (
                  <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
                    <Table>
                      <TableHead>
                        <TableRow><TableCell>Rank</TableCell><TableCell>Name</TableCell><TableCell align="right">Correct</TableCell><TableCell align="right">Score</TableCell></TableRow>
                      </TableHead>
                      <TableBody>
                        {analytics.leaderboard.slice(0, 5).map((player, index) => (
                          <TableRow key={`${player.name}-${index}`}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>{player.name}</TableCell>
                            <TableCell align="right">{player.correct}</TableCell>
                            <TableCell align="right">{player.score}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  )}
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography component="h2" variant="h5" fontWeight={700}>Correct answers by question</Typography>
              <MetricBars values={analytics.perQuestion} field="correctPercent" suffix="%" />
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography component="h2" variant="h5" fontWeight={700}>Average response time</Typography>
              <MetricBars values={analytics.perQuestion} field="averageTime" suffix="s" />
            </CardContent>
          </Card>
        </Stack>
      )}
    </Container>
  )
}

export function MetricBars ({ values, field, suffix }) {
  const maximum = Math.max(...values.map(value => value[field]), 1)
  return (
    <Stack gap={2} sx={{ mt: 2 }}>
      {values.map(value => (
        <Box key={value.question}>
          <Stack direction="row" justifyContent="space-between">
            <Typography>{value.question}</Typography>
            <Typography fontWeight={700}>{value[field]}{suffix}</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={value[field] / maximum * 100} sx={{ height: 12, borderRadius: 6, mt: 0.5 }} />
        </Box>
      ))}
      {values.length === 0 && <Alert severity="info">This session had no questions.</Alert>}
    </Stack>
  )
}

MetricBars.propTypes = {
  values: PropTypes.arrayOf(PropTypes.object).isRequired,
  field: PropTypes.string.isRequired,
  suffix: PropTypes.string.isRequired
}
