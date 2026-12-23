import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#C5D5A8"/>
  <rect x="78" y="78" width="356" height="356" rx="48" fill="#B7C99A"/>
  <circle cx="176" cy="176" r="52" fill="#F4EFE4"/>
  <circle cx="336" cy="176" r="52" fill="#F4EFE4"/>
  <circle cx="176" cy="336" r="52" fill="#E7C9C4"/>
  <circle cx="336" cy="336" r="52" fill="#8EA06F"/>
</svg>
`

await mkdir('public', { recursive: true })
const buffer = Buffer.from(svg)
await sharp(buffer).resize(192, 192).png().toFile('public/icon-192.png')
await sharp(buffer).resize(512, 512).png().toFile('public/icon-512.png')
await sharp(buffer).resize(180, 180).png().toFile('public/apple-touch-icon.png')
