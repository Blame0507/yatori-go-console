"use client"

import { motion } from "framer-motion"
import { useAppearance } from "@/components/appearance-provider"

type AtriHeroBannerProps = {
    runningCount: number
    totalCount: number
}

export function AtriHeroBanner({ runningCount, totalCount }: AtriHeroBannerProps) {
    const { settings } = useAppearance()
    const avatarSrc = settings.customIcon || "/web/atri/atri-icon.png"
    const isRunning = runningCount > 0

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="atri-hero glass-panel"
        >
            <div className="atri-hero-art" aria-hidden="true">
                <div className="hero-img hero-img-light" />
                <div className="hero-img hero-img-dark" />
            </div>

            <div className="atri-hero-content">
                <div className="atri-hero-badge">
                    <img src={avatarSrc} alt="ATRI" className="hero-mini-avatar" />
                    <span>ATRI · 高性能自动化引擎</span>
                </div>
                <h2 className="atri-hero-title">
                    {isRunning
                        ? `「高性能运转中！」正在推进 ${runningCount} 个账号任务`
                        : "「我是高性能的嘛！」一切已准备就绪"}
                </h2>
                <p className="atri-hero-desc">
                    {totalCount > 0
                        ? `已托管 ${totalCount} 个学习账号，点击下方卡片即可选课、配置刷课策略与查看实时日志。`
                        : "无需手写繁琐配置，添加学习账号即可一键启动刷课、自动答题与进度追踪。"}
                </p>
            </div>
        </motion.div>
    )
}
