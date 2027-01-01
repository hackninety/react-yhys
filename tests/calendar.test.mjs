import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

async function loadSource(file) {
  const { module } = await runnerImport(file, { configFile: false })
  return module
}

function mockGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original)
    else Reflect.deleteProperty(globalThis, name)
  })
}

test('黄畿与祝泌分别通过卦象校验，包括跨甲子的岁卦差异', async () => {
  await loadSource('./tmp/verify-hexagrams.ts')
})

test('本地存储不可用时保留默认算法，切换后仍通知订阅者', async t => {
  const denied = () => { throw new Error('storage blocked') }
  mockGlobal(t, 'localStorage', { getItem: denied, setItem: denied })
  const registry = await loadSource('./src/algorithms/registry.ts')
  assert.equal(registry.getAlgorithmSnapshot(), '黄畿')
  let calls = 0
  const unsubscribe = registry.subscribeAlgorithm(() => { calls++ })
  registry.switchAlgorithm('黄畿')
  assert.equal(calls, 1)
  unsubscribe()
  registry.switchAlgorithm('黄畿')
  assert.equal(calls, 1)
})

test('十二律按半音索引排列，频率均在同一八度内', async () => {
  const { LVLV_FREQUENCIES: values } = await loadSource('./src/utils/lvlvAudio.ts')
  assert.equal(values.length, 12)
  assert.equal(values[0], 130.81)
  for (let i = 1; i < values.length; i++) {
    assert.ok(values[i] > values[i - 1] && values[i] < 2 * values[0])
    // 一次幂运算与迭代计算的浮点舍入顺序不同。
    const expected = values[0] * 1.5 ** i / 2 ** Math.floor(i * Math.log2(1.5))
    assert.ok(Math.abs(values[(i * 7) % 12] - expected) <= 8 * Number.EPSILON * expected)
  }
})

test('兼容旧版 Web Audio，重复停止已断开的音频节点不会抛错', async t => {
  const oscillators = []
  let disconnected = 0
  class MockContext {
    currentTime = 0
    createGain() {
      return {
        connect() {},
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          setTargetAtTime() {},
          cancelScheduledValues() { disconnected++; throw new Error('disconnected') },
        },
      }
    }
    createOscillator() {
      const osc = {
        frequency: { setValueAtTime() {} },
        connect() {},
        start() {},
        stops: 0,
        stop() { if (++this.stops > 1) throw new Error('stopped') },
      }
      oscillators.push(osc)
      return osc
    }
  }
  mockGlobal(t, 'window', { webkitAudioContext: MockContext })
  const audio = await loadSource('./src/utils/lvlvAudio.ts')
  const finished = audio.playLvlvTone(0)
  audio.stopLvlvAudio()
  audio.stopLvlvAudio()
  assert.equal(disconnected, 1)
  assert.ok(oscillators.length > 0 && oscillators.every(osc => osc.stops === 2))
  oscillators[0].onended()
  await finished
})
