import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { VIDEO } from '../src/lib/guia.js'

// El video de la guía: que exista y que no se baje solo al instalar el panel
test('el video de la guía viene en el panel, abre rápido y dura lo que dice', () => {
  const b = readFileSync(new URL(`../public${VIDEO.archivo}`, import.meta.url))
  const i = b.subarray(0, 400).indexOf('mvhd')
  assert.ok(i > 0, 'sus datos van al principio')
  const s = Math.round(b.readUInt32BE(i + 20) / b.readUInt32BE(i + 16))
  assert.equal(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, VIDEO.dura)
  assert.ok(b.length < 6 * 1024 * 1024, 'no gasta muchos datos')
})

test('el panel instalado no guarda el video: se baja solo cuando alguien lo pide', () => {
  const config = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  assert.doesNotMatch(config.match(/globPatterns: \[(.*?)\]/)[1], /mp4/)
})
