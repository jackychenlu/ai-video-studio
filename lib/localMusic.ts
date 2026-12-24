// 用 Web Audio 合成簡單的背景音樂，不需要任何音樂檔，也沒有授權問題。
import type { VideoSettings } from '@/types/video'

type Mood = Exclude<VideoSettings['backgroundMusic'], 'none'>

interface Pattern {
    chords: number[][] // MIDI 音高
    chordSeconds: number
    pad: OscillatorType
    notesPerChord: number // 分解和弦的音數；0 表示只有鋪底
    noise: number // 環境音量（風、海浪）
}

const PATTERNS: Record<Mood, Pattern> = {
    'upbeat': { chords: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], chordSeconds: 2, pad: 'triangle', notesPerChord: 8, noise: 0 },
    'epic': { chords: [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]], chordSeconds: 4, pad: 'sawtooth', notesPerChord: 4, noise: 0 },
    'lyrical': { chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], chordSeconds: 4, pad: 'sine', notesPerChord: 6, noise: 0 },
    'sci-fi': { chords: [[50, 57, 62, 65], [48, 55, 60, 63]], chordSeconds: 5, pad: 'square', notesPerChord: 10, noise: 0.01 },
    'nature': { chords: [[60, 67, 72], [57, 64, 69]], chordSeconds: 8, pad: 'sine', notesPerChord: 0, noise: 0.12 },
}

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// 整段配樂一次算好；有自訂音訊就循環播放它，否則用合成的音樂
export async function renderSoundtrack(settings: VideoSettings, sampleRate: number): Promise<AudioBuffer> {
    const audio = new OfflineAudioContext(2, Math.ceil(settings.duration * sampleRate), sampleRate)
    if (settings.customAudio) {
        const source = audio.createBufferSource()
        source.buffer = await audio.decodeAudioData(await settings.customAudio.arrayBuffer())
            .catch(() => { throw new Error('讀不到這個音訊檔，請換成 MP3、WAV 或 M4A') })
        source.loop = true
        const gain = audio.createGain()
        fadeOut(gain, 0.9, settings.duration)
        source.connect(gain).connect(audio.destination)
        source.start()
    } else {
        startMusic(audio, audio.destination, settings.backgroundMusic, settings.duration)
    }
    return audio.startRendering()
}

function fadeOut(gain: GainNode, volume: number, duration: number) {
    gain.gain.setValueAtTime(volume, 0)
    gain.gain.setValueAtTime(volume, Math.max(0, duration - 1.5))
    gain.gain.linearRampToValueAtTime(0, duration)
}

function startMusic(audio: BaseAudioContext, output: AudioNode, mood: VideoSettings['backgroundMusic'], duration: number) {
    if (mood === 'none') return
    const pattern = PATTERNS[mood]
    const master = audio.createGain()
    fadeOut(master, 0.8, duration)
    const filter = audio.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1800
    filter.connect(master).connect(output)

    const note = (midi: number, start: number, length: number, volume: number, type: OscillatorType) => {
        const oscillator = audio.createOscillator()
        const gain = audio.createGain()
        oscillator.type = type
        oscillator.frequency.value = frequency(midi)
        gain.gain.setValueAtTime(0, start)
        gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.4, length * 0.2))
        gain.gain.linearRampToValueAtTime(0, start + length)
        oscillator.connect(gain).connect(filter)
        oscillator.start(start)
        oscillator.stop(start + length)
    }

    for (let i = 0; i * pattern.chordSeconds < duration; i++) {
        const chord = pattern.chords[i % pattern.chords.length]
        const start = i * pattern.chordSeconds
        chord.forEach((midi) => note(midi, start, pattern.chordSeconds * 1.1, 0.07, pattern.pad))
        const step = pattern.chordSeconds / (pattern.notesPerChord || 1)
        for (let n = 0; n < pattern.notesPerChord; n++) {
            note(chord[n % chord.length] + 12, start + n * step, step * 1.5, 0.09, 'triangle')
        }
    }

    if (pattern.noise > 0) {
        const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        const source = audio.createBufferSource()
        const lowpass = audio.createBiquadFilter()
        const gain = audio.createGain()
        const swell = audio.createOscillator()
        const swellDepth = audio.createGain()
        source.buffer = buffer
        source.loop = true
        lowpass.type = 'lowpass'
        lowpass.frequency.value = 600
        gain.gain.value = pattern.noise
        // 音量每 8 秒起伏一次，像風或海浪
        swell.frequency.value = 0.125
        swellDepth.gain.value = pattern.noise * 0.6
        swell.connect(swellDepth).connect(gain.gain)
        source.connect(lowpass).connect(gain).connect(master)
        source.start()
        swell.start()
    }
}
