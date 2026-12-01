"use client"

import * as React from "react"
import { ThemeProvider } from "@/components/theme-provider"

export type GlassPreset = "ocean" | "aurora" | "sunset"

export type AppearanceSettings = {
    preset: GlassPreset
    customBg: string
    bgBlur: number
    bgOpacity: number
    customIcon: string
    subtitle: string
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
    preset: "ocean",
    customBg: "",
    bgBlur: 12,
    bgOpacity: 78,
    customIcon: "",
    subtitle: "高性能控制台 · ATRI",
}

const STORAGE_KEY = "yatori.appearance.v1"

type AppearanceContextValue = {
    settings: AppearanceSettings
    hydrated: boolean
    updateSettings: (patch: Partial<AppearanceSettings>) => void
    resetSettings: () => void
}

const AppearanceContext = React.createContext<AppearanceContextValue>({
    settings: DEFAULT_APPEARANCE,
    hydrated: false,
    updateSettings: () => {},
    resetSettings: () => {},
})

function syncDocumentFavicon(iconUrl: string) {
    if (typeof document === "undefined") return
    const existing = document.querySelector<HTMLLinkElement>('link[data-yatori-custom-icon="true"]')
    if (!iconUrl) {
        existing?.remove()
        return
    }
    const link = existing ?? document.createElement("link")
    link.rel = "icon"
    link.href = iconUrl
    link.dataset.yatoriCustomIcon = "true"
    if (!existing) {
        document.head.appendChild(link)
    }
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
    const [settings, setSettings] = React.useState<AppearanceSettings>(DEFAULT_APPEARANCE)
    const [hydrated, setHydrated] = React.useState(false)

    React.useEffect(() => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw) as Partial<AppearanceSettings>
                setSettings({
                    ...DEFAULT_APPEARANCE,
                    ...parsed,
                    preset:
                        parsed.preset === "aurora" || parsed.preset === "sunset" || parsed.preset === "ocean"
                            ? parsed.preset
                            : DEFAULT_APPEARANCE.preset,
                    bgBlur: typeof parsed.bgBlur === "number" ? parsed.bgBlur : DEFAULT_APPEARANCE.bgBlur,
                    bgOpacity: typeof parsed.bgOpacity === "number" ? parsed.bgOpacity : DEFAULT_APPEARANCE.bgOpacity,
                })
            }
        } catch {
            // ignore corrupted storage
        } finally {
            setHydrated(true)
        }
    }, [])

    React.useEffect(() => {
        if (!hydrated) return
        document.documentElement.setAttribute("data-glass-preset", settings.preset)
        syncDocumentFavicon(settings.customIcon)
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
        } catch {
            // ignore quota errors
        }
    }, [settings, hydrated])

    const updateSettings = React.useCallback((patch: Partial<AppearanceSettings>) => {
        setSettings((prev) => ({ ...prev, ...patch }))
    }, [])

    const resetSettings = React.useCallback(() => {
        setSettings(DEFAULT_APPEARANCE)
        try {
            window.localStorage.removeItem(STORAGE_KEY)
        } catch {
            // ignore
        }
    }, [])

    const value = React.useMemo(
        () => ({ settings, hydrated, updateSettings, resetSettings }),
        [settings, hydrated, updateSettings, resetSettings],
    )

    return (
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange={false}>
            <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
        </ThemeProvider>
    )
}

export function useAppearance() {
    return React.useContext(AppearanceContext)
}

/**
 * Downscales a user-selected image file in the browser so it fits cleanly inside localStorage
 * without impacting page load performance.
 */
export function compressImageFile(file: File, maxDimension: number, mimeType: "image/jpeg" | "image/png"): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(new Error("读取图片失败"))
        reader.onload = () => {
            const img = new Image()
            img.onerror = () => reject(new Error("无法解析该图片格式"))
            img.onload = () => {
                const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
                const width = Math.max(1, Math.round(img.width * scale))
                const height = Math.max(1, Math.round(img.height * scale))
                const canvas = document.createElement("canvas")
                canvas.width = width
                canvas.height = height
                const ctx = canvas.getContext("2d")
                if (!ctx) {
                    reject(new Error("浏览器不支持画布压缩"))
                    return
                }
                ctx.drawImage(img, 0, 0, width, height)
                resolve(mimeType === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.86) : canvas.toDataURL("image/png"))
            }
            img.src = String(reader.result || "")
        }
        reader.readAsDataURL(file)
    })
}
