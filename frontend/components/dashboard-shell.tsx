"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Menu } from "lucide-react"
import { Sidebar } from "@/components/sidebar"
import { Button } from "@/components/ui/button"
import { useAppearance } from "@/components/appearance-provider"
import { cn } from "@/lib/utils"

export function DashboardShell({ children }: { children: React.ReactNode }) {
    const [mobileOpen, setMobileOpen] = useState(false)
    const [collapsed, setCollapsed] = useState(false)
    const { settings } = useAppearance()

    return (
        <div className="min-h-screen bg-transparent">
            {/* 移动端毛玻璃顶栏 */}
            <div className="glass-header sticky top-0 z-40 flex h-14 items-center gap-3 px-4 lg:hidden">
                <Button
                    variant="ghost"
                    size="icon"
                    className="-ml-1 h-9 w-9"
                    onClick={() => setMobileOpen(true)}
                    aria-label="打开菜单"
                >
                    <Menu className="h-5 w-5" />
                </Button>
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-sky-400 to-cyan-600 text-sm font-bold text-white shadow-sm">
                        <img
                            src={settings.customIcon || "/web/atri/atri-icon.png"}
                            alt="ATRI"
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <span className="text-sm font-semibold text-foreground">Yatori Studio</span>
                </div>
                <span className="ml-auto text-xs text-muted-foreground">{settings.subtitle || "高性能控制台 · ATRI"}</span>
            </div>

            <div className="flex min-h-[calc(100vh-3.5rem)] lg:min-h-screen">
                <Sidebar mobileOpen={mobileOpen} onMobileOpenChange={setMobileOpen} collapsed={collapsed} />

                {/* 折叠按钮：固定在侧栏右侧的分界线上 */}
                <button
                    type="button"
                    onClick={() => setCollapsed((value) => !value)}
                    aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
                    className={cn(
                        "glass-panel-strong fixed top-6 z-40 hidden h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full",
                        "text-muted-foreground transition-[left,color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        "hover:scale-110 hover:border-primary/50 hover:text-primary lg:flex",
                        collapsed ? "left-[76px]" : "left-64",
                    )}
                >
                    {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </button>

                <main className="min-w-0 flex-1">{children}</main>
            </div>
        </div>
    )
}
