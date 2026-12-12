// Run on Node 22.18+ with node --test tests/*.test.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { skyAt } from '../src/components/tree/sky.ts'
import { syncLights } from '../src/components/tree/lanterns.js'
import { nodeStyle, orbitPage } from '../src/components/tree/orbit.ts'

test('the sky follows local dawn and dusk, including a manual choice across midnight', () => {
  const at = hour => new Date(2026, 11, 12, hour)
  assert.equal(skyAt(at(5), 0).eclipse, true)
  assert.equal(skyAt(at(6), 0).eclipse, false)
  const dusk = skyAt(at(17), 0).boundary
  assert.equal(dusk, +at(18))
  assert.equal(skyAt(at(17), dusk).eclipse, true)
  assert.equal(skyAt(at(18), dusk).eclipse, true)
  const dawn = skyAt(at(23), 0).boundary
  assert.equal(dawn, +at(30))
  assert.equal(skyAt(at(25), dawn).eclipse, false)
  assert.deepEqual(skyAt(at(30), dawn), skyAt(at(30), 0))
})

test('every guide has one accessible orbit slot, including partial last pages and resizing', () => {
  for (const compact of [true, false]) {
    for (const length of [0, 1, 2, 3, 4, 5, 18, 71, 208]) {
      const { count, size } = orbitPage(0, length, compact)
      const seen = []
      for (let i = 0; i < count; i++) {
        const { current, start } = orbitPage(i * size, length, compact)
        assert.equal(current, i)
        const n = Math.min(size, length - start)
        for (let slot = 0; slot < n; slot++) {
          const pos = nodeStyle(n, slot)
          assert.ok(Math.abs(Number.parseFloat(pos.left) - 50) > 15)
          assert.ok(Number.parseFloat(pos.top) < 72)
          seen.push(start + slot)
        }
      }
      assert.deepEqual(seen, Array.from({ length }, (_, i) => i))
      assert.equal(orbitPage(length + 100, length, compact).current, count - 1)
    }
  }
  assert.equal(orbitPage(6, 18, false).start, 4)
  assert.equal(orbitPage(6, 18, true).start, 6)
})

test('visitor lamps arrive once, fade, and never simulate extra traffic', () => {
  const lights = []
  syncLights(lights, 3, 0, false, false)
  syncLights(lights, 3, 15, false, false)
  assert.deepEqual(lights.map(v => v.arrived), [0, 0, 0])
  syncLights(lights, 1, 30, false, false)
  assert.deepEqual(lights.map(v => v.departed), [null, 30, 30])
  syncLights(lights, 2, 31, false, false)
  syncLights(lights, 2, 36, false, false)
  assert.deepEqual(lights.map(v => v.arrived), [0, 31])
  syncLights(lights, 0, 37, false, true)
  assert.equal(lights.length, 1)
  syncLights(lights, 1000, 38, false, true)
  assert.equal(lights.length, 18)
  syncLights(lights, 1000, 39, true, true)
  assert.equal(lights.length, 7)
})
