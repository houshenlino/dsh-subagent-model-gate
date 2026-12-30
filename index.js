/**
 * dsh-subagent-model-gate — a tiny per-model gate for subagent delegation.
 *
 * It watches `tools/pre-execute` for `subagent` calls, reads the provider/model
 * the model asked for, and returns allow / ask / deny from a JSON policy file.
 * The Plugins page editor talks to the two loopback routes below.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'subagent-model-gate'
export const inject = ['tools', 'llm', 'webServer']

const ROUTE_PREFIX = '/subagent-model-gate'
const POLICIES = new Set(['allow', 'ask', 'deny'])

function dshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

function configPath() {
  return path.join(dshHome(), 'subagent-model-gate.json')
}

function normalizePolicy(value, fallback = 'allow') {
  return POLICIES.has(value) ? value : fallback
}

function normalizeRules(value) {
  const out = {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out
  for (const [key, policy] of Object.entries(value)) {
    if (typeof key !== 'string' || key.length === 0) continue
    if (!key.includes('/')) continue
    if (!POLICIES.has(policy)) continue
    out[key] = policy
  }
  return out
}

function normalizeConfig(value) {
  const source = value && typeof value === 'object' ? value : {}
  return {
    defaultPolicy: normalizePolicy(source.defaultPolicy, 'allow'),
    rules: normalizeRules(source.rules),
  }
}

function loadConfig() {
  try {
    return normalizeConfig(JSON.parse(fs.readFileSync(configPath(), 'utf8')))
  } catch {
    return normalizeConfig(undefined)
  }
}

function saveConfig(config) {
  const next = normalizeConfig(config)
  const file = configPath()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  fs.renameSync(temp, file)
  return next
}

function routeOf(exec) {
  const args = exec.arguments
  if (!args || typeof args !== 'object' || Array.isArray(args)) return undefined
  const provider =
    typeof args.provider === 'string' && args.provider.length > 0
      ? args.provider
      : args.agentOptions && typeof args.agentOptions.provider === 'string'
        ? args.agentOptions.provider
        : undefined
  const model =
    typeof args.model === 'string' && args.model.length > 0
      ? args.model
      : args.agentOptions && typeof args.agentOptions.model === 'string'
        ? args.agentOptions.model
        : undefined
  return provider && model ? { provider, model, key: `${provider}/${model}` } : undefined
}

function isLoopbackAddress(address) {
  if (typeof address !== 'string' || address.length === 0) return false
  return (
    address === '127.0.0.1' ||
    address === '::1' ||
    address === '::ffff:127.0.0.1' ||
    address.startsWith('127.')
  )
}

function isLocalHostHeader(host) {
  if (typeof host !== 'string' || host.length === 0) return false
  const name = host.split(':')[0].replace(/^\[|\]$/g, '').toLowerCase()
  return name === 'localhost' || name === '127.0.0.1' || name === '::1'
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
  })
  res.end(payload)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > 1_000_000) req.destroy()
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
    req.on('aborted', () => reject(new Error('aborted')))
  })
}

function guard(req, res) {
  if (!isLoopbackAddress(req.socket && req.socket.remoteAddress)) {
    sendJson(res, 403, { ok: false, error: 'loopback only' })
    return false
  }
  const host = req.headers.host
  if (!isLocalHostHeader(host)) {
    sendJson(res, 403, { ok: false, error: 'unexpected host' })
    return false
  }
  const origin = req.headers.origin
  if (typeof origin === 'string' && origin.length > 0) {
    let originHost
    try {
      originHost = new URL(origin).host
    } catch {
      originHost = undefined
    }
    if (originHost !== host) {
      sendJson(res, 403, { ok: false, error: 'cross-origin request' })
      return false
    }
  }
  return true
}

async function catalog(ctx) {
  const providers = ctx.llm.listProviders()
  const models = []
  for (const provider of providers) {
    try {
      const list = await ctx.llm.listModels(provider.id)
      for (const model of list) {
        models.push({
          provider: provider.id,
          providerName: provider.name,
          model: model.id,
          name: model.name,
          description: model.description,
        })
      }
    } catch {
      // A provider without a usable catalog is skipped; other routes still load.
    }
  }
  models.sort(
    (a, b) =>
      a.providerName.localeCompare(b.providerName) ||
      a.name.localeCompare(b.name) ||
      a.model.localeCompare(b.model),
  )
  return models
}

function findLlmEntry(editor) {
  return editor
    .entries()
    .find(
      (entry) =>
        entry.options?.id === 'llm-pi-ai' ||
        entry.options?.name === '@deepseek-ai/dsh-llm-pi-ai',
    )
}

function apiKeyRef(providerConfig) {
  return typeof providerConfig?.apiKeyEnv === 'string' && providerConfig.apiKeyEnv.length > 0
    ? providerConfig.apiKeyEnv
    : undefined
}

async function scanProviders(ctx) {
  const editor = ctx.get('configEditor')
  const credentials = ctx.get('credentials')
  if (editor === undefined) throw new Error('configEditor service is unavailable')
  if (credentials === undefined) throw new Error('credentials service is unavailable')
  const entry = findLlmEntry(editor)
  if (entry === undefined) throw new Error('llm-pi-ai entry was not found')
  const providers = entry.options?.config?.providers || {}
  const configurable = new Map(
    (ctx.llm.listConfigurableProviders?.() || []).map((item) => [item.provider, item]),
  )
  const results = []

  for (const [provider, providerConfig] of Object.entries(providers)) {
    if (provider === 'deepseek-account') continue
    const keyRef = apiKeyRef(providerConfig)
    const meta = configurable.get(provider) || {}
    const baseURL = providerConfig.baseURL || meta.defaultBaseURL
    const api = providerConfig.api || 'openai-completions'
    const result = {
      provider,
      hasKey: false,
      keyConfigured: false,
      models: [],
      currentCount: 0,
      error: undefined,
    }
    try {
      if (keyRef === undefined) {
        result.error = 'provider has no apiKeyEnv'
        results.push(result)
        continue
      }
      const info = await credentials.describe(keyRef)
      result.keyConfigured = Boolean(info?.configured)
      result.hasKey = Boolean(info?.configured)
      if (!result.keyConfigured) {
        result.error = 'API key is not configured'
        results.push(result)
        continue
      }
      if (!baseURL) {
        result.error = 'provider has no baseURL'
        results.push(result)
        continue
      }
      const credential = await credentials.resolve(keyRef)
      if (!credential?.value) {
        result.error = 'API key resolved to an empty value'
        results.push(result)
        continue
      }

      const existing = await ctx.llm.listModels(provider)
      result.currentCount = existing.length
      const existingIds = new Set(existing.map((model) => model.id))
      const discovered = await ctx.llm.discoverModels(
        meta.settingsNs || 'llm-pi-ai',
        { baseURL, api, apiKey: credential.value },
      )
      result.models = discovered
        .filter((model) => !existingIds.has(model.id))
        .map((model) => ({
          id: model.id,
          name: model.name || model.id,
          contextWindow: model.contextWindow,
          maxTokens: model.maxTokens,
        }))
      results.push(result)
    } catch (error) {
      result.error = String((error && error.message) || error)
      results.push(result)
    }
  }
  results.sort((a, b) => a.provider.localeCompare(b.provider))
  return results
}

async function applyModels(ctx, items) {
  const editor = ctx.get('configEditor')
  if (editor === undefined) throw new Error('configEditor service is unavailable')
  const entry = findLlmEntry(editor)
  if (entry === undefined) throw new Error('llm-pi-ai entry was not found')
  const current = entry.options?.config || {}
  const providers = current.providers || {}
  const wanted = new Map()
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item.provider !== 'string') continue
    if (!providers[item.provider]) throw new Error(`provider ${item.provider} is not configured`)
    const ids = Array.isArray(item.models)
      ? item.models.filter((id) => typeof id === 'string' && id.length > 0)
      : []
    if (ids.length > 0) wanted.set(item.provider, [...new Set(ids)])
  }
  if (wanted.size === 0) return { added: 0 }

  const existingLists = new Map()
  for (const provider of wanted.keys()) {
    const providerConfig = providers[provider] || {}
    if (Array.isArray(providerConfig.models)) {
      existingLists.set(provider, providerConfig.models.map((model) => ({ ...model })))
    } else {
      const models = await ctx.llm.listModels(provider)
      existingLists.set(provider, models.map((model) => ({ id: model.id })))
    }
  }

  let added = 0
  await editor.editRow(entry, (currentConfig) => {
    const nextProviders = { ...(currentConfig.providers || {}) }
    for (const [provider, ids] of wanted.entries()) {
      const providerConfig = { ...(nextProviders[provider] || {}) }
      const list = existingLists.get(provider).slice()
      for (const id of ids) {
        if (!list.some((model) => model.id === id)) {
          list.push({ id })
          added += 1
        }
      }
      providerConfig.models = list
      nextProviders[provider] = providerConfig
    }
    return { ...currentConfig, providers: nextProviders }
  })
  return { added }
}

export function apply(ctx) {
  ctx.effect(
    () =>
      ctx.on('tools/pre-execute', async (exec, next) => {
        if (exec.name !== 'subagent' && exec.name !== 'subagent_fork') return next()
        const route = routeOf(exec)
        if (route === undefined) return next()
        const config = loadConfig()
        const policy = config.rules[route.key] ?? config.defaultPolicy
        if (policy === 'deny') {
          return {
            kind: 'deny',
            reason: `Subagent model ${route.key} is blocked by the subagent model gate.`,
          }
        }
        if (policy === 'ask') {
          return {
            kind: 'ask',
            reason: `Subagent model ${route.key} requires approval.`,
            displayReason: {
              en: `Allow this subagent to use ${route.key}?`,
              zh: `允许这个子智能体使用 ${route.key} 吗？`,
            },
          }
        }
        return next()
      }),
    'subagent-model-gate: pre-execute policy',
  )

  const registerRoutes = (webServer, fiber) => {
    fiber.effect(() =>
      webServer.register({
        kind: 'exact',
        path: `${ROUTE_PREFIX}/state`,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (!guard(req, res)) return
          if (req.method !== 'GET') {
            sendJson(res, 405, { ok: false, error: 'GET only' })
            return
          }
          try {
            const config = loadConfig()
            const models = await catalog(ctx)
            sendJson(res, 200, { ok: true, ...config, models })
          } catch (error) {
            sendJson(res, 500, {
              ok: false,
              error: String((error && error.message) || error),
            })
          }
        },
      }),
    )

    fiber.effect(() =>
      webServer.register({
        kind: 'exact',
        path: `${ROUTE_PREFIX}/save`,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (!guard(req, res)) return
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'POST only' })
            return
          }
          let body
          try {
            const raw = await readBody(req)
            body = raw ? JSON.parse(raw) : {}
          } catch {
            sendJson(res, 400, { ok: false, error: 'malformed JSON body' })
            return
          }
          try {
            const saved = saveConfig(body)
            sendJson(res, 200, { ok: true, ...saved })
          } catch (error) {
            sendJson(res, 500, {
              ok: false,
              error: String((error && error.message) || error),
            })
          }
        },
      }),
    )

    fiber.effect(() =>
      webServer.register({
        kind: 'exact',
        path: `${ROUTE_PREFIX}/scan`,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (!guard(req, res)) return
          if (req.method !== 'GET') {
            sendJson(res, 405, { ok: false, error: 'GET only' })
            return
          }
          try {
            const providers = await scanProviders(ctx)
            sendJson(res, 200, { ok: true, providers })
          } catch (error) {
            sendJson(res, 500, {
              ok: false,
              error: String((error && error.message) || error),
            })
          }
        },
      }),
    )

    fiber.effect(() =>
      webServer.register({
        kind: 'exact',
        path: `${ROUTE_PREFIX}/apply`,
        auth: 'anonymous',
        handler: async (req, res) => {
          if (!guard(req, res)) return
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'POST only' })
            return
          }
          let body
          try {
            const raw = await readBody(req)
            body = raw ? JSON.parse(raw) : {}
          } catch {
            sendJson(res, 400, { ok: false, error: 'malformed JSON body' })
            return
          }
          try {
            const result = await applyModels(ctx, body.items)
            sendJson(res, 200, { ok: true, ...result })
          } catch (error) {
            sendJson(res, 500, {
              ok: false,
              error: String((error && error.message) || error),
            })
          }
        },
      }),
    )
  }

  const webServer = ctx.get('webServer')
  if (webServer !== undefined) {
    registerRoutes(webServer, ctx)
    return
  }
  ctx.inject(['webServer'], (sub) => registerRoutes(sub.webServer, sub))
}
