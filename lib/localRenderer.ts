// 在瀏覽器裡把分鏡做成影片：Canvas 逐格畫圖、Web Audio 配樂，用 WebCodecs 編碼後存成 WebM。
// 逐格編碼而不是即時錄影，電腦再慢也不會掉格或少一段。
import type { VideoSettings } from '@/types/video'
import { buildScenes, cameraAt, frameSize, Palette, paletteFor, Scene, sceneAt, sceneOpacity, wrapLines } from '@/lib/storyboard'
import { renderSoundtrack } from '@/lib/localMusic'
import { muxWebm, Packet, WebmInfo } from '@/lib/webm'

const FPS = 30
const SAMPLE_RATE = 48000
const KEYFRAME_SECONDS = 2
const MAX_QUEUE = 4 // 編碼器排隊的格數上限，避免記憶體被未壓縮的畫面塞滿

export interface RenderResult {
    blob: Blob
    thumbnail: string
}

export class RenderCancelled extends Error {}

export async function renderLocalVideo(
    description: string,
    settings: VideoSettings,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
): Promise<RenderResult> {
    if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
        throw new Error('這個瀏覽器不能製作影片，請改用新版的 Chrome、Edge 或 Firefox')
    }
    const script = (settings.narration.enabled && settings.narration.content?.trim()) || description
    const images = await loadImages(settings.referenceImages ?? [])
    try {
        const scenes = buildScenes(script, settings.duration, images.length)
        if (scenes.length === 0) throw new Error('描述裡沒有可以放進影片的文字')

        const canvas = document.createElement('canvas')
        Object.assign(canvas, frameSize(settings))
        // 每一格都要交給編碼器讀取，畫在記憶體裡比放在顯示卡再讀回來快得多
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        const draw = (time: number) => drawFrame(ctx, scenes, images, settings, time)
        draw(0)
        const thumbnail = makeThumbnail(canvas)

        const packets: Packet[] = []
        const opusHead = await encodeAudio(await renderSoundtrack(settings, SAMPLE_RATE), packets, signal)
        const videoCodec = await encodeVideo(canvas, draw, settings, packets, onProgress, signal)
        const blob = muxWebm(packets, {
            width: canvas.width, height: canvas.height, videoCodec,
            sampleRate: SAMPLE_RATE, channels: 2, opusHead, duration: settings.duration * 1000,
        })
        return { blob, thumbnail }
    } finally {
        images.forEach((image) => image.close())
    }
}

function toPacket(track: 1 | 2, chunk: EncodedVideoChunk | EncodedAudioChunk): Packet {
    const data = new Uint8Array(chunk.byteLength)
    chunk.copyTo(data)
    return { track, time: chunk.timestamp / 1000, key: chunk.type === 'key', data }
}

async function encodeVideo(
    canvas: HTMLCanvasElement, draw: (time: number) => void, settings: VideoSettings,
    packets: Packet[], onProgress: (percent: number) => void, signal: AbortSignal,
): Promise<WebmInfo['videoCodec']> {
    const bitrate = (settings.quality === 'high' ? 10 : 5) * 1_000_000 * (settings.resolution === '2K' ? 1.6 : 1)
    const base = { width: canvas.width, height: canvas.height, bitrate, framerate: FPS, latencyMode: 'realtime' as const }
    const codecs: [WebmInfo['videoCodec'], string][] = [['V_VP9', 'vp09.00.50.08'], ['V_VP8', 'vp8']]
    let chosen: [WebmInfo['videoCodec'], VideoEncoderConfig] | undefined
    for (const [name, codec] of codecs) {
        const config = { ...base, codec }
        if (!chosen && (await VideoEncoder.isConfigSupported(config)).supported) chosen = [name, config]
    }
    if (!chosen) throw new Error('這個瀏覽器不能編碼這種尺寸的影片，請改用 1080p 或換一個瀏覽器')

    let failure: Error | null = null
    const encoder = new VideoEncoder({
        output: (chunk) => packets.push(toPacket(1, chunk)),
        error: (error) => { failure = error },
    })
    encoder.configure(chosen[1])
    try {
        const total = Math.round(settings.duration * FPS)
        for (let i = 0; i < total; i++) {
            draw(i / FPS)
            const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1_000_000) / FPS), duration: Math.round(1_000_000 / FPS) })
            encoder.encode(frame, { keyFrame: i % (KEYFRAME_SECONDS * FPS) === 0 })
            frame.close()
            // 讓出主執行緒，進度與取消按鈕才有反應
            do {
                await nextTick()
                if (signal.aborted) throw new RenderCancelled()
                if (failure) throw failure
            } while (encoder.encodeQueueSize > MAX_QUEUE)
            onProgress(Math.floor(((i + 1) / total) * 99))
        }
        await encoder.flush()
        if (failure) throw failure
        onProgress(100)
        return chosen[0]
    } finally {
        if (encoder.state !== 'closed') encoder.close()
    }
}

