// 執行：node --test "tests/*.test.mjs"（需要 Node 22.18 以上，可直接讀 TypeScript）
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
    buildScenes, cameraAt, downloadName, frameSize, paletteFor, projectName, sceneAt, sceneOpacity, splitText, textWidth, wrapLines,
} from '../lib/storyboard.ts'

const stripped = (text) => text.replace(/\s/g, '')

test('依句子切場景，數字的小數點不切', () => {
    assert.deepEqual(splitText('湖面波光粼粼。鳥兒飛翔！\n\n第二段？'), ['湖面波光粼粼。', '鳥兒飛翔！', '第二段？'])
    assert.deepEqual(splitText('It costs 3.5 dollars. Really? Yes'), ['It costs 3.5 dollars.', 'Really?', 'Yes'])
    assert.deepEqual(splitText('……。！\n  '), [])
})

test('太長的句子會切開，而且不掉字', () => {
    const long = '一艘太空船在星際間航行，' .repeat(5) + '船'.repeat(80)
    const parts = splitText(long)
    assert.ok(parts.every((p) => textWidth(p) <= 36))
    assert.equal(parts.join(''), long)
})

test('場景連續、填滿整支影片，文字一句都不少', () => {
    for (const [count, duration] of [[1, 10], [3, 10], [40, 10], [12, 60]]) {
        const text = Array.from({ length: count }, (_, i) => `第${i}個場景${'字'.repeat(i % 7)}。`).join('')
        const scenes = buildScenes(text, duration, 2)
        assert.equal(scenes[0].start, 0)
        assert.equal(scenes.at(-1).end, duration)
        scenes.forEach((s, i) => {
            if (i) assert.equal(s.start, scenes[i - 1].end)
            assert.ok(s.end - s.start >= 2 - 1e-9)
            assert.equal(s.imageIndex, i % 2)
        })
        assert.equal(stripped(scenes.map((s) => s.text).join('')), text)
    }
    // 句子太少時用逗號換場景；太碎的不切
    assert.deepEqual(buildScenes('湖面波光粼粼，遠處山巒層疊。', 10).map((s) => s.text), ['湖面波光粼粼，', '遠處山巒層疊。'])
    assert.equal(buildScenes('湖面波光粼粼，好美。', 10).length, 1)
    assert.deepEqual(buildScenes('。。。', 10), [])
    assert.equal(buildScenes('嗨', 10)[0].imageIndex, null)
})

test('依時間找場景與淡入淡出', () => {
    const scenes = buildScenes('甲。乙。', 10)
    assert.deepEqual([0, 4.9, 5, 9.99, 10].map((t) => sceneAt(scenes, t)), [0, 0, 1, 1, 1])
    assert.equal(sceneOpacity(scenes[0], 0, true), 1)
    assert.equal(sceneOpacity(scenes[1], 5, false), 0)
    assert.equal(sceneOpacity(scenes[1], 7, false), 1)
    assert.equal(sceneOpacity(scenes[1], 10, false), 0)
})

test('畫面尺寸', () => {
    assert.deepEqual(frameSize({ aspectRatio: '16:9', resolution: '1080p' }), { width: 1920, height: 1080 })
    assert.deepEqual(frameSize({ aspectRatio: '9:16', resolution: '2K' }), { width: 1440, height: 2560 })
    assert.deepEqual(frameSize({ aspectRatio: '1:1', resolution: '1080p' }), { width: 1080, height: 1080 })
})

test('平移時畫面不會露出邊緣', () => {
    for (const cameraMovement of ['static', 'pan-left', 'pan-right', 'zoom-in', 'zoom-out', 'close-up', 'wide-angle']) {
        for (const composition of ['wide-shot', 'medium-shot', 'close-up']) {
            for (const p of [0, 0.5, 1]) {
                const { scale, x, y } = cameraAt({ cameraMovement, composition }, p)
                const slack = (scale - 1) / 2 + 1e-9
                assert.ok(Math.abs(x) <= slack && Math.abs(y) <= slack, `${cameraMovement} ${composition} ${p}`)
            }
        }
    }
})

test('每種鏡頭運動的效果都不一樣', () => {
    const moves = ['static', 'pan-left', 'pan-right', 'zoom-in', 'zoom-out', 'close-up', 'wide-angle']
        .map((cameraMovement) => JSON.stringify([0, 1].map((p) => cameraAt({ cameraMovement, composition: 'medium-shot' }, p))))
    assert.equal(new Set(moves).size, moves.length)
})

test('每種風格與氛圍都有有效的顏色', () => {
    for (const visualStyle of ['cartoon', 'realistic', 'oil-painting', 'ink-wash', '3d-animation', 'futuristic', 'vintage']) {
        for (const colorMood of ['bright', 'warm', 'vibrant', 'soft', 'dark']) {
            const p = paletteFor({ visualStyle, colorMood }, 5)
            for (const color of [...p.sky, ...p.layers, p.accent]) {
                const [, h, s, l] = color.match(/^hsl\(([\d.]+), ([\d.]+)%, ([\d.]+)%\)$/).map(Number)
                assert.ok(h < 360 && s <= 100 && l >= 4 && l <= 94)
            }
        }
    }
})

test('字幕換行', () => {
    const measure = (s) => textWidth(s)
    assert.deepEqual(wrapLines('一二三四五六', 4, measure), ['一二三四', '五六'])
    assert.deepEqual(wrapLines('hello big world', 5, measure), ['hello big', 'world'])
    assert.ok(wrapLines('一二三四，五六', 4, measure).every((line) => !line.startsWith('，')))
    assert.equal(wrapLines('a'.repeat(50), 5, measure).join(''), 'a'.repeat(50))
})

test('專案與下載檔名', () => {
    assert.equal(projectName('清晨的湖面。鳥兒'), '清晨的湖面')
    assert.equal(projectName('  '), '未命名影片')
    assert.equal(downloadName('a/b:c?', 'video/webm'), 'a_b_c_.webm')
    assert.equal(downloadName('片', 'video/mp4'), '片.mp4')
})
