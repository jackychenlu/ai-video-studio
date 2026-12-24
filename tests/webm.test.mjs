import assert from 'node:assert/strict'
import { test } from 'node:test'
import { muxWebm } from '../lib/webm.ts'

const MASTERS = new Set([0x1a45dfa3, 0x18538067, 0x1549a966, 0x1654ae6b, 0xae, 0xe0, 0xe1, 0x1f43b675, 0x1c53bb6b, 0xbb, 0xb7])

// 讀回 EBML 結構；長度有任何不符都會丟錯
function parse(bytes, start = 0, end = bytes.length) {
    const nodes = []
    let p = start
    while (p < end) {
        const at = p
        const idLength = Math.clz32(bytes[p]) - 23
        const id = bytes.slice(p, p + idLength).reduce((n, b) => n * 256 + b, 0)
        p += idLength
        assert.equal(bytes[p], 1)
        const size = bytes.slice(p + 1, p + 8).reduce((n, b) => n * 256 + b, 0)
        p += 8
        assert.ok(p + size <= end)
        nodes.push({ id, at, data: bytes.slice(p, p + size), start: p, children: MASTERS.has(id) ? parse(bytes, p, p + size) : [] })
        p += size
    }
    assert.equal(p, end)
    return nodes
}
const number = (data) => data.reduce((n, b) => n * 256 + b, 0)
const find = (node, id) => node.children.filter((c) => c.id === id)

test('影音依時間交錯，索引指到各叢集', async () => {
    const opusHead = new Uint8Array(19)
    new DataView(opusHead.buffer).setUint16(10, 312, true)
    const packets = []
    for (let i = 0; i < 90; i++) packets.push({ track: 1, time: (i * 1000) / 30, key: i % 60 === 0, data: new Uint8Array([1, i]) })
    for (let t = 0; t < 3000; t += 20) packets.push({ track: 2, time: t, key: true, data: new Uint8Array([2]) })
    const blob = muxWebm(packets, { width: 1920, height: 1080, videoCodec: 'V_VP9', sampleRate: 48000, channels: 2, opusHead, duration: 3000 })
    assert.equal(blob.type, 'video/webm')

    const [header, segment] = parse(new Uint8Array(await blob.arrayBuffer()))
    assert.equal(header.id, 0x1a45dfa3)
    const clusters = find(segment, 0x1f43b675)
    assert.deepEqual(clusters.map((c) => number(find(c, 0xe7)[0].data)), [0, 2000])

    const blocks = clusters.flatMap((c) => find(c, 0xa3).map(({ data }) => ({
        track: data[0] - 0x80, key: data[3] === 0x80,
        time: number(find(c, 0xe7)[0].data) + new DataView(data.buffer, data.byteOffset).getInt16(1),
    })))
    assert.equal(blocks.length, packets.length)
    assert.ok(blocks.every((b, i) => i === 0 || b.time >= blocks[i - 1].time))
    assert.deepEqual([blocks[0].track, blocks[0].key], [1, true])

    const cues = find(find(segment, 0x1c53bb6b)[0], 0xbb)
    assert.deepEqual(cues.map((cue) => segment.start + number(find(find(cue, 0xb7)[0], 0xf1)[0].data)), clusters.map((c) => c.at))
})
