// 分鏡計算：把文字切成場景、分配時間與鏡頭。純函式，不碰瀏覽器 API，方便測試。
import type { VideoSettings } from '@/types/video'

export interface Scene {
    text: string
    start: number // 秒
    end: number
    imageIndex: number | null // 參考圖片的索引；沒有圖片時為 null
}

export interface Palette {
    sky: [string, string]
    layers: [string, string, string]
    accent: string
    text: string
    panel: string
}

export interface Camera {
    scale: number
    x: number // 佔畫面寬度的比例
    y: number
}

const MIN_SCENE_SECONDS = 2
const LONG_SCENE_SECONDS = 6
const MAX_CHARS = 36
const HAS_TEXT = new RegExp('[\\p{L}\\p{N}]', 'u')
export const FADE_SECONDS = 0.4

const RESOLUTIONS: Record<VideoSettings['resolution'], number> = { '1080p': 1080, '2K': 1440 }

export function frameSize(settings: Pick<VideoSettings, 'aspectRatio' | 'resolution'>): { width: number; height: number } {
    const short = RESOLUTIONS[settings.resolution]
    const long = Math.round((short * 16) / 9)
    if (settings.aspectRatio === '9:16') return { width: short, height: long }
    if (settings.aspectRatio === '1:1') return { width: short, height: short }
    return { width: long, height: short }
}

// 依標點切句；太長的句子再依逗號切，仍太長就硬切
export function splitText(text: string): string[] {
    // 英文句點後面要有空白才算句尾，3.5 這種數字不會被切開
    const sentences = text.split(/\n+|(?<=[。！？!?；;])|(?<=\.)(?=\s)/)
    return sentences.flatMap((s) => splitLong(s.trim())).filter((s) => HAS_TEXT.test(s))
}

function splitLong(sentence: string): string[] {
    if (textWidth(sentence) <= MAX_CHARS) return [sentence]
    const words = sentence.match(/[^，、,\s]+[，、,]*\s*/g) ?? [sentence]
    const parts: string[] = []
    for (const word of words) {
        const last = parts[parts.length - 1]
        if (last !== undefined && textWidth(last + word) <= MAX_CHARS) {
            parts[parts.length - 1] = last + word
            continue
        }
        const chars = Array.from(word)
        while (textWidth(chars.join('')) > MAX_CHARS) parts.push(chars.splice(0, MAX_CHARS).join(''))
        parts.push(chars.join(''))
    }
    return parts.map((p) => p.trim())
}

// 中日韓文字算 1，拉丁字母算 0.5
export function textWidth(text: string): number {
    return Array.from(text).reduce((sum, ch) => sum + (ch.charCodeAt(0) < 0x2e80 ? 0.5 : 1), 0)
}

export function buildScenes(text: string, duration: number, imageCount = 0): Scene[] {
    let parts = splitText(text)
    if (parts.length === 0) return []
    // 一個畫面停太久會很悶；句子不夠多時，連逗號也當作換場景的地方
    if (duration / parts.length > LONG_SCENE_SECONDS) {
        parts = parts.flatMap((part) => {
            const clauses = part.split(/(?<=[，,、])/).map((c) => c.trim()).filter(Boolean)
            return clauses.every((c) => textWidth(c) >= 4) ? clauses : [part]
        })
    }
    const limit = Math.max(1, Math.floor(duration / MIN_SCENE_SECONDS))
    // 場景比時間放得下的還多時，把最短的相鄰兩段併在一起，不丟掉任何文字
    while (parts.length > limit) {
        let best = 0
        for (let i = 1; i < parts.length - 1; i++) {
            if (textWidth(parts[i] + parts[i + 1]) < textWidth(parts[best] + parts[best + 1])) best = i
        }
        parts = [...parts.slice(0, best), `${parts[best]} ${parts[best + 1]}`, ...parts.slice(best + 2)]
    }

    // 每個場景先拿到最短時間，剩下的依文字長度分配
    const weights = parts.map(textWidth)
    const total = weights.reduce((a, b) => a + b, 0)
    const spare = Math.max(0, duration - parts.length * MIN_SCENE_SECONDS)
    const base = Math.min(MIN_SCENE_SECONDS, duration / parts.length)
    let cursor = 0
    return parts.map((part, i) => {
        const start = cursor
        cursor = i === parts.length - 1 ? duration : cursor + base + (spare * weights[i]) / total
        return { text: part, start, end: cursor, imageIndex: imageCount > 0 ? i % imageCount : null }
    })
}

export function sceneAt(scenes: Scene[], time: number): number {
    const index = scenes.findIndex((s) => time < s.end)
    return index === -1 ? scenes.length - 1 : index
}

// 場景開頭與結尾淡入淡出；整支影片的最前面不淡入，縮圖與第一格才不會是黑的
export function sceneOpacity(scene: Scene, time: number, isFirst: boolean): number {
    const fadeIn = isFirst ? 1 : (time - scene.start) / FADE_SECONDS
    const fadeOut = (scene.end - time) / FADE_SECONDS
    return Math.max(0, Math.min(1, fadeIn, fadeOut))
}