// setTimeout 在背景分頁會被放慢到每秒一次，MessageChannel 不會
function nextTick(): Promise<void> {
    return new Promise((resolve) => {
        const { port1, port2 } = new MessageChannel()
        port1.onmessage = () => {
            port1.close()
            resolve()
        }
        port2.postMessage(null)
    })
}

async function encodeAudio(buffer: AudioBuffer, packets: Packet[], signal: AbortSignal): Promise<Uint8Array> {
    let failure: Error | null = null
    let opusHead: Uint8Array | null = null
    const encoder = new AudioEncoder({
        output: (chunk, metadata) => {
            const description = metadata?.decoderConfig?.description
            if (description) {
                opusHead = ArrayBuffer.isView(description)
                    ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
                    : new Uint8Array(description)
            }
            packets.push(toPacket(2, chunk))
        },
        error: (error) => { failure = error },
    })
    encoder.configure({ codec: 'opus', sampleRate: SAMPLE_RATE, numberOfChannels: 2, bitrate: 160_000 })
    try {
        const size = SAMPLE_RATE
        for (let offset = 0; offset < buffer.length; offset += size) {
            const frames = Math.min(size, buffer.length - offset)
            const planar = new Float32Array(frames * 2)
            for (let c = 0; c < 2; c++) planar.set(buffer.getChannelData(c).subarray(offset, offset + frames), c * frames)
            const data = new AudioData({
                format: 'f32-planar', sampleRate: SAMPLE_RATE, numberOfFrames: frames, numberOfChannels: 2,
                timestamp: Math.round((offset * 1_000_000) / SAMPLE_RATE), data: planar,
            })
            encoder.encode(data)
            data.close()
        }
        await encoder.flush()
        if (failure) throw failure
        if (signal.aborted) throw new RenderCancelled()
        return opusHead ?? defaultOpusHead()
    } finally {
        if (encoder.state !== 'closed') encoder.close()
    }
}

// 有些瀏覽器不提供 OpusHead，照規格（RFC 7845）自己組一份
function defaultOpusHead(): Uint8Array {
    const head = new Uint8Array(19)
    head.set(new TextEncoder().encode('OpusHead'))
    const view = new DataView(head.buffer)
    head[8] = 1
    head[9] = 2
    view.setUint16(10, 312, true)
    view.setUint32(12, SAMPLE_RATE, true)
    return head
}

async function loadImages(files: File[]): Promise<ImageBitmap[]> {
    return Promise.all(files.map((file) =>
        createImageBitmap(file).catch(() => { throw new Error(`讀不到圖片「${file.name}」，請換成 JPG、PNG 或 WebP`) })))
}

function makeThumbnail(canvas: HTMLCanvasElement): string {
    const small = document.createElement('canvas')
    small.width = 480
    small.height = Math.round((480 * canvas.height) / canvas.width)
    small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height)
    return small.toDataURL('image/jpeg', 0.8)
}

function drawFrame(ctx: CanvasRenderingContext2D, scenes: Scene[], images: ImageBitmap[], settings: VideoSettings, time: number) {
    const { width, height } = ctx.canvas
    const index = sceneAt(scenes, time)
    const scene = scenes[index]
    const progress = (time - scene.start) / (scene.end - scene.start)
    const camera = cameraAt(settings, progress)
    const palette = paletteFor(settings, index)

    ctx.globalAlpha = 1
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = sceneOpacity(scene, time, index === 0)

    ctx.save()
    ctx.translate(width * (0.5 + camera.x), height * (0.5 + camera.y))
    ctx.scale(camera.scale, camera.scale)
    ctx.translate(-width / 2, -height / 2)
    if (scene.imageIndex !== null) drawCover(ctx, images[scene.imageIndex])
    else drawScenery(ctx, palette, settings.visualStyle, index, time)
    ctx.restore()

    drawOverlay(ctx, settings.visualStyle, time)
    drawCaption(ctx, scene.text.replace(/[，,、]$/, ''), palette, progress * (scene.end - scene.start))
    ctx.globalAlpha = 1
}

function drawCover(ctx: CanvasRenderingContext2D, image: ImageBitmap) {
    const { width, height } = ctx.canvas
    const scale = Math.max(width / image.width, height / image.height)
    ctx.drawImage(image, (width - image.width * scale) / 2, (height - image.height * scale) / 2, image.width * scale, image.height * scale)
}

// 每個場景用固定的亂數種子，同一場景的每一格形狀才會一致
function randomFrom(seed: number): () => number {
    let state = (seed + 1) * 2654435761 % 4294967296
    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296
        return state / 4294967296
    }
}

