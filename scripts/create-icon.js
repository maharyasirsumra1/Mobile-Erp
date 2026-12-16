/**
 * Creates a valid 256x256 PNG icon for the Electron app
 * Run: node scripts/create-icon.js
 */
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

function uint32BE(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n >>> 0, 0)
  return b
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBytes, data])
  const crc = Buffer.alloc(4)
  crc.writeInt32BE(require('crc-32').buf(body) >>> 0, 0)
  return Buffer.concat([uint32BE(data.length), body, crc])
}

// Simple CRC32 implementation (no external deps)
function crc32(buf) {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0)
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBytes, data])
  const crcVal = crc32(body)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crcVal, 0)
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  return Buffer.concat([lenBuf, body, crcBuf])
}

const SIZE = 256

// Build pixel data
const rows = []
for (let y = 0; y < SIZE; y++) {
  const row = Buffer.alloc(1 + SIZE * 3) // filter byte + RGB
  row[0] = 0 // None filter

  for (let x = 0; x < SIZE; x++) {
    // Rounded rectangle bounds (corner radius ~32px)
    const R = 32
    const inRect = x >= R && x <= SIZE - R && y >= 0 && y <= SIZE
    const inRectV = y >= R && y <= SIZE - R && x >= 0 && x <= SIZE
    const corners = [
      [R, R], [SIZE - R, R], [R, SIZE - R], [SIZE - R, SIZE - R]
    ]
    let inCorner = false
    for (const [cx, cy] of corners) {
      if ((x - cx) ** 2 + (y - cy) ** 2 < R * R) {
        inCorner = true
        break
      }
    }
    const inBg = (inRect || inRectV) && !inCorner

    let r, g, b

    if (!inBg) {
      // Transparent / outer — use white background for icon
      r = 255; g = 255; b = 255
    } else {
      // Gradient background: emerald-500 (#10b981) to teal-600 (#0d9488)
      const t = x / SIZE
      r = Math.round(16 * (1 - t) + 13 * t)
      g = Math.round(185 * (1 - t) + 148 * t)
      b = Math.round(129 * (1 - t) + 136 * t)

      // Draw phone silhouette (white)
      const pw = Math.round(SIZE * 0.22)  // phone width
      const ph = Math.round(SIZE * 0.42)  // phone height
      const px = Math.round((SIZE - pw) / 2)
      const py = Math.round((SIZE - ph) / 2)
      const border = Math.round(SIZE * 0.025)
      const screenTop = Math.round(ph * 0.12)
      const screenBot = Math.round(ph * 0.10)
      const camH = Math.round(ph * 0.04)

      if (x >= px && x <= px + pw && y >= py && y <= py + ph) {
        // Phone body border (white rounded rect)
        const isLeftEdge = x <= px + border
        const isRightEdge = x >= px + pw - border
        const isTopEdge = y <= py + border
        const isBotEdge = y >= py + ph - border
        const isScreen = !isLeftEdge && !isRightEdge &&
          y >= py + screenTop && y <= py + ph - screenBot

        // Phone corners rounding
        const pr = Math.round(SIZE * 0.025)
        const phoneCorners = [
          [px + pr, py + pr], [px + pw - pr, py + pr],
          [px + pr, py + ph - pr], [px + pw - pr, py + ph - pr]
        ]
        let inPhoneCorner = false
        for (const [cx, cy] of phoneCorners) {
          if ((x - cx) ** 2 + (y - cy) ** 2 < pr * pr &&
            (x < px + pr || x > px + pw - pr) &&
            (y < py + pr || y > py + ph - pr)) {
            inPhoneCorner = true
            break
          }
        }

        if (inPhoneCorner) {
          // keep background color
        } else if (isLeftEdge || isRightEdge || isTopEdge || isBotEdge) {
          r = 255; g = 255; b = 255
        } else if (isScreen) {
          // Screen area — slightly dark
          r = 15; g = 23; b = 42
        } else {
          r = 255; g = 255; b = 255
        }

        // Camera notch at top of phone
        const camW = Math.round(pw * 0.3)
        const camX = px + Math.round((pw - camW) / 2)
        const camY = py + border + 1
        if (x >= camX && x <= camX + camW && y >= camY && y <= camY + camH) {
          r = 255; g = 255; b = 255
        }

        // Home button at bottom
        const btnR = Math.round(SIZE * 0.02)
        const btnCX = px + Math.round(pw / 2)
        const btnCY = py + ph - Math.round(screenBot / 2)
        if ((x - btnCX) ** 2 + (y - btnCY) ** 2 < btnR * btnR) {
          r = 255; g = 255; b = 255
        }
      }
    }

    row[1 + x * 3] = r
    row[1 + x * 3 + 1] = g
    row[1 + x * 3 + 2] = b
  }
  rows.push(row)
}

const raw = Buffer.concat(rows)
const compressed = zlib.deflateSync(raw, { level: 9 })

// IHDR: width, height, bit depth, color type (2=RGB), compression, filter, interlace
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8   // bit depth
ihdr[9] = 2   // RGB
ihdr[10] = 0  // compression
ihdr[11] = 0  // filter
ihdr[12] = 0  // interlace

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), // PNG signature
  chunk('IHDR', ihdr),
  chunk('IDAT', compressed),
  chunk('IEND', Buffer.alloc(0)),
])

const outPath = path.join(__dirname, '..', 'electron', 'icon.png')
fs.writeFileSync(outPath, png)
console.log(`✅ Created ${outPath} (${png.length} bytes)`)
