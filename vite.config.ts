import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 的项目站点地址是 /<repository-name>/。
// 本地 dev 仍从根路径提供，preview 用 `npm run preview` 里的 --base 参数对齐生产路径。
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/yuanqi/' : '/',
}))
