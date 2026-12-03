import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { DSS_MOCK_PROXY } = loadEnv(mode, '.', 'DSS_MOCK_PROXY')
  const proxy = DSS_MOCK_PROXY ? { '/api': DSS_MOCK_PROXY } : undefined
  return { plugins: [react()], server: { proxy }, preview: { proxy } }
})
