"use client"

import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
    AlertTriangle,
    Bot,
    CheckCircle2,
    Database,
    Eye,
    EyeOff,
    Loader2,
    RefreshCw,
    Save,
    Search,
    X,
    XCircle,
} from "lucide-react"
import { getSetting, normalizeSetting, saveSetting, type Setting } from "@/api/settingApi"
import { fetchAiModelsDirect, testAiConnectivityDirect } from "@/lib/ai-probe"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"

const AI_TYPES = [
    { value: "SILICON", label: "SiliconFlow（硅基流动）" },
    { value: "DEEPSEEK", label: "DeepSeek（深度求索）" },
    { value: "CHATGLM", label: "智谱 GLM（ChatGLM）" },
    { value: "TONGYI", label: "通义千问" },
    { value: "XINGHUO", label: "讯飞星火" },
    { value: "DOUBAO", label: "豆包" },
    { value: "METAAI", label: "Meta AI" },
    { value: "OPENAI", label: "OpenAI / ChatGPT" },
    { value: "OTHER", label: "其他 OpenAI 兼容接口" },
]

type ProbeBanner = {
    level: "success" | "warn" | "error"
    title: string
    detail: string
}

export function AIConfigForm() {
    const [setting, setSetting] = useState<Setting>(normalizeSetting(null))
    const [showApiKey, setShowApiKey] = useState(false)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    // Model list fetching & connectivity probe states
    const [fetchingModels, setFetchingModels] = useState(false)
    const [testingConn, setTestingConn] = useState(false)
    const [fetchedModels, setFetchedModels] = useState<string[]>([])
    const [modelsEndpoint, setModelsEndpoint] = useState("")
    const [modelsOpen, setModelsOpen] = useState(false)
    const [modelSearch, setModelSearch] = useState("")
    const [probeBanner, setProbeBanner] = useState<ProbeBanner | null>(null)

    useEffect(() => {
        const load = async () => {
            const response = await getSetting()
            if (response.code === 200 && response.data) {
                setSetting(normalizeSetting(response.data.setting))
            } else {
                toast({ title: "加载失败", description: response.message, variant: "destructive" })
            }
            setLoading(false)
        }
        load()
    }, [])

    const updateAI = (patch: Partial<Setting["aiSetting"]>) => {
        setSetting((prev) => ({ ...prev, aiSetting: { ...prev.aiSetting, ...patch } }))
    }

    const updateBank = (url: string) => {
        setSetting((prev) => ({ ...prev, apiQueSetting: { ...prev.apiQueSetting, url } }))
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            const response = await saveSetting(setting)
            if (response.code === 200) {
                toast({ title: "保存成功", description: "配置已写入本地数据库" })
            } else {
                toast({ title: "保存失败", description: response.message, variant: "destructive" })
            }
        } finally {
            setSaving(false)
        }
    }

    const handleFetchModels = async () => {
        const ai = setting.aiSetting
        if (ai.aiType === "OTHER" && !ai.aiUrl.trim()) {
            toast({ title: "缺少接口地址", description: "请先填写自定义接口地址", variant: "destructive" })
            return
        }
        setFetchingModels(true)
        try {
            const res = await fetchAiModelsDirect({
                aiType: ai.aiType,
                aiUrl: ai.aiUrl,
                apiKey: ai.API_KEY,
            })
            if (res.ok) {
                setFetchedModels(res.models)
                setModelsEndpoint(res.endpoint)
                setModelsOpen(true)
                setModelSearch("")
                setProbeBanner({
                    level: "success",
                    title: `成功抓取 ${res.models.length} 个可用模型（${res.latencyMs}ms）`,
                    detail: `来源：${res.endpoint} · 点击下方模型芯片即可填入`,
                })
                toast({ title: "模型列表抓取成功", description: `共发现 ${res.models.length} 个模型` })
            } else {
                setProbeBanner({
                    level: res.corsBlocked ? "warn" : "error",
                    title: res.corsBlocked ? "浏览器直连被 CORS 策略拦截" : `模型列表抓取失败（${res.latencyMs}ms）`,
                    detail: res.error || `请求 ${res.endpoint} 失败`,
                })
                toast({
                    title: "抓取失败",
                    description: res.corsBlocked ? "目标接口未开放浏览器跨域头，请手动填写模型名" : res.error,
                    variant: "destructive",
                })
            }
        } finally {
            setFetchingModels(false)
        }
    }

    const handleTestConnectivity = async () => {
        const ai = setting.aiSetting
        if (ai.aiType === "OTHER" && !ai.aiUrl.trim()) {
            toast({ title: "缺少接口地址", description: "请先填写自定义接口地址", variant: "destructive" })
            return
        }
        setTestingConn(true)
        try {
            const res = await testAiConnectivityDirect({
                aiType: ai.aiType,
                aiUrl: ai.aiUrl,
                model: ai.model,
                apiKey: ai.API_KEY,
            })
            if (res.chatOk) {
                const preview = res.replyPreview ? ` · 响应预览：「${res.replyPreview}」` : ""
                setProbeBanner({
                    level: "success",
                    title: `连通与对话测试通过 · HTTP ${res.httpStatus} · 延迟 ${res.latencyMs}ms`,
                    detail: `测试模型：${res.testedModel}${preview}`,
                })
                toast({ title: "AI 接口连通正常", description: `延迟 ${res.latencyMs}ms` })
            } else if (res.reachable) {
                setProbeBanner({
                    level: res.error ? "warn" : "success",
                    title: `接口可达 · 延迟 ${res.latencyMs}ms`,
                    detail:
                        res.error ||
                        `发现 ${res.modelsCount} 个模型；填写具体模型名称可进一步探测对话响应。`,
                })
                toast({
                    title: res.error ? "接口可达但对话探测未通过" : "接口连通正常",
                    description: res.error || `延迟 ${res.latencyMs}ms`,
                })
            } else {
                setProbeBanner({
                    level: res.corsBlocked ? "warn" : "error",
                    title: res.corsBlocked
                        ? "浏览器直连受 CORS 跨域限制"
                        : `连通性测试失败（${res.latencyMs}ms）`,
                    detail: res.error || `无法连接 ${res.endpoint}`,
                })
                toast({
                    title: "连通性测试未通过",
                    description: res.corsBlocked ? "目标接口未返回 CORS 跨域头，不影响保存后后端调用" : res.error,
                    variant: "destructive",
                })
            }
        } finally {
            setTestingConn(false)
        }
    }

    const currentTypeLabel = useMemo(() => {
        return AI_TYPES.find((item) => item.value === setting.aiSetting.aiType)?.label || setting.aiSetting.aiType
    }, [setting.aiSetting.aiType])

    const filteredModels = useMemo(() => {
        const q = modelSearch.trim().toLowerCase()
        if (!q) return fetchedModels
        return fetchedModels.filter((id) => id.toLowerCase().includes(q))
    }, [fetchedModels, modelSearch])

    if (loading) {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-5">
                {Array.from({ length: 2 }).map((_, index) => (
                    <div key={index} className="surface h-56 animate-pulse p-6">
                        <div className="h-4 w-1/3 rounded bg-muted" />
                        <div className="mt-6 space-y-3">
                            <div className="h-9 w-full rounded bg-muted" />
                            <div className="h-9 w-full rounded bg-muted" />
                            <div className="h-9 w-2/3 rounded bg-muted" />
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-3xl space-y-5"
        >
            <Card className="overflow-hidden">
                <CardHeader className="pb-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/14 text-primary">
                                <Bot className="h-4 w-4" />
                            </div>
                            <div>
                                <CardTitle className="text-base">AI 答题模型</CardTitle>
                                <CardDescription className="text-xs">
                                    账号选择「AI 大模型答题」时使用这套配置
                                </CardDescription>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 text-xs"
                                onClick={handleFetchModels}
                                disabled={fetchingModels || testingConn}
                            >
                                <RefreshCw className={cn("h-3.5 w-3.5", fetchingModels && "animate-spin")} />
                                {fetchingModels ? "抓取中..." : "抓取模型列表"}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="h-8 gap-1.5 text-xs"
                                onClick={handleTestConnectivity}
                                disabled={testingConn || fetchingModels}
                            >
                                {testingConn ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                {testingConn ? "测试中..." : "测试连通性"}
                            </Button>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label>服务商</Label>
                            <Select
                                value={setting.aiSetting.aiType}
                                onValueChange={(value) => {
                                    updateAI({ aiType: value })
                                    setProbeBanner(null)
                                }}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="选择 AI 服务商" />
                                </SelectTrigger>
                                <SelectContent>
                                    {AI_TYPES.map((item) => (
                                        <SelectItem key={item.value} value={item.value}>
                                            {item.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="ai-model">模型名称</Label>
                            <Input
                                id="ai-model"
                                placeholder="例如 qwen-plus、deepseek-chat，或点击右上角抓取"
                                value={setting.aiSetting.model}
                                onChange={(e) => updateAI({ model: e.target.value })}
                            />
                        </div>
                    </div>

                    {setting.aiSetting.aiType === "OTHER" && (
                        <div className="space-y-2">
                            <Label htmlFor="ai-url">接口地址</Label>
                            <Input
                                id="ai-url"
                                placeholder="https://api.example.com/v1（兼容 OpenAI Chat Completions）"
                                value={setting.aiSetting.aiUrl}
                                onChange={(e) => updateAI({ aiUrl: e.target.value })}
                            />
                            <p className="text-xs text-muted-foreground">
                                支持填写 Base URL（如 /v1）或完整 /v1/chat/completions，抓取模型时会自动规范化路径
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="ai-key">API Key</Label>
                        <div className="relative">
                            <Input
                                id="ai-key"
                                type={showApiKey ? "text" : "password"}
                                placeholder="请输入 API Key"
                                value={setting.aiSetting.API_KEY}
                                onChange={(e) => updateAI({ API_KEY: e.target.value })}
                                className="pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowApiKey(!showApiKey)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                                aria-label={showApiKey ? "隐藏密钥" : "显示密钥"}
                            >
                                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                        <p className="text-xs text-muted-foreground">{currentTypeLabel} 的 API Key，仅保存在本地数据库</p>
                    </div>

                    {/* 连通性探测结果条 */}
                    <AnimatePresence initial={false}>
                        {probeBanner && (
                            <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.99 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.99 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                                className={cn(
                                    "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs backdrop-blur-md",
                                    probeBanner.level === "success" &&
                                        "border-emerald-500/35 bg-emerald-500/12 text-foreground",
                                    probeBanner.level === "warn" &&
                                        "border-amber-500/35 bg-amber-500/12 text-foreground",
                                    probeBanner.level === "error" &&
                                        "border-destructive/35 bg-destructive/12 text-foreground",
                                )}
                            >
                                {probeBanner.level === "success" && (
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                )}
                                {probeBanner.level === "warn" && (
                                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                                )}
                                {probeBanner.level === "error" && (
                                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                                )}
                                <div className="min-w-0 flex-1 space-y-0.5">
                                    <p className="font-semibold">{probeBanner.title}</p>
                                    <p className="break-all text-muted-foreground">{probeBanner.detail}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setProbeBanner(null)}
                                    className="rounded-md p-0.5 text-muted-foreground hover:text-foreground"
                                    aria-label="关闭提示"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* 已抓取模型 ID 可搜索毛玻璃选择面板 */}
                    <AnimatePresence initial={false}>
                        {modelsOpen && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                            >
                                <div className="space-y-3 rounded-xl border border-border/80 bg-card/55 p-3.5 backdrop-blur-md">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-xs font-semibold text-foreground">可用模型列表</span>
                                            <Badge variant="secondary" className="font-mono text-[11px]">
                                                {filteredModels.length}
                                                {modelSearch.trim() ? ` / ${fetchedModels.length}` : ""} 个
                                            </Badge>
                                            {modelsEndpoint && (
                                                <span className="max-w-[240px] truncate font-mono text-[11px] text-muted-foreground">
                                                    {modelsEndpoint}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <div className="relative flex-1 sm:w-44">
                                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    value={modelSearch}
                                                    onChange={(e) => setModelSearch(e.target.value)}
                                                    placeholder="筛选模型 ID..."
                                                    className="h-7 pl-8 text-xs"
                                                />
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 px-2 text-xs"
                                                onClick={() => setModelsOpen(false)}
                                            >
                                                收起
                                            </Button>
                                        </div>
                                    </div>

                                    {filteredModels.length > 0 ? (
                                        <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto pr-1">
                                            {filteredModels.map((id) => {
                                                const active = setting.aiSetting.model.trim() === id
                                                return (
                                                    <button
                                                        key={id}
                                                        type="button"
                                                        onClick={() => {
                                                            updateAI({ model: id })
                                                            toast({ title: "已填入模型", description: id })
                                                        }}
                                                        className={cn(
                                                            "rounded-full border px-2.5 py-1 font-mono text-[11.5px] font-medium transition-all duration-200",
                                                            active
                                                                ? "border-transparent bg-primary text-primary-foreground shadow-sm"
                                                                : "border-border/80 bg-card/75 text-foreground hover:-translate-y-0.5 hover:border-primary/60 hover:text-primary",
                                                        )}
                                                    >
                                                        {id}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    ) : (
                                        <p className="py-3 text-center text-xs text-muted-foreground">
                                            {fetchedModels.length ? "未找到匹配的模型 ID" : "接口返回的模型列表为空"}
                                        </p>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </CardContent>
            </Card>

            <Card className="overflow-hidden">
                <CardHeader className="pb-4">
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/14 text-primary">
                            <Database className="h-4 w-4" />
                        </div>
                        <div>
                            <CardTitle className="text-base">外部题库</CardTitle>
                            <CardDescription className="text-xs">账号选择「外置题库答题」时使用</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="space-y-2">
                        <Label htmlFor="external-bank-url">题库服务地址</Label>
                        <Input
                            id="external-bank-url"
                            type="url"
                            placeholder="http://localhost:8083"
                            value={setting.apiQueSetting.url}
                            onChange={(e) => updateBank(e.target.value)}
                        />
                    </div>
                    <p className="text-xs text-muted-foreground">
                        留空表示不使用外置题库；接口规范见 yatori 文档 bank-interface-api。
                    </p>
                </CardContent>
            </Card>

            <div className="glass-panel flex flex-col gap-3 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <p>海旗科技选择「内置标答答题」时不需要 AI 配置。</p>
                    <p>配置保存后对之后启动的任务生效，运行中的任务不受影响。</p>
                </div>
                <Button onClick={handleSave} disabled={saving} className="shrink-0 gap-1.5">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {saving ? "保存中..." : "保存配置"}
                </Button>
            </div>
        </motion.div>
    )
}
