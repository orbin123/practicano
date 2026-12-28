import { Resvg } from '@resvg/resvg-js'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

// Use the same pixel art as the header, with a macOS icon plate behind it.
const cat = readFileSync('public/cat.svg', 'utf8').replace(
  '<svg ',
  '<svg x="200" y="252" width="624" height="520" ',
)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="plate" x2="0" y2="1">
      <stop stop-color="#fff"/>
      <stop offset="1" stop-color="#ddd5ff"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="15" flood-color="#261355" flood-opacity=".23"/>
    </filter>
  </defs>
  <path filter="url(#shadow)" fill="url(#plate)"
    d="M400 100H624Q794 100 859 165T924 400V624Q924 794 859 859T624 924H400Q230 924 165 859T100 624V400Q100 230 165 165T400 100Z"/>
  ${cat}
</svg>`

const dir = 'build/Practicano.iconset'
mkdirSync(dir, { recursive: true })
for (const size of [16, 32, 128, 256, 512]) {
  for (const scale of [1, 2]) {
    const icon = new Resvg(svg, { fitTo: { mode: 'width', value: size * scale } })
    const suffix = scale === 1 ? '' : '@2x'
    writeFileSync(`${dir}/icon_${size}x${size}${suffix}.png`, icon.render().asPng())
  }
}
execFileSync('iconutil', ['--convert', 'icns', dir, '--output', 'build/Practicano.icns'])
