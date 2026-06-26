import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const ingestTicker = (ticker: string, company_name: string, limit: number = 2) =>
  api.post('/ingest', { ticker, company_name, limit })

export const analyzeTicker = (ticker: string) =>
  api.post('/analyze', { ticker })

export const evaluateTicker = (ticker: string) =>
  api.get(`/evaluate/${ticker}`)