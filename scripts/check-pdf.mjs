// Dev helper: page count + text lines (grouped by y) of out/sample-invoice.pdf
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
const doc = await getDocument({ data: new Uint8Array(readFileSync('out/sample-invoice.pdf')) }).promise
console.log('pages:', doc.numPages)
const page = await doc.getPage(1)
const vp = page.getViewport({ scale: 1 })
console.log('size:', vp.width, 'x', vp.height)
const tc = await page.getTextContent()
const byY = new Map()
for (const t of tc.items) {
  if (!t.str.trim()) continue
  const y = Math.round(vp.height - t.transform[5])
  const k = [...byY.keys()].find((v) => Math.abs(v - y) <= 2) ?? y
  byY.set(k, [...(byY.get(k) ?? []), { x: Math.round(t.transform[4]), s: t.str }])
}
for (const y of [...byY.keys()].sort((a, b) => a - b))
  console.log(String(y).padStart(4), byY.get(y).sort((a, b) => a.x - b.x).map((c) => `${c.s}`).join(' | '))
