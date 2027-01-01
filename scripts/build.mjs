import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const text = p => readFile(resolve(root, p), 'utf8')
const substitutions = ['<!-- ROOM_STYLES -->', '<!-- ROOM_SCRIPT -->']

// One self-contained document works on a GitHub Pages project subpath, from
// file://, and when a user downloads a customized copy with embedded snapshots.
export async function bundlePage({ plugins = [], minify = true } = {}) {
  const compile = async (file, options = {}) => {
    const result = await build({
      absWorkingDir: root,
      entryPoints: [file],
      bundle: true,
      loader: { '.glb': 'binary', '.webp': 'dataurl' },
      write: false,
      charset: 'utf8',
      minify,
      legalComments: 'inline',
      target: ['safari16', 'chrome105', 'firefox108'],
      ...options,
    })
    if (result.outputFiles.length !== 1) throw Error('Unexpected split bundle for ' + file)
    return result.outputFiles[0].text
  }
  const [template, styles, code, ...licenses] = await Promise.all([
    text('src/index.html'),
    compile('src/styles/index.css'),
    compile('src/main.js', { format: 'iife', plugins }),
    text('node_modules/gltfpack/LICENSE.md').then(s => 'meshoptimizer\n' + s),
    ...['three', 'lucide'].map(
      async name => name + '\n' + (await text('node_modules/' + name + '/LICENSE')),
    ),
  ])
  if (substitutions.some(key => template.split(key).length !== 2))
    throw Error('Check inline markers in src/index.html')
  const body = code.replace(/<\/script/gi, '<\\/script')
  return template
    .replace(substitutions[0], () => '<style>' + styles + '</style>')
    .replace(
      substitutions[1],
      () => '<script>/*\n' + licenses.join('\n') + '\n*/\n' + body + '</script>',
    )
}

export async function buildSite() {
  const page = await bundlePage()
  await mkdir(resolve(root, 'dist'), { recursive: true })
  await writeFile(resolve(root, 'dist/index.html'), page)
  console.log('Built dist/index.html (' + Math.round(Buffer.byteLength(page) / 1024) + ' KiB)')
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildSite()
