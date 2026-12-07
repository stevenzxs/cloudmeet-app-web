import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import vm from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const source = readFileSync(new URL('./src/config/appConfig.ts', import.meta.url), 'utf8')
const runtimeConfigModule = await import('./scripts/runtime-config.mjs').catch(() => null)

test('runtime config generator emits browser-safe config with defaults', async () => {
  const { createRuntimeConfigScript } = runtimeConfigModule ?? {}
  const script = createRuntimeConfigScript({})
  const context = { window: {} }
  vm.runInNewContext(script, context)
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.__APP_CONFIG__)), {
    jitsiServer: 'same-origin', apiBaseUrl: '', apiPrefix: '/mapi', prejoinEnabled: false, desktopProtocol: 'cloudmeet',
  })
})

test('runtime config entrypoint uses envsubst and does not require Node at runtime', () => {
  const entrypoint = readFileSync(new URL('./docker-entrypoint.sh', import.meta.url), 'utf8')
  const dockerfile = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8')
  assert.match(entrypoint, /envsubst/)
  assert.doesNotMatch(entrypoint, /\bnode\b/)
  assert.match(dockerfile, /gettext-envsubst/)
  assert.doesNotMatch(dockerfile, /COPY scripts\/runtime-config\.mjs \/usr\/local\/bin\/runtime-config\.mjs/)
})

test('Docker image keeps Nginx running in the foreground by default', () => {
  const dockerfile = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8')
  assert.match(dockerfile, /CMD\s+\["nginx",\s*"-g",\s*"daemon off;"\]/)
})

test('runtime config template has defaults matching the browser config contract', () => {
  const template = readFileSync(new URL('./runtime-config.template.js', import.meta.url), 'utf8')
  const values = {
    VITE_JITSI_SERVER: 'same-origin', VITE_API_BASE_URL: '', VITE_API_PREFIX: '/mapi',
    VITE_PREJOIN_ENABLED: 'false', VITE_DESKTOP_PROTOCOL: 'cloudmeet',
  }
  const script = template.replace(/\$\{(VITE_[A-Z_]+)\}/g, (_, key) => values[key])
  const context = { window: {} }
  vm.runInNewContext(script, context)
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.__APP_CONFIG__)), {
    jitsiServer: 'same-origin', apiBaseUrl: '', apiPrefix: '/mapi', prejoinEnabled: false, desktopProtocol: 'cloudmeet',
  })
})

test('built HTML references the stable runtime config before the application entrypoint', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
  const runtimeConfigPosition = html.indexOf('/cm/runtime-config.js')
  const appPosition = html.indexOf('/src/main.ts')
  assert.ok(runtimeConfigPosition >= 0)
  assert.ok(runtimeConfigPosition < appPosition)
  assert.match(html, /<script type="module" src="\/cm\/runtime-config\.js"(?:\s+vite-ignore)?><\/script>/)
})

test('static runtime config placeholder is emitted at the deploy base URL', () => {
  const staticConfig = new URL('./dist/runtime-config.js', import.meta.url)
  assert.match(readFileSync(staticConfig, 'utf8'), /window\.__APP_CONFIG__/)
})

test('runtime config generator preserves custom values and parses boolean explicitly', async () => {
  const { createRuntimeConfigScript } = runtimeConfigModule ?? {}
  const script = createRuntimeConfigScript({
    VITE_JITSI_SERVER: 'https://meet.example', VITE_API_BASE_URL: 'https://api.example',
    VITE_API_PREFIX: '/v2', VITE_PREJOIN_ENABLED: 'true', VITE_DESKTOP_PROTOCOL: 'custom',
  })
  const context = { window: {} }
  vm.runInNewContext(script, context)
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.__APP_CONFIG__)), {
    jitsiServer: 'https://meet.example', apiBaseUrl: 'https://api.example', apiPrefix: '/v2',
    prejoinEnabled: true, desktopProtocol: 'custom',
  })
  const falseScript = createRuntimeConfigScript({ VITE_PREJOIN_ENABLED: 'TRUE' })
  const falseContext = { window: {} }
  vm.runInNewContext(falseScript, falseContext)
  assert.equal(falseContext.window.__APP_CONFIG__.prejoinEnabled, false)
})

test('runtime config serialization escapes script-breaking strings', async () => {
  const { createRuntimeConfigScript } = runtimeConfigModule ?? {}
  const hostile = '</script><script>alert("x")</script>\u2028\u2029'
  const script = createRuntimeConfigScript({ VITE_JITSI_SERVER: hostile })
  assert.doesNotMatch(script, /<\/script/i)
  const context = { window: {} }
  vm.runInNewContext(script, context)
  assert.equal(context.window.__APP_CONFIG__.jitsiServer, hostile)
})

test('typed app config consumes runtime overrides and retains local defaults', () => {
  const transformed = source.replaceAll('import.meta.env', 'runtimeEnv')
  const ast = ts.createSourceFile('appConfig.ts', transformed, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const code = ts.transpileModule(transformed, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  const context = { exports: {}, runtimeEnv: { VITE_JITSI_SERVER: 'https://local.example', VITE_API_BASE_URL: '', VITE_API_PREFIX: '/mapi', VITE_PREJOIN_ENABLED: 'false', VITE_DESKTOP_PROTOCOL: 'cloudmeet', BASE_URL: '/' }, window: { location: { origin: 'https://app.example' }, __APP_CONFIG__: {
    jitsiServer: 'https://runtime.example', apiBaseUrl: 'https://api.example', apiPrefix: '/runtime',
    prejoinEnabled: true, desktopProtocol: 'runtime',
  } } }
  vm.runInNewContext(code, context)
  assert.equal(ast.parseDiagnostics.length, 0)
  assert.deepEqual(JSON.parse(JSON.stringify(context.exports.appConfig)), {
    apiBaseUrl: 'https://api.example', apiPrefix: '/runtime', desktopProtocol: 'runtime',
    jitsiServerUrl: 'https://runtime.example', prejoinEnabled: true,
  })
})

test('typed app config falls back to Vite defaults when runtime config is absent', () => {
  const transformed = source.replaceAll('import.meta.env', 'runtimeEnv')
  const code = ts.transpileModule(transformed, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  const context = { exports: {}, runtimeEnv: { VITE_JITSI_SERVER: 'https://local.example', VITE_API_BASE_URL: '', VITE_API_PREFIX: '/mapi', VITE_PREJOIN_ENABLED: 'false', VITE_DESKTOP_PROTOCOL: 'cloudmeet', BASE_URL: '/' }, window: { location: { origin: 'https://app.example' } } }
  vm.runInNewContext(code, context)
  assert.equal(context.exports.appConfig.jitsiServerUrl, 'https://local.example')
  assert.equal(context.exports.appConfig.apiPrefix, '/mapi')
  assert.equal(context.exports.appConfig.prejoinEnabled, false)
})
