import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "@/components/ui/toaster"
import { AppearanceProvider } from "@/components/appearance-provider"
import { GlassBackdrop } from "@/components/glass-backdrop"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
    title: "Yatori Studio · 亚托莉课程管理系统",
    description: "多平台课程自动学习与答题管理",
    icons: {
        icon: [
            {
                url: "/web/atri/favicon.png",
                type: "image/png",
            },
        ],
        apple: "/web/atri/atri-icon.png",
    },
}

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang="zh-CN" suppressHydrationWarning>
            <body className="font-sans antialiased">
                <AppearanceProvider>
                    <GlassBackdrop />
                    <div className="relative z-10 min-h-screen">{children}</div>
                    <Toaster />
                </AppearanceProvider>
                <Analytics />
            </body>
        </html>
    )
}
