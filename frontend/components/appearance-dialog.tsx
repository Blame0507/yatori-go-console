"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Image as ImageIcon, Monitor, Moon, Palette, RotateCcw, Sparkles, Sun, Trash2, Upload } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { toast } from "@/components/ui/use-toast"
import {
    compressImageFile,
    useAppearance,
    type GlassPreset,
} from "@/components/appearance-provider"
import { cn } from "@/lib/utils"

type AppearanceDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
}

const PRESETS: Array<{
    id: GlassPreset
    name: string
    desc: string
    swatches: [string, string, string]
}> = [
    {
        id: "ocean",
        name: "碧海晴空",
        desc: "清澈海蓝与珊瑚点缀",
        swatches: ["#0f8fd4", "#22c1d6", "#e64c5f"],
    },
    {
        id: "aurora",
        name: "晨雾极光",
        desc: "靛青与柔和淡紫光晕",
        swatches: ["#4f6ef7", "#8b5cf6", "#14b8a6"],
    },
    {
        id: "sunset",
        name: "海边晚霞",
        desc: "暖橘绯红与暮色柔光",
        swatches: ["#f97316", "#ec4899", "#8b5cf6"],
    },
]

const THEME_MODES = [
    { value: "light", label: "夏日碧海", icon: Sun },
    { value: "dark", label: "深海星夜", icon: Moon },
    { value: "system", label: "跟随系统", icon: Monitor },
] as const

