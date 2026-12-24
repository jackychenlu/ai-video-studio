// 最小的 WebM 封裝：一條影像加一條 Opus 音訊，含總長度與索引，播放器才能拖曳進度。
// 格式見 https://www.matroska.org/technical/elements.html

export interface Packet {
    track: 1 | 2 // 1 影像、2 聲音
    time: number // 毫秒
    key: boolean
    data: Uint8Array
}

export interface WebmInfo {
    width: number
    height: number
    videoCodec: 'V_VP8' | 'V_VP9'
    sampleRate: number
    channels: number
    opusHead: Uint8Array
    duration: number // 毫秒
}

type Bytes = Uint8Array

function concat(parts: Bytes[]): Bytes {
    const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
    let offset = 0
    parts.forEach((part) => {
        result.set(part, offset)
        offset += part.length
    })
    return result
}

function uint(value: number): Bytes {
    const bytes: number[] = []
    do {
        bytes.unshift(value % 256)
        value = Math.floor(value / 256)
    } while (value > 0)
    return new Uint8Array(bytes)
}

function float(value: number): Bytes {
    const bytes = new Uint8Array(8)
    new DataView(bytes.buffer).setFloat64(0, value)
    return bytes
}

const text = (value: string): Bytes => new TextEncoder().encode(value)

// 長度固定用 8 個位元組，索引裡的位置才能先算好
function element(id: number, ...content: Bytes[]): Bytes {
    const body = concat(content)
    const size = new Uint8Array(8)
    const view = new DataView(size.buffer)
    view.setUint32(0, 0x01000000 + Math.floor(body.length / 2 ** 32))
    view.setUint32(4, body.length % 2 ** 32)
    return concat([uint(id), size, body])
}

function block(packet: Packet, clusterTime: number): Bytes {
    const header = new Uint8Array(4)
    const view = new DataView(header.buffer)
    header[0] = 0x80 + packet.track
    view.setInt16(1, packet.time - clusterTime)
    header[3] = packet.key ? 0x80 : 0
    return element(0xa3, header, packet.data)
}

export function muxWebm(packets: Packet[], info: WebmInfo): Blob {
    const sorted = packets
        .map((packet) => ({ ...packet, time: Math.max(0, Math.round(packet.time)) }))
        .sort((a, b) => a.time - b.time || a.track - b.track)

    // 每個影像關鍵影格開始一個新的叢集
    const groups: { time: number; packets: Packet[] }[] = []
    sorted.forEach((packet) => {
        if (groups.length === 0 || (packet.track === 1 && packet.key)) groups.push({ time: packet.time, packets: [] })
        groups[groups.length - 1].packets.push(packet)
    })
    const clusters = groups.map((group) =>
        element(0x1f43b675, element(0xe7, uint(group.time)), ...group.packets.map((p) => block(p, group.time))))

    const header = element(0x1a45dfa3,
        element(0x4286, uint(1)), element(0x42f7, uint(1)), element(0x42f2, uint(4)), element(0x42f3, uint(8)),
        element(0x4282, text('webm')), element(0x4287, uint(4)), element(0x4285, uint(2)))

    const segmentInfo = element(0x1549a966,
        element(0x2ad7b1, uint(1_000_000)), element(0x4489, float(info.duration)),
        element(0x4d80, text('ai-video-studio')), element(0x5741, text('ai-video-studio')))

    const preSkip = new DataView(info.opusHead.buffer, info.opusHead.byteOffset).getUint16(10, true)
    const tracks = element(0x1654ae6b,
        element(0xae,
            element(0xd7, uint(1)), element(0x73c5, uint(1)), element(0x83, uint(1)), element(0x86, text(info.videoCodec)),
            element(0xe0, element(0xb0, uint(info.width)), element(0xba, uint(info.height)))),
        element(0xae,
            element(0xd7, uint(2)), element(0x73c5, uint(2)), element(0x83, uint(2)), element(0x86, text('A_OPUS')),
            element(0x56aa, uint(Math.round((preSkip / 48000) * 1e9))), element(0x56bb, uint(80_000_000)),
            element(0x63a2, info.opusHead),
            element(0xe1, element(0xb5, float(info.sampleRate)), element(0x9f, uint(info.channels)))))

    let position = segmentInfo.length + tracks.length
    const cues = element(0x1c53bb6b, ...clusters.map((cluster, i) => {
        const cue = element(0xbb, element(0xb3, uint(groups[i].time)),
            element(0xb7, element(0xf7, uint(1)), element(0xf1, uint(position))))
        position += cluster.length
        return cue
    }))

    return new Blob([header, element(0x18538067, segmentInfo, tracks, ...clusters, cues)] as BlobPart[], { type: 'video/webm' })
}
