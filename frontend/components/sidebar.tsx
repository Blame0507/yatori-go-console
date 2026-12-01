"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { Users, Bot, X, Sun, Moon, Palette } from "lucide-react"
import { useAppearance } from "@/components/appearance-provider"
import { AppearanceDialog } from "@/components/appearance-dialog"

type SidebarProps = {
    mobileOpen: boolean
    onMobileOpenChange: (open: boolean) => void
    collapsed: boolean
}

const NAV_ITEMS = [
    { href: "/accounts", label: "账号管理", icon: Users },
    { href: "/questions", label: "AI 配置", icon: Bot },
]

export function Sidebar({ mobileOpen, onMobileOpenChange, collapsed }: SidebarProps) {
    const pathname = usePathname()
    const { resolvedTheme, setTheme } = useTheme()
    const { settings, hydrated } = useAppearance()
    const [appearanceOpen, setAppearanceOpen] = useState(false)

    const isDark = hydrated && resolvedTheme === "dark"

    return (
        <>
            {/* 移动端遮罩 */}
            <div
                className={cn(
                    "fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-sm transition-opacity lg:hidden",
                    mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
                )}
                onClick={() => onMobileOpenChange(false)}
                aria-hidden
            />

            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-2xl",
                    "shadow-[0_12px_36px_-10px_rgba(12,65,108,0.16),inset_0_1px_0_rgba(255,255,255,0.45)]",
                    "dark:shadow-[0_20px_46px_-10px_rgba(0,7,18,0.58),inset_0_1px_0_rgba(186,230,253,0.16)]",
                    "transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    "lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:shrink-0 lg:translate-x-0",
                    collapsed ? "lg:w-[76px]" : "lg:w-64",
                    mobileOpen ? "translate-x-0" : "-translate-x-full",
                )}
            >
                {/* 品牌头部 */}
                <div
                    className={cn(
                        "flex h-16 items-center gap-3 border-b border-sidebar-border/80 px-4",
                        collapsed && "lg:justify-center lg:px-0",
                    )}
                >
                    <Link href="/accounts" className="group flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-sky-400 to-cyan-600 text-sm font-bold text-white shadow-md ring-2 ring-white/70 transition-transform duration-300 ease-[cubic-bezier(0.34,1.45,0.64,1)] group-hover:scale-105 group-hover:-rotate-3 dark:ring-sky-300/30">
                            <img
                                src={settings.customIcon || "/web/atri/atri-icon.png"}
                                alt="ATRI"
                                className="h-full w-full object-cover"
                            />
                        </div>
                        {!collapsed && (
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold tracking-tight leading-5 text-sidebar-foreground">
                                    Yatori Studio
                                </p>
                                <p className="flex items-center gap-1.5 truncate text-[11px] leading-4 text-sidebar-foreground/60">
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500/90" />
                                    <span className="truncate">{settings.subtitle || "高性能控制台 · ATRI"}</span>
                                </p>
                            </div>
                        )}
                    </Link>

                    <button
                        onClick={() => onMobileOpenChange(false)}
                        className="ml-auto rounded-lg p-1.5 text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent lg:hidden"
                        aria-label="关闭菜单"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* 导航列表（带弹性滑动玻璃胶囊） */}
                <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
                    {!collapsed && (
                        <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
                            导航
                        </p>
                    )}
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon
                        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => onMobileOpenChange(false)}
                                title={collapsed ? item.label : undefined}
                                className={cn(
                                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200",
                                    collapsed && "lg:justify-center lg:px-0",
                                    isActive
                                        ? "font-semibold text-sidebar-accent-foreground"
                                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent/55 hover:text-sidebar-foreground",
                                )}
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="yatori-sidebar-active-pill"
                                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                                        className="absolute inset-0 -z-10 rounded-xl border border-white/75 bg-sidebar-accent shadow-[0_6px_20px_-6px_rgba(15,143,212,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-sky-300/20 dark:shadow-[0_8px_22px_-6px_rgba(0,7,18,0.5),inset_0_1px_0_rgba(186,230,253,0.2)]"
                                    />
                                )}
                                <Icon className={cn("h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105", isActive && "text-sidebar-primary")} />
                                {!collapsed && <span className="truncate">{item.label}</span>}
                            </Link>
                        )
                    })}
                </nav>

                {/* 底部状态与主题外观控制 */}
                <div className={cn("space-y-2 border-t border-sidebar-border/80 p-3", collapsed && "lg:px-2")}>
                    {collapsed ? (
                        <div className="hidden flex-col items-center gap-2 lg:flex">
                            <button
                                type="button"
                                onClick={() => setTheme(isDark ? "light" : "dark")}
                                title={isDark ? "切换浅色玻璃" : "切换深色极光"}
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-sidebar-border/80 bg-sidebar-accent/55 text-sidebar-foreground/80 transition-all hover:scale-105 hover:bg-sidebar-accent"
                            >
                                {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                            </button>
                            <button
                                type="button"
                                onClick={() => setAppearanceOpen(true)}
                                title="个性化毛玻璃外观"
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-sidebar-border/80 bg-sidebar-accent/55 text-sidebar-foreground/80 transition-all hover:scale-105 hover:bg-sidebar-accent"
                            >
                                <Palette className="h-4 w-4" />
                            </button>
                            <span className="mt-1 h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.22)]" />
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setTheme(isDark ? "light" : "dark")}
                                    className="flex h-8 items-center justify-center gap-1.5 rounded-xl border border-sidebar-border/80 bg-sidebar-accent/50 px-2.5 text-xs font-medium text-sidebar-foreground/80 transition-all duration-200 hover:-translate-y-0.5 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                                    title="切换夏日碧海 / 深海星夜主题"
                                >
                                    {isDark ? <Moon className="h-3.5 w-3.5 text-sky-400" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
                                    <span>{isDark ? "深海星夜" : "夏日碧海"}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAppearanceOpen(true)}
                                    className="flex h-8 items-center justify-center gap-1.5 rounded-xl border border-sidebar-border/80 bg-sidebar-accent/50 px-2.5 text-xs font-medium text-sidebar-foreground/80 transition-all duration-200 hover:-translate-y-0.5 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                                    title="自定义背景壁纸、图标与配色"
                                >
                                    <Palette className="h-3.5 w-3.5 text-primary" />
                                    <span>外观</span>
                                </button>
                            </div>

                            <div className="flex items-center gap-2 rounded-xl border border-sidebar-border/70 bg-sidebar-accent/45 px-3 py-2">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.22)]" />
                                <span className="text-[11px] font-medium text-sidebar-foreground/75">服务运行中</span>
                                <span className="ml-auto text-[11px] font-mono text-sidebar-foreground/45">v3.0</span>
                            </div>
                        </>
                    )}
                </div>
            </aside>

            <AppearanceDialog open={appearanceOpen} onOpenChange={setAppearanceOpen} />
        </>
    )
}
