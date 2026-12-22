import assert from 'node:assert/strict'
import test from 'node:test'
import { asSVG, prepareImageUpload } from '../src/utils/imageUpload.ts'

test('SVG keeps its original vector data when the OS omits or varies the MIME type', async () => {
  const drawing = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40"><path d="M1 2h3"/></svg>'
  for (const [name, type] of [['logo.svg', 'image/svg+xml'], ['logo.SVG', ''], ['logo.svg', 'text/xml'], ['logo', 'image/svg+xml;charset=utf-8']]) {
    const input = new File([drawing], name, { type, lastModified: 1234 })
    const file = asSVG(input)
    assert.match(file.name, /\.svg$/i)
    assert.equal(file.type, 'image/svg+xml')
    assert.equal(file.lastModified, 1234)
    assert.equal(await file.text(), drawing)
    if (name === 'logo.svg' && type === 'image/svg+xml') assert.equal(input, file)
  }
})

test('other images still go through the existing WebP pipeline', () => {
  for (const type of ['png', 'webp', 'gif', 'svgz']) {
    assert.equal(asSVG(new File([], 'logo.' + type, { type: 'image/' + type })), null)
  }
})

test('upload preparation measures SVG and skips WebP with either switch setting', async t => {
  globalThis.Image = class {
    naturalWidth = 60
    naturalHeight = 40
    set src(url) {
      assert.match(url, /^blob:/)
      queueMicrotask(() => this.onload())
    }
  }
  t.after(() => { delete globalThis.Image })
  const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"/>'
  const file = new File([drawing], 'logo.SVG')
  for (const useWebp of [true, false]) {
    const { uploadFile, width, height } = await prepareImageUpload(file, useWebp)
    assert.equal(uploadFile.name, 'logo.SVG')
    assert.equal(uploadFile.type, 'image/svg+xml')
    assert.equal(await uploadFile.text(), drawing)
    assert.deepEqual([width, height], [60, 40])
  }
})
