import assert from 'node:assert/strict'
import test from 'node:test'
import { galleryLink, gallerySlides, imageId } from '../src/components/gallery/galleryLink.ts'

test('gallery links point to an absolute gallery route, respecting the deployment prefix', () => {
  const router = {
    resolve(target) {
      assert.deepEqual(target, { name: 'gallery', query: { image: '482' } })
      return { href: '/portal/gallery?' + new URLSearchParams(target.query) }
    },
  }
  assert.equal(galleryLink(router, 482, 'https://example.com'), 'https://example.com/portal/gallery?image=482')
})

test('only positive, unambiguous image ids can trigger a public detail request', () => {
  assert.equal(imageId('482'), 482)
  for (const invalid of [undefined, null, '', '0', '-1', '1e5', '2.5', ' 123', '123#', ['1', '2'], '9007199254740992']) {
    assert.equal(imageId(invalid), null)
  }
})

test('sharing a work from an unloaded page does not reorder the wall or duplicate slides', () => {
  const wall = [{ id: 21 }, { id: 14 }]
  const selected = { id: 8 }
  assert.deepEqual(gallerySlides(wall, selected), [selected, ...wall])
  wall.push({ id: 8 }, { id: 3 })
  assert.deepEqual(gallerySlides(wall, selected).map(item => item.id), [8, 21, 14, 3])
  assert.deepEqual(wall.map(item => item.id), [21, 14, 8, 3])
  assert.equal(gallerySlides(wall), wall)
})
