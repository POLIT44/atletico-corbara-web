import { defineConfig, loadEnv } from 'vite'
import { localArchivePlugin } from './server/local.mjs'
import { testi } from './src/testi.ts'

export default defineConfig(({mode}) => ({
  server: {
    fs: { deny: ['.env', '.env.*', '.dev.vars*', '*.{crt,pem}', '**/.git/**', '**/.atc-data/**', '**/materiali/**'] },
    watch: { ignored: ['**/.atc-data/**'] },
  },
  plugins: [localArchivePlugin(loadEnv(mode, process.cwd(), ['DATABASE_URL','ATC_','RESEND_'])), {
    name: 'atc-metadati',
    transformIndexHtml() {
      return [
        { tag: 'title', children: testi.sito.nome.replaceAll('&', '&amp;').replaceAll('<', '&lt;') },
        { tag: 'meta', attrs: { name: 'description', content: testi.sito.descrizione } },
      ]
    },
  }],
}))
