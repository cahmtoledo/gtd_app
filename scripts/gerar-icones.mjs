// Gera os ícones PNG do PWA a partir de public/icone.svg
import sharp from 'sharp'
import { readFileSync } from 'node:fs'

const svg = readFileSync('public/icone.svg')
await sharp(svg).resize(192, 192).png().toFile('public/icone-192.png')
await sharp(svg).resize(512, 512).png().toFile('public/icone-512.png')
// Versão "maskable": fundo cheio e símbolo dentro da zona segura
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1b5e7b"/><g transform="translate(76 76) scale(0.7)"><path d="M150 268l76 76 136-168" fill="none" stroke="#fff" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile('public/icone-maskable-512.png')
console.log('Ícones gerados')
