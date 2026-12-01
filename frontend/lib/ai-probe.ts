export const PROVIDER_BASE_URLS: Record<string, string> = {
    TONGYI: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    DEEPSEEK: "https://api.deepseek.com/v1",
    SILICON: "https://api.siliconflow.cn/v1",
    CHATGLM: "https://open.bigmodel.cn/api/paas/v4",
    DOUBAO: "https://ark.cn-beijing.volces.com/api/v3",
    XINGHUO: "https://spark-api-open.xf-yun.com/v1",
    OPENAI: "https://api.openai.com/v1",
    METAAI: "https://metaso.cn/api/v1",
}

export type FetchModelsResult = {
    ok: boolean
    models: string[]
    endpoint: string
    httpStatus: number
    latencyMs: number
    corsBlocked?: boolean
    error?: string
}

export type TestConnectivityResult = {
    reachable: boolean
    chatOk: boolean
    httpStatus: number
    latencyMs: number
    endpoint: string
    testedModel: string
    modelsCount: number
    replyPreview?: string
    corsBlocked?: boolean
    error?: string
}

export function resolveAiBaseUrl(aiType: string, aiUrl: string): string {
    const custom = aiUrl.trim()
    const raw = custom || PROVIDER_BASE_URLS[aiType.toUpperCase()] || ""
    if (!raw) return ""
    let cleaned = raw.replace(/\/+$/, "")
    cleaned = cleaned.replace(/\/chat\/completions$/i, "")
    cleaned = cleaned.replace(/\/models$/i, "")
    return cleaned
}

function buildModelsEndpoints(baseUrl: string): string[] {
    const cleaned = baseUrl.replace(/\/+$/, "")
    if (/\/v\d+$/i.test(cleaned)) {
        return [`${cleaned}/models`]
    }
    return [`${cleaned}/v1/models`, `${cleaned}/models`]
}

function buildChatEndpoints(baseUrl: string): string[] {
    const cleaned = baseUrl.replace(/\/+$/, "")
    if (/\/v\d+$/i.test(cleaned)) {
        return [`${cleaned}/chat/completions`]
    }
    return [`${cleaned}/v1/chat/completions`, `${cleaned}/chat/completions`]
}

function extractModelIds(payload: unknown): string[] {
    const obj = payload as Record<string, unknown> | null
    const list = Array.isArray(payload)
        ? payload
        : Array.isArray(obj?.data)
            ? obj.data
            : Array.isArray(obj?.models)
                ? obj.models
                : []
    const ids: string[] = []
    const seen = new Set<string>()
    for (const item of list) {
        const record = item as Record<string, unknown> | string | null
        const rawId =
            typeof record === "string"
                ? record
                : typeof record?.id === "string"
                    ? record.id
                    : typeof record?.name === "string"
                        ? record.name
                        : typeof record?.model === "string"
                            ? record.model
                            : ""
        const trimmed = rawId.trim()
        if (trimmed && !seen.has(trimmed)) {
            seen.add(trimmed)
            ids.push(trimmed)
        }
    }
    return ids.sort((a, b) => a.localeCompare(b))
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), timeoutMs)
    try {
        return await fetch(url, { ...init, signal: controller.signal })
    } finally {
        window.clearTimeout(timer)
    }
}

function formatFetchError(err: unknown, timeoutSec: number): { message: string; corsBlocked: boolean } {
    if (err instanceof DOMException && err.name === "AbortError") {
        return { message: `请求超时 (${timeoutSec}s)`, corsBlocked: false }
    }
    if (err instanceof TypeError) {
        return {
            message: "浏览器请求被拦截或目标不可达（常见原因：目标接口未开启 CORS 跨域头，或地址/端口无法访问；不影响保存后由 Go 后端直接调用）",
            corsBlocked: true,
        }
    }
    return {
        message: err instanceof Error ? err.message : "网络请求异常",
        corsBlocked: false,
    }
}

