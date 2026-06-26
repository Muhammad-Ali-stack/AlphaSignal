import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const ingestTicker = (ticker, company_name, limit = 2) =>
  api.post('/ingest', { ticker, company_name, limit })

export const analyzeTicker = (ticker) =>
  api.post('/analyze', { ticker })

export const evaluateTicker = (ticker) =>
  api.get(`/evaluate/${ticker}`)