export function cameraAt(settings: Pick<VideoSettings, 'cameraMovement' | 'composition'>, progress: number): Camera {
    const p = Math.max(0, Math.min(1, progress))
    const zoom = { 'wide-shot': 1, 'medium-shot': 1.08, 'close-up': 1.25 }[settings.composition]
    switch (settings.cameraMovement) {
        case 'pan-left': return { scale: zoom * 1.12, x: 0.05 - 0.1 * p, y: 0 }
        case 'pan-right': return { scale: zoom * 1.12, x: -0.05 + 0.1 * p, y: 0 }
        case 'zoom-in': return { scale: zoom * (1 + 0.2 * p), x: 0, y: 0 }
        case 'zoom-out': return { scale: zoom * (1.2 - 0.2 * p), x: 0, y: 0 }
        // 廣角：不管構圖怎麼選，都慢慢退到看得見整個場景
        case 'wide-angle': return { scale: 1.1 - 0.1 * p, x: 0, y: 0 }
        case 'close-up': return { scale: zoom * 1.35, x: 0, y: -0.04 * p }
        default: return { scale: zoom, x: 0, y: 0 }
    }
}

const STYLES: Record<VideoSettings['visualStyle'], { hue: number; spread: number; saturation: number }> = {
    'cartoon': { hue: 200, spread: 90, saturation: 75 },
    'realistic': { hue: 210, spread: 25, saturation: 40 },
    'oil-painting': { hue: 30, spread: 60, saturation: 55 },
    'ink-wash': { hue: 210, spread: 0, saturation: 5 },
    '3d-animation': { hue: 265, spread: 60, saturation: 65 },
    'futuristic': { hue: 190, spread: 120, saturation: 85 },
    'vintage': { hue: 35, spread: 15, saturation: 30 },
}

const MOODS: Record<VideoSettings['colorMood'], { hue: number; saturation: number; light: number }> = {
    bright: { hue: 0, saturation: 1, light: 68 },
    warm: { hue: -170, saturation: 1, light: 60 },
    vibrant: { hue: 0, saturation: 1.3, light: 55 },
    soft: { hue: 0, saturation: 0.6, light: 76 },
    dark: { hue: 0, saturation: 0.8, light: 26 },
}

export function paletteFor(settings: Pick<VideoSettings, 'visualStyle' | 'colorMood'>, sceneIndex: number): Palette {
    const style = STYLES[settings.visualStyle]
    const mood = MOODS[settings.colorMood]
    const hue = style.hue + mood.hue + sceneIndex * (style.spread / 3)
    const sat = Math.min(100, style.saturation * mood.saturation)
    const color = (h: number, l: number) => `hsl(${(((hue + h) % 360) + 360) % 360}, ${sat}%, ${Math.max(4, Math.min(94, l))}%)`
    return {
        sky: [color(0, mood.light + 12), color(style.spread / 2, mood.light - 6)],
        layers: [color(style.spread, mood.light - 14), color(style.spread, mood.light - 24), color(style.spread, mood.light - 36)],
        accent: color(style.spread + 150, mood.light + 6),
        text: '#ffffff',
        panel: 'rgba(0, 0, 0, 0.55)',
    }
}

export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number): string[] {
    // 英文以單字為單位換行，中日韓可以在任何字之間換行
    const tokens = text.match(/[^\s\u2e80-\uffff]+\s*|[\u2e80-\uffff]\s*|\s+/g) ?? []
    const lines: string[] = []
    let line = ''
    for (const token of tokens) {
        if (line && measure((line + token).trimEnd()) > maxWidth) {
            // 標點不放在行首
            if (/^[，。、！？；：」』）]/.test(token)) {
                lines.push((line + token).trimEnd())
                line = ''
                continue
            }
            lines.push(line.trimEnd())
            line = ''
        }
        line += token
        while (measure(line.trimEnd()) > maxWidth && Array.from(line).length > 1) {
            const chars = Array.from(line)
            let take = chars.length - 1
            while (take > 1 && measure(chars.slice(0, take).join('')) > maxWidth) take--
            lines.push(chars.slice(0, take).join(''))
            line = chars.slice(take).join('')
        }
    }
    if (line.trim()) lines.push(line.trimEnd())
    return lines
}

export function projectName(description: string): string {
    const first = description.trim().split(/[\n。！？!?]/)[0].trim()
    const chars = Array.from(first)
    return chars.length > 20 ? `${chars.slice(0, 20).join('')}…` : first || '未命名影片'
}

export function downloadName(name: string, mimeType = 'video/mp4'): string {
    const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim() || 'video'
    return `${safe}.${mimeType.includes('webm') ? 'webm' : 'mp4'}`
}
