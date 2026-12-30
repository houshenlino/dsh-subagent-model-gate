/**
 * dsh-subagent-model-gate — client half.
 *
 * Registers a page into the Plugins page under this bundle's name. The page
 * loads the live provider/model catalog from the host and writes a small
 * allow / ask / deny policy file. The host gate reads that file on every
 * subagent call, so saving takes effect without a restart.
 */
window.__ModuleLoader__.load({
  id: 'dsh-subagent-model-gate',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    const React = require('react')
    const NS = 'subagentModelGate'
    const PACKAGE = 'dsh-subagent-model-gate'
    const h = React.createElement

    const STRINGS = {
      zh: {
        eyebrow: 'SUBAGENT MODEL GATE',
        summary: '为子智能体配置每个模型的允许、审批或禁止。',
        title: '子智能体模型闸门',
        hint: '在子智能体调用指定 provider/model 时执行这里的策略。保存后立即生效；未指定模型、继承父级的调用不受影响。“需要审批”依赖 DSH 的审批策略：若当前是“从不询问”，这类调用会被直接拒绝。',
        defaultPolicy: '未单独配置的模型',
        allow: '允许',
        ask: '需要审批',
        deny: '禁止',
        inherit: '跟随默认',
        save: '保存',
        saving: '保存中…',
        saved: '已保存',
        failed: '保存失败',
        refresh: '刷新模型',
        searchPlaceholder: '搜索 provider / 模型…',
        searchLabel: '搜索模型',
        clearGroup: '清除本组',
        allowAll: '全部允许',
        askAll: '全部审批',
        denyAll: '全部禁止',
        noMatch: '没有匹配的模型',
        loading: '正在读取模型目录…',
        noModels: '没有读到模型目录',
        models: '模型',
        modelsShort: '模型',
        policy: '策略',
        loadFailed: '读取失败',
        showing: '显示',
        unsaved: '未保存',
        rulesShort: '已配置规则',
        configuredShort: '已配置',
        providersShort: '提供方',
        scan: '检测新模型',
        scanning: '正在检测…',
        scanTitle: 'API 模型检测',
        scanHint: '检测已接入 provider 的 API 密钥和 /models 目录。勾选新增模型后，再写入模型目录。',
        scanFailed: '检测失败',
        keyReady: '密钥已配置',
        keyMissing: '密钥未配置',
        newModels: '个新模型',
        noNewModels: '没有发现新模型',
        selectAll: '全选新增',
        clearSelection: '清空选择',
        writeSelected: '写入模型目录',
        writing: '正在写入…',
        written: '已写入模型目录',
        applyFailed: '写入失败',
        noSelection: '请先勾选要写入的模型',
        currentModels: '当前模型',
        selected: '已选',
        noProviders: '没有可检测的 provider',
        close: '关闭',
      },
      en: {
        eyebrow: 'SUBAGENT MODEL GATE',
        summary: 'Choose allow, ask, or deny for each subagent model.',
        title: 'Subagent model gate',
        hint: 'The policy applies when a subagent call names a provider/model. Saving takes effect immediately; calls that inherit the parent model are not affected. Ask uses the DSH approval policy: under “never”, such calls are denied instead of prompted.',
        defaultPolicy: 'Unconfigured models',
        allow: 'Allow',
        ask: 'Ask',
        deny: 'Deny',
        inherit: 'Use default',
        save: 'Save',
        saving: 'Saving…',
        saved: 'Saved',
        failed: 'Save failed',
        refresh: 'Refresh models',
        searchPlaceholder: 'Search provider / model…',
        searchLabel: 'Search models',
        clearGroup: 'Clear group',
        allowAll: 'Allow all',
        askAll: 'Ask all',
        denyAll: 'Deny all',
        noMatch: 'No matching models',
        loading: 'Loading model catalog…',
        noModels: 'No model catalog available',
        models: 'Model',
        modelsShort: 'models',
        policy: 'Policy',
        loadFailed: 'Load failed',
        showing: 'Showing',
        unsaved: 'Unsaved',
        rulesShort: 'Configured rules',
        configuredShort: 'configured',
        providersShort: 'providers',
        scan: 'Detect new models',
        scanning: 'Scanning…',
        scanTitle: 'API model detection',
        scanHint: 'Checks configured provider API keys and their /models catalogs. Select new models, then write them to the model catalog.',
        scanFailed: 'Scan failed',
        keyReady: 'API key configured',
        keyMissing: 'API key missing',
        newModels: 'new models',
        noNewModels: 'No new models found',
        selectAll: 'Select new',
        clearSelection: 'Clear selection',
        writeSelected: 'Write to model catalog',
        writing: 'Writing…',
        written: 'Written to model catalog',
        applyFailed: 'Write failed',
        noSelection: 'Select at least one model first',
        currentModels: 'Current models',
        selected: 'selected',
        noProviders: 'No providers to inspect',
        close: 'Close',
      },
    }

    const CSS = `
.smg-root {
  display: grid;
  gap: 14px;
  padding: 4px 0 24px;
  color: var(--dsw-alias-label-primary, #1a1a1a);
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
}
.smg-root *, .smg-root *::before, .smg-root *::after { box-sizing: border-box; }
.smg-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 18px 20px;
  border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.18));
  border-radius: 14px;
  background: var(--dsw-alias-button-elevated-fill, rgba(127,127,127,.04));
}
.smg-eyebrow {
  color: var(--dsw-alias-label-secondary, #777);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .14em;
  text-transform: uppercase;
  margin-bottom: 4px;
}
.smg-title { margin: 0 0 6px; font-size: 20px; line-height: 1.25; font-weight: 650; }
.smg-hint { margin: 0; max-width: 760px; color: var(--dsw-alias-label-secondary, #666); font-size: 12px; line-height: 1.6; }
.smg-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; flex: 0 0 auto; }
.smg-btn {
  height: 34px; padding: 0 14px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.2));
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer;
  font: inherit; font-size: 12px; font-weight: 600; white-space: nowrap;
  transition: opacity .15s ease, background .15s ease, transform .15s ease;
}
.smg-btn:hover:not(:disabled) { transform: translateY(-1px); }
.smg-btn:disabled { opacity: .55; cursor: default; }
.smg-btn-ghost { background: transparent; color: inherit; }
.smg-btn-primary { background: var(--dsw-alias-state-business-primary, #2f6fed); border-color: transparent; color: #fff; }
.smg-status { font-size: 12px; color: var(--dsw-alias-label-secondary, #666); }
.smg-status-error { color: #c43b3b; }
.smg-badge-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.smg-badge {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.18)); font-size: 11px; white-space: nowrap;
}
.smg-badge-warn { color: #a56a16; border-color: rgba(183,121,31,.35); background: rgba(183,121,31,.08); }
.smg-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.smg-stat {
  min-width: 0; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.16));
  border-radius: 12px; background: var(--dsw-alias-button-elevated-fill, rgba(127,127,127,.03));
}
.smg-stat-label { color: var(--dsw-alias-label-secondary, #777); font-size: 11px; margin-bottom: 3px; }
.smg-stat-value { font-size: 18px; font-weight: 650; line-height: 1.2; }
.smg-stat-policy .smg-stat-value { font-size: 14px; font-weight: 500; }
.smg-stat select { margin-top: 4px; }
.smg-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.smg-search { position: relative; flex: 1 1 320px; max-width: 620px; }
.smg-search-icon { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--dsw-alias-label-secondary, #777); pointer-events: none; font-size: 14px; }
.smg-search input {
  width: 100%; height: 36px; padding: 0 12px 0 32px; border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.22));
  background: var(--dsw-alias-button-elevated-fill, #fff); color: inherit; font: inherit; outline: none;
}
.smg-search input:focus { border-color: var(--dsw-alias-state-business-primary, #2f6fed); box-shadow: 0 0 0 2px rgba(47,111,237,.12); }
.smg-result { color: var(--dsw-alias-label-secondary, #777); font-size: 12px; white-space: nowrap; }
.smg-list { display: grid; gap: 8px; }
.smg-provider {
  border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.18));
  border-radius: 12px; background: var(--dsw-alias-button-elevated-fill, rgba(127,127,127,.02));
  overflow: hidden;
}
.smg-provider > summary {
  display: flex; align-items: center; gap: 8px; padding: 12px 14px; cursor: pointer;
  list-style: none; font-weight: 650; user-select: none;
}
.smg-provider > summary::-webkit-details-marker { display: none; }
.smg-provider > summary::before { content: '›'; width: 14px; color: var(--dsw-alias-label-secondary, #777); font-size: 20px; line-height: 1; transform: rotate(0deg); transition: transform .15s ease; }
.smg-provider[open] > summary::before { transform: rotate(90deg); }
.smg-provider-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.smg-chip {
  display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 999px;
  color: var(--dsw-alias-label-secondary, #777); background: rgba(127,127,127,.10);
  font-size: 11px; font-weight: 500; white-space: nowrap;
}
.smg-chip-configured { color: #7b4f13; background: rgba(183,121,31,.12); }
.smg-provider-body { padding: 0 14px 8px; border-top: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.12)); }
.smg-bulk { display: flex; gap: 6px; flex-wrap: wrap; padding: 10px 0 6px; }
.smg-mini {
  height: 26px; padding: 0 9px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.18));
  background: transparent; color: inherit; cursor: pointer; font: inherit; font-size: 11px; font-weight: 550;
}
.smg-mini:hover { background: rgba(127,127,127,.08); }
.smg-mini-allow { color: #237a4c; border-color: rgba(46,139,87,.32); }
.smg-mini-ask { color: #a56a16; border-color: rgba(183,121,31,.32); }
.smg-mini-deny { color: #b43b3b; border-color: rgba(196,59,59,.32); }
.smg-mini-clear { color: var(--dsw-alias-label-secondary, #777); }
.smg-upstream { border-top: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.12)); padding: 6px 0 4px 8px; }
.smg-upstream > summary { display: flex; align-items: center; gap: 8px; cursor: pointer; list-style: none; font-size: 12px; font-weight: 600; padding: 4px 0; }
.smg-upstream > summary::-webkit-details-marker { display: none; }
.smg-upstream > summary::before { content: '›'; color: var(--dsw-alias-label-secondary, #777); font-size: 16px; line-height: 1; transition: transform .15s ease; }
.smg-upstream[open] > summary::before { transform: rotate(90deg); }
.smg-model { display: grid; grid-template-columns: minmax(0, 1fr) 156px; gap: 14px; align-items: center; padding: 8px 0; border-top: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.10)); }
.smg-model:first-of-type { border-top: 0; }
.smg-model-main { min-width: 0; }
.smg-model-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 550; }
.smg-model-id { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary, #777); font-size: 11px; margin-top: 1px; }
.smg-select {
  width: 100%; height: 30px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.2));
  background: var(--dsw-alias-button-elevated-fill, #fff); color: inherit; padding: 0 8px; font: inherit; font-size: 12px;
}
.smg-select-allow { border-color: rgba(46,139,87,.45); background: rgba(46,139,87,.10); }
.smg-select-ask { border-color: rgba(183,121,31,.45); background: rgba(183,121,31,.10); }
.smg-select-deny { border-color: rgba(196,59,59,.45); background: rgba(196,59,59,.10); }
.smg-empty { padding: 28px 16px; text-align: center; color: var(--dsw-alias-label-secondary, #777); border: 1px dashed var(--dsw-alias-border-l, rgba(127,127,127,.25)); border-radius: 12px; }
.smg-scan {
  border: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.18));
  border-radius: 12px; padding: 14px; background: var(--dsw-alias-button-elevated-fill, rgba(127,127,127,.02));
}
.smg-scan-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 10px; }
.smg-scan-hint { color: var(--dsw-alias-label-secondary, #777); font-size: 12px; margin-top: 2px; }
.smg-scan-provider { border-top: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.14)); padding: 8px 0; }
.smg-scan-provider > summary { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; cursor: pointer; list-style: none; padding: 4px 0; }
.smg-scan-provider > summary::-webkit-details-marker { display: none; }
.smg-scan-provider > summary::before { content: '›'; color: var(--dsw-alias-label-secondary, #777); font-size: 16px; line-height: 1; transition: transform .15s ease; }
.smg-scan-provider[open] > summary::before { transform: rotate(90deg); }
.smg-scan-body { padding: 4px 0 8px 20px; }
.smg-scan-actions { display: flex; gap: 6px; margin-bottom: 4px; }
.smg-scan-note { color: var(--dsw-alias-label-secondary, #777); font-size: 12px; padding: 8px 0; }
.smg-scan-row { display: flex; align-items: center; gap: 8px; padding: 5px 0; cursor: pointer; }
.smg-scan-row input { accent-color: var(--dsw-alias-state-business-primary, #2f6fed); }
.smg-scan-model { min-width: 0; display: flex; flex-direction: column; }
.smg-scan-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1px solid var(--dsw-alias-border-l, rgba(127,127,127,.14)); padding-top: 12px; }
.smg-scan-error { color: #b43b3b; font-size: 12px; }
.smg-chip-warn { color: #a56a16; background: rgba(183,121,31,.12); }
@media (max-width: 680px) {
  .smg-header { flex-direction: column; }
  .smg-actions { justify-content: flex-start; }
  .smg-stats { grid-template-columns: 1fr; }
  .smg-toolbar { flex-direction: column; align-items: stretch; }
  .smg-search { max-width: none; }
  .smg-model { grid-template-columns: 1fr; gap: 6px; }
  .smg-select { width: 100%; }
}
`

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, STRINGS),
        'subagent-model-gate: locale dictionaries',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('plugins.bundle.config', () =>
            ctx.slots.register(
              {
                name: 'plugins.bundle.config',
                key: PACKAGE,
                locale: NS,
              },
              GatePage,
            ),
          ),
        'subagent-model-gate: plugins page card',
      )
    }

    function GatePage(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      if (props.view === 'summary') {
        return h('span', null, t('summary'))
      }
      return h(GateForm, { t })
    }

    function GateForm({ t }) {
      const [state, setState] = React.useState(null)
      const [rules, setRules] = React.useState({})
      const [defaultPolicy, setDefaultPolicy] = React.useState('allow')
      const [status, setStatus] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [query, setQuery] = React.useState('')
      const [dirty, setDirty] = React.useState(false)
      const [scan, setScan] = React.useState(null)
      const [scanBusy, setScanBusy] = React.useState(false)
      const [selected, setSelected] = React.useState({})

      const load = React.useCallback(async () => {
        setStatus(t('loading'))
        try {
          const response = await fetch('/subagent-model-gate/state', {
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          const json = await response.json()
          if (!json.ok) throw new Error(json.error || 'load failed')
          setState(json)
          setRules(json.rules && typeof json.rules === 'object' ? { ...json.rules } : {})
          setDefaultPolicy(json.defaultPolicy || 'allow')
          setDirty(false)
          setStatus('')
        } catch (error) {
          setStatus(`${t('loadFailed')}: ${String((error && error.message) || error)}`)
        }
      }, [t])

      React.useEffect(() => {
        void load()
      }, [load])

      const save = async () => {
        setBusy(true)
        setStatus(t('saving'))
        try {
          const response = await fetch('/subagent-model-gate/save', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ defaultPolicy, rules }),
          })
          const json = await response.json()
          if (!json.ok) throw new Error(json.error || 'save failed')
          setDirty(false)
          setStatus(t('saved'))
        } catch (error) {
          setStatus(`${t('failed')}: ${String((error && error.message) || error)}`)
        } finally {
          setBusy(false)
        }
      }

      const scanModels = async () => {
        setScanBusy(true)
        setStatus(t('scanning'))
        try {
          const response = await fetch('/subagent-model-gate/scan', {
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          const json = await response.json()
          if (!json.ok) throw new Error(json.error || 'scan failed')
          setScan(Array.isArray(json.providers) ? json.providers : [])
          setSelected({})
          setStatus('')
        } catch (error) {
          setStatus(`${t('scanFailed')}: ${String((error && error.message) || error)}`)
        } finally {
          setScanBusy(false)
        }
      }

      const toggleSelected = (key, checked) => {
        setSelected((current) => {
          const next = { ...current }
          if (checked) next[key] = true
          else delete next[key]
          return next
        })
      }

      const toggleProvider = (provider, models, checked) => {
        setSelected((current) => {
          const next = { ...current }
          for (const model of models) {
            const key = `${provider}/${model.id}`
            if (checked) next[key] = true
            else delete next[key]
          }
          return next
        })
      }

      const applySelected = async () => {
        const items = []
        for (const provider of scan || []) {
          const models = (provider.models || [])
            .filter((model) => selected[`${provider.provider}/${model.id}`])
            .map((model) => model.id)
          if (models.length > 0) items.push({ provider: provider.provider, models })
        }
        if (items.length === 0) {
          setStatus(t('noSelection'))
          return
        }
        setScanBusy(true)
        setStatus(t('writing'))
        try {
          const response = await fetch('/subagent-model-gate/apply', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ items }),
          })
          const json = await response.json()
          if (!json.ok) throw new Error(json.error || 'apply failed')
          await load()
          setScan(null)
          setSelected({})
          setStatus(t('written'))
        } catch (error) {
          setStatus(`${t('applyFailed')}: ${String((error && error.message) || error)}`)
        } finally {
          setScanBusy(false)
        }
      }

      const setRule = (key, value) => {
        setRules((current) => {
          const next = { ...current }
          if (value === '') delete next[key]
          else next[key] = value
          return next
        })
        setDirty(true)
        setStatus('')
      }

      const setDefault = (value) => {
        setDefaultPolicy(value)
        setDirty(true)
        setStatus('')
      }

      const setProviderRules = (provider, policy) => {
        setRules((current) => {
          const next = { ...current }
          for (const model of models) {
            if (model.provider !== provider) continue
            const key = `${model.provider}/${model.model}`
            if (policy === '') delete next[key]
            else next[key] = policy
          }
          return next
        })
        setDirty(true)
        setStatus('')
      }

      const models = state && Array.isArray(state.models) ? state.models : []
      const needle = query.trim().toLowerCase()
      const visibleModels = needle
        ? models.filter((model) =>
            `${model.provider} ${model.model} ${model.name || ''}`
              .toLowerCase()
              .includes(needle),
          )
        : models

      const groups = new Map()
      for (const model of visibleModels) {
        if (!groups.has(model.provider)) groups.set(model.provider, [])
        groups.get(model.provider).push(model)
      }

      const policyLabel = t(defaultPolicy)
      const configuredCount = Object.keys(rules).length
      const providerCount = new Set(models.map((model) => model.provider)).size
      const selectedCount = Object.keys(selected).length

      const modelRow = (model) => {
        const key = `${model.provider}/${model.model}`
        const value = rules[key] || ''
        return h(
          'div',
          { key, className: 'smg-model' },
          h(
            'div',
            { className: 'smg-model-main' },
            h('div', { className: 'smg-model-name', title: model.name || model.model }, model.name || model.model),
            h('div', { className: 'smg-model-id', title: key }, key),
          ),
          h(
            'select',
            {
              value,
              onChange: (event) => setRule(key, event.target.value),
              className: `smg-select ${value ? `smg-select-${value}` : ''}`,
              'aria-label': `${t('policy')}: ${key}`,
            },
            h('option', { value: '' }, t('inherit')),
            h('option', { value: 'allow' }, t('allow')),
            h('option', { value: 'ask' }, t('ask')),
            h('option', { value: 'deny' }, t('deny')),
          ),
        )
      }

      const providerBody = (provider, list) => {
        if (provider !== 'openrouter') {
          return list.map(modelRow)
        }
        const upstream = new Map()
        for (const model of list) {
          const slash = model.model.indexOf('/')
          const group = slash > 0 ? model.model.slice(0, slash) : 'other'
          if (!upstream.has(group)) upstream.set(group, [])
          upstream.get(group).push(model)
        }
        return [...upstream.entries()].map(([group, modelsInGroup]) =>
          h(
            'details',
            { key: `${provider}/${group}`, className: 'smg-upstream' },
            h(
              'summary',
              null,
              h('span', null, group),
              h('span', { className: 'smg-chip' }, `${modelsInGroup.length} ${t('modelsShort')}`),
            ),
            ...modelsInGroup.map(modelRow),
          ),
        )
      }

      const providerCard = (provider, list) => {
        const configured = list.filter((model) => rules[`${model.provider}/${model.model}`]).length
        return h(
          'details',
          { key: provider, className: 'smg-provider' },
          h(
            'summary',
            null,
            h('span', { className: 'smg-provider-name' }, provider),
            h('span', { className: 'smg-chip' }, `${list.length} ${t('modelsShort')}`),
            configured
              ? h('span', { className: 'smg-chip smg-chip-configured' }, `${configured} ${t('configuredShort')}`)
              : null,
          ),
          h(
            'div',
            { className: 'smg-provider-body' },
            h(
              'div',
              { className: 'smg-bulk' },
              ...['allow', 'ask', 'deny'].map((policy) =>
                h(
                  'button',
                  {
                    key: policy,
                    type: 'button',
                    className: `smg-mini smg-mini-${policy}`,
                    onClick: () => setProviderRules(provider, policy),
                  },
                  t(policy === 'allow' ? 'allowAll' : policy === 'ask' ? 'askAll' : 'denyAll'),
                ),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'smg-mini smg-mini-clear',
                  onClick: () => setProviderRules(provider, ''),
                },
                t('clearGroup'),
              ),
            ),
            ...providerBody(provider, list),
          ),
        )
      }

      const scanPanel = scan
        ? h(
            'div',
            { className: 'smg-scan' },
            h(
              'div',
              { className: 'smg-scan-head' },
              h(
                'div',
                null,
                h('div', { className: 'smg-eyebrow' }, t('scanTitle')),
                h('div', { className: 'smg-scan-hint' }, t('scanHint')),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'smg-btn smg-btn-ghost',
                  onClick: () => {
                    setScan(null)
                    setSelected({})
                  },
                },
                t('close'),
              ),
            ),
            scan.length === 0
              ? h('div', { className: 'smg-empty' }, t('noProviders'))
              : scan.map((provider) => {
                  const models = provider.models || []
                  const selectedHere = models.filter((model) =>
                    selected[`${provider.provider}/${model.id}`],
                  ).length
                  return h(
                    'details',
                    { key: provider.provider, className: 'smg-scan-provider' },
                    h(
                      'summary',
                      null,
                      h('span', { className: 'smg-provider-name' }, provider.provider),
                      h('span', { className: 'smg-chip' }, `${models.length} ${t('newModels')}`),
                      h(
                        'span',
                        { className: `smg-chip ${provider.keyConfigured ? '' : 'smg-chip-warn'}` },
                        provider.keyConfigured ? t('keyReady') : t('keyMissing'),
                      ),
                      selectedHere
                        ? h('span', { className: 'smg-chip smg-chip-configured' }, `${selectedHere} ${t('selected')}`)
                        : null,
                      provider.error ? h('span', { className: 'smg-scan-error' }, provider.error) : null,
                    ),
                    h(
                      'div',
                      { className: 'smg-scan-body' },
                      provider.error
                        ? h('div', { className: 'smg-scan-error' }, provider.error)
                        : models.length === 0
                          ? h('div', { className: 'smg-scan-note' }, t('noNewModels'))
                          : [
                              h(
                                'div',
                                { className: 'smg-scan-actions' },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'smg-mini',
                                    onClick: () => toggleProvider(provider.provider, models, true),
                                  },
                                  t('selectAll'),
                                ),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'smg-mini smg-mini-clear',
                                    onClick: () => toggleProvider(provider.provider, models, false),
                                  },
                                  t('clearSelection'),
                                ),
                              ),
                              ...models.map((model) => {
                                const key = `${provider.provider}/${model.id}`
                                return h(
                                  'label',
                                  { key, className: 'smg-scan-row' },
                                  h('input', {
                                    type: 'checkbox',
                                    checked: Boolean(selected[key]),
                                    onChange: (event) => toggleSelected(key, event.target.checked),
                                  }),
                                  h(
                                    'span',
                                    { className: 'smg-scan-model' },
                                    h('span', { className: 'smg-model-name' }, model.name || model.id),
                                    h('span', { className: 'smg-model-id' }, key),
                                  ),
                                )
                              }),
                            ],
                    ),
                  )
                }),
            h(
              'div',
              { className: 'smg-scan-footer' },
              h('span', { className: 'smg-result' }, `${selectedCount} ${t('selected')}`),
              h(
                'button',
                {
                  type: 'button',
                  className: 'smg-btn smg-btn-primary',
                  disabled: scanBusy || selectedCount === 0,
                  onClick: () => void applySelected(),
                },
                scanBusy ? t('writing') : t('writeSelected'),
              ),
            ),
          )
        : null

      return h(
        'div',
        { className: 'smg-root' },
        h('style', null, CSS),
        h(
          'div',
          { className: 'smg-header' },
          h(
            'div',
            null,
            h('div', { className: 'smg-eyebrow' }, t('eyebrow')),
            h('h2', { className: 'smg-title' }, t('title')),
            h('p', { className: 'smg-hint' }, t('hint')),
          ),
          h(
            'div',
            { className: 'smg-actions' },
            dirty
              ? h('span', { className: 'smg-badge smg-badge-warn' }, t('unsaved'))
              : null,
            h(
              'button',
              {
                type: 'button',
                className: 'smg-btn smg-btn-ghost',
                onClick: () => void scanModels(),
                disabled: scanBusy,
              },
              scanBusy ? t('scanning') : t('scan'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'smg-btn smg-btn-ghost',
                onClick: () => void load(),
              },
              t('refresh'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'smg-btn smg-btn-primary',
                onClick: () => void save(),
                disabled: busy,
              },
              busy ? t('saving') : t('save'),
            ),
          ),
        ),
        status
          ? h(
              'div',
              { className: `smg-status ${status.startsWith(t('failed')) || status.startsWith(t('loadFailed')) ? 'smg-status-error' : ''}`, role: 'status' },
              status,
            )
          : null,
        h(
          'div',
          { className: 'smg-stats' },
          h(
            'div',
            { className: 'smg-stat' },
            h('div', { className: 'smg-stat-label' }, t('models')),
            h('div', { className: 'smg-stat-value' }, String(models.length)),
          ),
          h(
            'div',
            { className: 'smg-stat' },
            h('div', { className: 'smg-stat-label' }, t('rulesShort')),
            h('div', { className: 'smg-stat-value' }, String(configuredCount)),
          ),
          h(
            'div',
            { className: 'smg-stat smg-stat-policy' },
            h('div', { className: 'smg-stat-label' }, t('defaultPolicy')),
            h(
              'select',
              {
                value: defaultPolicy,
                onChange: (event) => setDefault(event.target.value),
                className: `smg-select ${defaultPolicy ? `smg-select-${defaultPolicy}` : ''}`,
                'aria-label': t('defaultPolicy'),
              },
              h('option', { value: 'allow' }, t('allow')),
              h('option', { value: 'ask' }, t('ask')),
              h('option', { value: 'deny' }, t('deny')),
            ),
          ),
        ),
        h(
          'div',
          { className: 'smg-toolbar' },
          h(
            'label',
            { className: 'smg-search' },
            h('span', { className: 'smg-search-icon', 'aria-hidden': 'true' }, '⌕'),
            h('input', {
              type: 'search',
              value: query,
              onChange: (event) => setQuery(event.target.value),
              placeholder: t('searchPlaceholder'),
              'aria-label': t('searchLabel'),
            }),
          ),
          h('span', { className: 'smg-result' }, `${t('showing')} ${visibleModels.length} / ${models.length}`),
        ),
        scanPanel,
        state && models.length === 0
          ? h('div', { className: 'smg-empty' }, t('noModels'))
          : null,
        state && models.length > 0 && visibleModels.length === 0
          ? h('div', { className: 'smg-empty' }, t('noMatch'))
          : null,
        h(
          'div',
          { className: 'smg-list' },
          ...[...groups.entries()].map(([provider, list]) => providerCard(provider, list)),
        ),
      )
    }

    exports.name = 'subagent-model-gate-client'
    exports.inject = ['slots', 'locale']
    exports.apply = apply
    return module.exports
  },
})
