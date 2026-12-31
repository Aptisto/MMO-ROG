import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const allowed = new Set(['banner', 'crest', 'theme', 'decoration'])
const token = (value) => typeof value === 'string' && /^[a-z0-9-]{1,48}$/.test(value)
export function audit(catalog) {
  if (!Array.isArray(catalog)) return ['Expected a list of products']
  const seen = new Set(),
    violations = []
  for (const [index, p] of catalog.entries()) {
    if (
      !p ||
      Object.keys(p).sort().join(',') !== 'asset,currency,id,kind,price' ||
      !allowed.has(p.kind) ||
      !token(p.asset) ||
      !token(p.id) ||
      seen.has(p.id) ||
      !Number.isSafeInteger(p.price) ||
      p.price <= 0 ||
      p.currency !== 'RUB'
    ) {
      violations.push({ index, error: 'Only a fixed price and a unique cosmetic identifier are allowed' })
    } else seen.add(p.id)
  }
  return violations
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalog = JSON.parse(readFileSync(new URL('./products.json', import.meta.url), 'utf8'))
  const violations = audit(catalog)
  console.log({ products: catalog.length, violations })
  if (violations.length) process.exitCode = 1
}