function drawScenery(ctx: CanvasRenderingContext2D, palette: Palette, style: VideoSettings['visualStyle'], index: number, time: number) {
    const { width, height } = ctx.canvas
    const random = randomFrom(index)
    // 鏡頭會平移與縮放，畫到畫面外一點才不會露出黑邊
    const left = -width * 0.2
    const right = width * 1.2
    const sky = ctx.createLinearGradient(0, 0, 0, height)
    sky.addColorStop(0, palette.sky[0])
    sky.addColorStop(1, palette.sky[1])
    ctx.fillStyle = sky
    ctx.fillRect(left, -height * 0.2, right - left, height * 1.4)

    const unit = Math.min(width, height)
    const sunX = width * (0.2 + random() * 0.6)
    const sunY = height * (0.2 + random() * 0.15)
    ctx.fillStyle = palette.accent
    circle(ctx, sunX, sunY, unit * 0.09)

    if (style === 'futuristic') {
        drawGrid(ctx, palette, time)
        return
    }
    if (style === '3d-animation') {
        for (let i = 0; i < 9; i++) {
            const r = unit * (0.05 + random() * 0.1)
            const x = left + random() * (right - left)
            const y = height * (0.3 + random() * 0.6) + Math.sin(time * 1.2 + i) * unit * 0.015
            const shade = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
            shade.addColorStop(0, '#fff')
            shade.addColorStop(0.35, palette.layers[i % 3])
            shade.addColorStop(1, palette.layers[2])
            ctx.fillStyle = shade
            circle(ctx, x, y, r)
        }
        return
    }

    palette.layers.forEach((color, layer) => {
        const base = height * (0.5 + layer * 0.15)
        const amplitude = height * (0.12 - layer * 0.025)
        const phase = random() * Math.PI * 2 + time * 0.04 * (layer + 1)
        const steps = style === 'cartoon' ? 1.5 : 3
        ctx.globalAlpha *= style === 'ink-wash' ? 0.75 : 1
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(left, height * 1.2)
        for (let x = left; x <= right; x += width / 60) {
            const u = x / width
            const y = base - amplitude * (Math.sin(u * steps * 2 + phase) + 0.4 * Math.sin(u * steps * 5 + phase * 2))
            ctx.lineTo(x, y)
        }
        ctx.lineTo(right, height * 1.2)
        ctx.fill()
    })

    if (style === 'oil-painting') {
        ctx.lineWidth = unit * 0.012
        ctx.lineCap = 'round'
        for (let i = 0; i < 220; i++) {
            const x = left + random() * (right - left)
            const y = random() * height
            ctx.strokeStyle = [palette.sky[0], ...palette.layers][Math.min(3, Math.floor((y / height) * 4))]
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x + unit * (0.02 + random() * 0.05), y + unit * (random() - 0.5) * 0.03)
            ctx.stroke()
        }
    }
}

function drawGrid(ctx: CanvasRenderingContext2D, palette: Palette, time: number) {
    const { width, height } = ctx.canvas
    const horizon = height * 0.55
    ctx.fillStyle = palette.layers[2]
    ctx.fillRect(-width * 0.2, horizon, width * 1.4, height)
    ctx.strokeStyle = palette.accent
    ctx.lineWidth = Math.max(2, width / 700)
    ctx.beginPath()
    for (let i = -12; i <= 12; i++) {
        ctx.moveTo(width / 2 + i * width * 0.02, horizon)
        ctx.lineTo(width / 2 + i * width * 0.25, height * 1.2)
    }
    for (let i = 0; i < 10; i++) {
        const depth = ((i + time * 0.8) % 10) / 10
        const y = horizon + depth * depth * height * 0.65
        ctx.moveTo(-width * 0.2, y)
        ctx.lineTo(width * 1.2, y)
    }
    ctx.stroke()
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
}

function drawOverlay(ctx: CanvasRenderingContext2D, style: VideoSettings['visualStyle'], time: number) {
    if (style !== 'vintage') return
    const { width, height } = ctx.canvas
    const edge = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.7)
    edge.addColorStop(0, 'rgba(60, 35, 10, 0.12)')
    edge.addColorStop(1, 'rgba(30, 15, 0, 0.7)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, width, height)
    // 膠片刮痕，每秒換幾次位置
    const random = randomFrom(Math.floor(time * 8))
    ctx.fillStyle = 'rgba(255, 240, 210, 0.25)'
    for (let i = 0; i < 3; i++) ctx.fillRect(random() * width, 0, Math.max(1, width / 1200), height)
}

function drawCaption(ctx: CanvasRenderingContext2D, text: string, palette: Palette, sceneTime: number) {
    const { width, height } = ctx.canvas
    const size = Math.round(Math.min(width, height) * 0.052)
    ctx.font = `600 ${size}px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const lines = wrapLines(text, width * 0.8, (s) => ctx.measureText(s).width)
    const lineHeight = size * 1.45
    const boxWidth = Math.max(...lines.map((line) => ctx.measureText(line).width)) + size * 1.6
    const boxHeight = lines.length * lineHeight + size * 0.8
    const rise = Math.max(0, 1 - sceneTime / 0.5) * size * 0.5
    const top = height * 0.9 - boxHeight + rise
    ctx.fillStyle = palette.panel
    ctx.beginPath()
    ctx.roundRect((width - boxWidth) / 2, top, boxWidth, boxHeight, size * 0.4)
    ctx.fill()
    ctx.fillStyle = palette.text
    lines.forEach((line, i) => ctx.fillText(line, width / 2, top + size * 0.4 + lineHeight * (i + 0.5)))
}