export async function fetchAiModelsDirect(params: {
    aiType: string
    aiUrl: string
    apiKey: string
}): Promise<FetchModelsResult> {
    const baseUrl = resolveAiBaseUrl(params.aiType, params.aiUrl)
    if (!baseUrl) {
        return {
            ok: false,
            models: [],
            endpoint: "",
            httpStatus: 0,
            latencyMs: 0,
            error: "请先填写有效的自定义接口地址",
        }
    }

    const headers: Record<string, string> = { Accept: "application/json" }
    const apiKey = params.apiKey.trim()
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`

    const endpoints = buildModelsEndpoints(baseUrl)
    const started = performance.now()
    let lastError = "未返回有效模型列表"
    let lastStatus = 0
    let corsBlocked = false

    for (const endpoint of endpoints) {
        try {
            const resp = await fetchWithTimeout(endpoint, { method: "GET", headers }, 10000)
            lastStatus = resp.status
            const text = await resp.text()
            let json: unknown = null
            try {
                json = JSON.parse(text)
            } catch {
                json = null
            }

            if (resp.ok && json) {
                const models = extractModelIds(json)
                return {
                    ok: true,
                    models,
                    endpoint,
                    httpStatus: resp.status,
                    latencyMs: Math.round(performance.now() - started),
                }
            }

            const errObj = json as { error?: { message?: string }; message?: string } | null
            const detail = errObj?.error?.message || errObj?.message || text.slice(0, 140) || `HTTP ${resp.status}`
            lastError = `HTTP ${resp.status}: ${detail}`
            if (resp.status === 401 || resp.status === 403) break
        } catch (err) {
            const info = formatFetchError(err, 10)
            lastError = info.message
            corsBlocked = info.corsBlocked
        }
    }

    return {
        ok: false,
        models: [],
        endpoint: endpoints[0],
        httpStatus: lastStatus,
        latencyMs: Math.round(performance.now() - started),
        corsBlocked,
        error: lastError,
    }
}

export async function testAiConnectivityDirect(params: {
    aiType: string
    aiUrl: string
    model: string
    apiKey: string
}): Promise<TestConnectivityResult> {
    const baseUrl = resolveAiBaseUrl(params.aiType, params.aiUrl)
    if (!baseUrl) {
        return {
            reachable: false,
            chatOk: false,
            httpStatus: 0,
            latencyMs: 0,
            endpoint: "",
            testedModel: "",
            modelsCount: 0,
            error: "请先填写有效的自定义接口地址",
        }
    }

    const headers: Record<string, string> = {
        Accept: "application/json",
        "Content-Type": "application/json",
    }
    const apiKey = params.apiKey.trim()
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`

    const started = performance.now()
    const modelsResult = await fetchAiModelsDirect({
        aiType: params.aiType,
        aiUrl: params.aiUrl,
        apiKey: params.apiKey,
    })

    const targetModel = params.model.trim() || modelsResult.models[0] || ""
    if (!targetModel) {
        return {
            reachable: modelsResult.ok,
            chatOk: false,
            httpStatus: modelsResult.httpStatus,
            latencyMs: Math.round(performance.now() - started),
            endpoint: modelsResult.endpoint,
            testedModel: "",
            modelsCount: modelsResult.models.length,
            corsBlocked: modelsResult.corsBlocked,
            error: modelsResult.ok ? undefined : modelsResult.error,
        }
    }

    const chatEndpoints = buildChatEndpoints(baseUrl)
    let lastError = modelsResult.error || "对话探测失败"
    let lastStatus = modelsResult.httpStatus
    let corsBlocked = Boolean(modelsResult.corsBlocked)

    for (const endpoint of chatEndpoints) {
        try {
            const resp = await fetchWithTimeout(
                endpoint,
                {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                        model: targetModel,
                        messages: [{ role: "user", content: "hi" }],
                        max_tokens: 8,
                        temperature: 0,
                    }),
                },
                12000,
            )
            lastStatus = resp.status
            const text = await resp.text()
            let json: unknown = null
            try {
                json = JSON.parse(text)
            } catch {
                json = null
            }

            if (resp.ok) {
                const payload = json as {
                    choices?: Array<{ message?: { content?: string }; text?: string }>
                } | null
                const reply = payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.text ?? ""
                return {
                    reachable: true,
                    chatOk: true,
                    httpStatus: resp.status,
                    latencyMs: Math.round(performance.now() - started),
                    endpoint,
                    testedModel: targetModel,
                    modelsCount: modelsResult.models.length,
                    replyPreview: String(reply).trim().slice(0, 60),
                }
            }

            const errObj = json as { error?: { message?: string }; message?: string } | null
            const detail = errObj?.error?.message || errObj?.message || text.slice(0, 150) || `HTTP ${resp.status}`
            lastError = `对话探测失败 (HTTP ${resp.status}): ${detail}`
            if (resp.status !== 404) {
                return {
                    reachable: modelsResult.ok || resp.status > 0,
                    chatOk: false,
                    httpStatus: resp.status,
                    latencyMs: Math.round(performance.now() - started),
                    endpoint,
                    testedModel: targetModel,
                    modelsCount: modelsResult.models.length,
                    error: lastError,
                }
            }
        } catch (err) {
            const info = formatFetchError(err, 12)
            lastError = info.message
            corsBlocked = info.corsBlocked
        }
    }

    return {
        reachable: modelsResult.ok,
        chatOk: false,
        httpStatus: lastStatus,
        latencyMs: Math.round(performance.now() - started),
        endpoint: chatEndpoints[0],
        testedModel: targetModel,
        modelsCount: modelsResult.models.length,
        corsBlocked,
        error: lastError,
    }
}