export function AppearanceDialog({ open, onOpenChange }: AppearanceDialogProps) {
    const { theme, setTheme } = useTheme()
    const { settings, updateSettings, resetSettings } = useAppearance()
    const bgFileRef = React.useRef<HTMLInputElement>(null)
    const iconFileRef = React.useRef<HTMLInputElement>(null)

    const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ""
        if (!file) return
        try {
            const dataUrl = await compressImageFile(file, 1600, "image/jpeg")
            updateSettings({ customBg: dataUrl })
            toast({ title: "壁纸已更新", description: "自定义背景仅保存在本地浏览器中" })
        } catch (err) {
            toast({
                title: "壁纸加载失败",
                description: err instanceof Error ? err.message : "请选择有效的图片文件",
                variant: "destructive",
            })
        }
    }

    const handleUploadIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ""
        if (!file) return
        try {
            const dataUrl = await compressImageFile(file, 256, "image/png")
            updateSettings({ customIcon: dataUrl })
            toast({ title: "图标已更新", description: "侧栏 Logo 与浏览器标签图标已同步替换" })
        } catch (err) {
            toast({
                title: "图标加载失败",
                description: err instanceof Error ? err.message : "请选择有效的图片文件",
                variant: "destructive",
            })
        }
    }

    const handleReset = () => {
        resetSettings()
        setTheme("light")
        toast({ title: "已恢复默认外观", description: "已重置为默认毛玻璃主题" })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Palette className="h-4 w-4 text-primary" />
                        个性化毛玻璃外观
                    </DialogTitle>
                    <DialogDescription>
                        自由切换明暗毛玻璃风格、色彩氛围，并支持上传本地自定义壁纸与图标（仅存本地，不影响后端配置）。
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5 py-1">
                    {/* 明暗模式 */}
                    <div className="space-y-2">
                        <Label className="text-xs font-semibold text-muted-foreground">主题模式</Label>
                        <div className="grid grid-cols-3 gap-2">
                            {THEME_MODES.map((mode) => {
                                const Icon = mode.icon
                                const active = (theme ?? "light") === mode.value
                                return (
                                    <button
                                        key={mode.value}
                                        type="button"
                                        onClick={() => setTheme(mode.value)}
                                        className={cn(
                                            "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all duration-200",
                                            active
                                                ? "border-primary bg-primary/12 text-primary shadow-sm"
                                                : "border-border/70 bg-card/50 text-muted-foreground hover:bg-card/80 hover:text-foreground",
                                        )}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        <span>{mode.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* 色彩氛围预设 */}
                    <div className="space-y-2">
                        <Label className="text-xs font-semibold text-muted-foreground">极光色彩氛围</Label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {PRESETS.map((preset) => {
                                const active = settings.preset === preset.id
                                return (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => updateSettings({ preset: preset.id })}
                                        className={cn(
                                            "flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all duration-200",
                                            active
                                                ? "border-primary bg-primary/10 shadow-sm"
                                                : "border-border/70 bg-card/50 hover:bg-card/80",
                                        )}
                                    >
                                        <div className="flex items-center gap-1.5">
                                            {preset.swatches.map((color) => (
                                                <span
                                                    key={color}
                                                    className="h-3 w-3 rounded-full ring-1 ring-white/60"
                                                    style={{ backgroundColor: color }}
                                                />
                                            ))}
                                        </div>
                                        <span className="text-xs font-semibold text-foreground">{preset.name}</span>
                                        <span className="text-[11px] text-muted-foreground">{preset.desc}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* 自定义图标 & 副标题 */}
                    <div className="space-y-3 rounded-xl border border-border/70 bg-card/45 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <Label className="flex items-center gap-1.5 text-xs font-semibold">
                                <Sparkles className="h-3.5 w-3.5 text-primary" />
                                自定义应用图标与标语
                            </Label>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 gap-1 px-2.5 text-xs"
                                    onClick={() => iconFileRef.current?.click()}
                                >
                                    <Upload className="h-3 w-3" />
                                    上传图标
                                </Button>
                                {settings.customIcon && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                        onClick={() => updateSettings({ customIcon: "" })}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                )}
                                <input
                                    ref={iconFileRef}
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={handleUploadIcon}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-primary/15 text-sm font-bold text-primary shadow-sm">
                                <img
                                    src={settings.customIcon || "/web/atri/atri-icon.png"}
                                    alt="图标预览"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                                <Input
                                    value={settings.customIcon.startsWith("data:") ? "" : settings.customIcon}
                                    onChange={(e) => updateSettings({ customIcon: e.target.value })}
                                    placeholder={
                                        settings.customIcon.startsWith("data:")
                                            ? "已使用本地上传图标"
                                            : "或粘贴图标图片 URL..."
                                    }
                                    className="h-8 text-xs"
                                />
                                <Input
                                    value={settings.subtitle}
                                    onChange={(e) => updateSettings({ subtitle: e.target.value })}
                                    placeholder="侧栏副标题（如：刷课控制台）"
                                    className="h-8 text-xs"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 自定义毛玻璃壁纸 */}
                    <div className="space-y-3 rounded-xl border border-border/70 bg-card/45 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <Label className="flex items-center gap-1.5 text-xs font-semibold">
                                <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                自定义毛玻璃背景壁纸
                            </Label>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 gap-1 px-2.5 text-xs"
                                    onClick={() => bgFileRef.current?.click()}
                                >
                                    <Upload className="h-3 w-3" />
                                    选择本地壁纸
                                </Button>
                                {settings.customBg && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                        onClick={() => updateSettings({ customBg: "" })}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                )}
                                <input
                                    ref={bgFileRef}
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={handleUploadBg}
                                />
                            </div>
                        </div>

                        <Input
                            value={settings.customBg.startsWith("data:") ? "" : settings.customBg}
                            onChange={(e) => updateSettings({ customBg: e.target.value })}
                            placeholder={
                                settings.customBg.startsWith("data:")
                                    ? "已应用本地上传壁纸（可再次上传替换或点击右侧移除）"
                                    : "留空使用内置动态极光，或粘贴壁纸图片 URL..."
                            }
                            className="h-8 text-xs"
                        />

                        {settings.customBg && (
                            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] text-muted-foreground">
                                        <span>背景模糊度</span>
                                        <span className="font-mono">{settings.bgBlur}px</span>
                                    </div>
                                    <Slider
                                        value={[settings.bgBlur]}
                                        min={0}
                                        max={28}
                                        step={1}
                                        onValueChange={([v]) => updateSettings({ bgBlur: v })}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] text-muted-foreground">
                                        <span>壁纸透出浓度</span>
                                        <span className="font-mono">{settings.bgOpacity}%</span>
                                    </div>
                                    <Slider
                                        value={[settings.bgOpacity]}
                                        min={20}
                                        max={95}
                                        step={1}
                                        onValueChange={([v]) => updateSettings({ bgOpacity: v })}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter className="flex-row items-center justify-between sm:justify-between">
                    <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={handleReset}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        恢复默认
                    </Button>
                    <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
                        完成
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
