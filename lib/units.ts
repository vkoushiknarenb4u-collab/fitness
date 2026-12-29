import type { Unit } from './types'

const KG_PER_LB = 0.45359237

export function kgToUnit(kg: number, unit: Unit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB
}

export function unitToKg(value: number, unit: Unit): number {
  const kg = unit === 'kg' ? value : value * KG_PER_LB
  return Math.round(kg * 100) / 100
}

export function roundTo(value: number, digits = 1): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function formatNumber(value: number, digits = 1): string {
  return String(Number(roundTo(value, digits).toFixed(digits)))
}

export function formatWeightValue(kg: number, unit: Unit): string {
  return formatNumber(kgToUnit(kg, unit), 1)
}

export function formatWeight(kg: number, unit: Unit): string {
  return `${formatWeightValue(kg, unit)} ${unit}`
}

export function formatSignedWeight(kgDelta: number, unit: Unit): string {
  const value = roundTo(kgToUnit(Math.abs(kgDelta), unit), 1)
  const sign = kgDelta > 0 ? '+' : kgDelta < 0 ? '−' : ''
  return `${sign}${formatNumber(value, 1)} ${unit}`
}

export function weightStep(unit: Unit): number {
  return unit === 'kg' ? 0.5 : 1
}

export function formatCompactNumber(value: number, digits = 1): string {
  const abs = Math.abs(value)
  if (abs >= 1000000) return `${formatNumber(value / 1000000, digits)}M`
  if (abs >= 1000) return `${formatNumber(value / 1000, digits)}k`
  return formatNumber(value, 0)
}

export function formatVolume(kg: number, unit: Unit): string {
  return `${formatCompactNumber(kgToUnit(kg, unit))} ${unit}`
}

export function convertWeightString(value: string, from: Unit, to: Unit): string {
  if (from === to || value.trim() === '') return value
  const n = Number(value)
  if (!Number.isFinite(n)) return value
  return formatNumber(kgToUnit(unitToKg(n, from), to), 1)
}
