// Make a copy that works when opened directly from disk, including fonts,
// audio, image sources and the optional WebGL chunk.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = file => readFileSync(file, 'utf8')
const embed = (path, mime) => 'data:' + mime + ';base64,' + readFileSync('dist/' + path).toString('base64')

const notices = ['three', '@fontsource/anton', '@fontsource/ibm-plex-mono', '@fontsource-variable/inter-tight']
  .map(name => name + '\n' + read('node_modules/' + name + '/LICENSE'))
  .join('\n\n')
writeFileSync('dist/licenses.txt', notices)

let html = read('dist/index.html').replace(/^[ \t]*<link rel="preload".*?>\r?\n/gm, '')
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)">/, (_, file) => {
  const style = read('dist/' + file).replace(/\.\/([\w.-]+\.woff2)/g, (_, name) => embed('assets/' + name, 'font/woff2'))
  return '<style>' + style + '</style>'
})
html = html.replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/, (_, file) => {
  const js = read('dist/' + file).replace(/\.\/(stage-[\w-]+\.js)/g, (_, name) => embed('assets/' + name, 'text/javascript'))
  return '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script>'
})
const formats = { mp3: 'audio/mpeg', svg: 'image/svg+xml', webp: 'image/webp' }
html = html.replace(/(href|src|srcset)="\.\/([^"]+\.(webp|svg|mp3))"/g, (_, key, path, ext) => {
  if (path === 'images/looks.webp') return 'data-gallery-image'
  return key + '="' + embed(path, formats[ext]) + '"'
})
html = html.replace('</body>', () => `<script>
  for (const img of document.querySelectorAll('[data-gallery-image]')) img.src = "${embed('images/looks.webp', formats.webp)}"
</script>
<!--\n${notices}\n-->
</body>`)
mkdirSync('release', { recursive: true })
writeFileSync('release/After Party.html', html)
