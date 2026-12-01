"use client"

import { useAppearance } from "@/components/appearance-provider"

export function GlassBackdrop() {
    const { settings } = useAppearance()
    const hasCustomBg = Boolean(settings.customBg.trim())

    return (
        <div className="glass-backdrop" aria-hidden="true">
            {hasCustomBg ? (
                <div
                    className="glass-backdrop-photo"
                    style={{
                        backgroundImage: `url("${settings.customBg.replace(/"/g, '\\"')}")`,
                        filter: `blur(${settings.bgBlur}px) saturate(1.15)`,
                        opacity: Math.max(0.15, Math.min(1, settings.bgOpacity / 100)),
                    }}
                />
            ) : (
                <>
                    <div
                        className="glass-backdrop-photo atri-bg-light"
                        style={{ filter: `blur(${settings.bgBlur}px) saturate(1.16)` }}
                    />
                    <div
                        className="glass-backdrop-photo atri-bg-dark"
                        style={{ filter: `blur(${settings.bgBlur}px) saturate(1.16)` }}
                    />
                </>
            )}
            <div className="glass-backdrop-scrim" />
            <div className="glass-orb glass-orb-1" />
            <div className="glass-orb glass-orb-2" />
            <div className="glass-orb glass-orb-3" />
            <div className="glass-orb glass-orb-4" />
            <div className="glass-noise" />
        </div>
    )
}
