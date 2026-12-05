const defaults = {
  VITE_JITSI_SERVER: 'same-origin',
  VITE_API_BASE_URL: '',
  VITE_API_PREFIX: '/mapi',
  VITE_PREJOIN_ENABLED: 'false',
  VITE_DESKTOP_PROTOCOL: 'cloudmeet',
}

export function createRuntimeConfigScript(env = process.env) {
  const values = { ...defaults, ...env }
  const config = {
    jitsiServer: String(values.VITE_JITSI_SERVER ?? ''),
    apiBaseUrl: String(values.VITE_API_BASE_URL ?? ''),
    apiPrefix: String(values.VITE_API_PREFIX ?? '/mapi'),
    prejoinEnabled: String(values.VITE_PREJOIN_ENABLED) === 'true',
    desktopProtocol: String(values.VITE_DESKTOP_PROTOCOL ?? 'cloudmeet'),
  }
  const json = JSON.stringify(config).replace(/[<>&\u2028\u2029]/g, char => ({
    '<': '\\u003c', '>': '\\u003e', '&': '\\u0026', '\u2028': '\\u2028', '\u2029': '\\u2029',
  })[char])
  return `window.__APP_CONFIG__=${json};\n`
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replaceAll('\\', '/')}`).href) {
  process.stdout.write(createRuntimeConfigScript())
}
