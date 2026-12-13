import { describe, expect, it } from 'vitest'
import data from '../data/brokers.json'

describe('brokers.json', () => {
  it('has 30 brokers matching count', () => {
    expect(data.brokers).toHaveLength(30)
    expect(data.count).toBe(30)
  })
  it('every broker has a source_url and a verified flag', () => {
    for (const b of data.brokers) {
      expect(b.source_url).toMatch(/^https?:\/\//)
      expect(['official', 'unverified']).toContain(b.verified)
    }
  })
})
