import type { Game, Kind, Building, Failure, Stock, Job } from '../sim/model.ts'
import { t } from '../text/index.ts'
import { capacity, catalog, production, rates, resources, rules } from '../sim/balance.ts'
import { count, quote, requirement } from '../sim/game.ts'
import { type Site, terrain } from '../world.ts'
import { picture, type View } from '../engine/view.ts'
import { artResource, icon } from './icons.ts'
import { btn } from './hud.ts'

export type Panel =
  | 'city'
  | 'settings'
  | 'economy'
  | 'tasks'
  | 'queue'
  | 'journal'
  | 'build'
  | 'detail'
  | 'site'

export const qty = (stock: Stock, available?: Stock) =>
  resources
    .map((k) =>
      stock[k]
        ? `<span ${available ? 'data-res="' + k + '" data-price="' + stock[k] + '"' : ''} class="amount ${available && stock[k] > available[k] ? 'low' : ''}" title="${t.resources[k]}">${artResource[k]}${t.number(stock[k])}</span>`
        : ''
    )
    .join('')
const thumb = (kind: Kind) => `<img class="thumb" src="${picture(kind)}" alt="">`
const reason = (error?: Failure) => (error ? `<p class="error">${t.failure[error]}</p>` : '')
const title = (b: Building) => t.buildings[b.kind] + ' · ' + t.level(b.level)
export function goals(g: Game) {
  return (['mine', 'castle', 'warehouse', 'farm'] as const).map((kind, i) => ({
    kind,
    text: t.goals[i],
    done: g.city.buildings.some((b) => b.kind === kind && b.level >= (i === 0 ? 1 : 2)),
  }))
}
export function eta(g: Game, j: Job) {
  return t.time((j.end - g.elapsed) / 1000)
}
function meter(g: Game, j: Job) {
  return `<p class="line"><span>${j.start > g.elapsed ? t.next : t.construction}</span><b data-end="${j.end}">${eta(g, j)}</b></p>
  <progress max="${j.end - j.start}" data-start="${j.start}" value="${Math.max(0, g.elapsed - j.start)}"></progress>`
}
function income(kind: Kind, level: number) {
  return kind === 'warehouse'
    ? `${icon('store')} +${t.number(rules.storagePerLevel * level)}`
    : qty(production(kind, level)) + ' ' + t.hour.toLowerCase()
}
function jobRow(j: Job, g: Game) {
  return `<button class="row" data-act="detail" data-id="${j.target.id}">${thumb(j.target.kind)}
    <div><b>${title(j.target)}</b>${meter(g, j)}</div>${icon('next')}</button>`
}
function details(g: Game, id: number) {
  const c = g.city,
    j = c.queue.find((job) => job.target.id === id)
  const b = c.buildings.find((o) => o.id === id) ?? j!.target
  const { kind, level } = b,
    max = level === rules.maxLevel
  const { cost, duration } = quote(kind, level + 1)
  const err = requirement(c, kind, level + 1)
  return `
    <div class="illustration">${thumb(kind)}</div>
    <p>${t.names[kind]}</p>
    <div class="income">${income(kind, level)}</div>
    ${
      j
        ? meter(g, j)
        : max
          ? `<p>${t.failure.max}</p>`
          : `
      <hr><h3>${t.upgrade} · ${t.level(level + 1)}</h3>
      <div class="income">${income(kind, level + 1)}</div>
      <p class="line"><span>${t.cost}</span><b>${icon('clock')} ${t.time(duration / 1000)}</b></p>
      <div class="costs">${qty(cost, c.stock)}</div>
      ${reason(err)}
      <button class="primary wide" data-act="upgrade" data-id="${id}" ${err ? 'disabled' : ''}>${icon('up')}${t.upgrade}</button>`
    }
    ${!j && kind !== 'castle' ? `<button class="wide" data-act="move" data-id="${id}">${icon('move')}${t.move}</button>` : ''}
  `
}
function setting(key: string, label: string, value: boolean) {
  return `<button class="option" data-act="${key}" aria-pressed="${value}">${label}<i>${value ? icon('check') : ''}</i></button>`
}
export function panelHTML(panel: Panel, g: Game, view: View, site?: Site) {
  const c = g.city,
    cap = capacity(c),
    hour = rates(c)
  let heading: string = '',
    body = ''
  switch (panel) {
    case 'city':
      heading = t.settlement
      body = `<form id="rename"><label for="cityName">${t.rename}</label>
      <div class="line"><input id="cityName" maxlength="20" required value="${c.name}">
      <button class="square" title="${t.save}" aria-label="${t.save}">${icon('check')}</button></div></form>
      <h3>${t.plan}</h3>${c.buildings.map((b) => `<button class="row compact" data-act="detail" data-id="${b.id}">${thumb(b.kind)}<div>${title(b)}</div>${icon('next')}</button>`).join('')}`
      break
    case 'build':
      heading = t.construction
      body = catalog
        .map((k) => {
          const { cost, duration } = quote(k, 1),
            err = requirement(c, k, 1)
          return `<button class="row lot" data-act="plan" data-kind="${k}" ${err ? 'disabled' : ''}>
          ${thumb(k)}<div><div class="line"><b>${t.buildings[k]}</b><small>${icon('clock')}${t.time(duration / 1000)}</small></div>
          <div class="income">${income(k, 1)}<small>${count(c, k)} / ${rules.limit}</small></div>
          <div class="costs">${qty(cost, c.stock)}</div>${reason(err)}</div></button>`
        })
        .join('')
      break
    case 'detail': {
      const id = view.selected!
      const b = c.buildings.find((o) => o.id === id) ?? c.queue.find((j) => j.target.id === id)!.target
      heading = title(b)
      body = details(g, id)
      break
    }
    case 'tasks':
      heading = t.tasks
      body = goals(g)
        .map(
          (goal) => `<button class="row" data-act="goal" data-kind="${goal.kind}">${thumb(goal.kind)}
        <div>${goal.text}</div>${icon(goal.done ? 'check' : 'next')}</button>`
        )
        .join('')
      break
    case 'queue':
      heading = t.queue
      body =
        (c.queue.length ? c.queue.map((j) => jobRow(j, g)).join('') : `<p>${t.free}</p>`) +
        `<button class="wide primary" data-act="build">${icon('hammer')}${t.start}</button>`
      break
    case 'economy':
      heading = t.economy
      body =
        `<p class="line"><span>${t.storage}</span><b>${t.number(cap)}</b></p>` +
        resources
          .map(
            (k) => `<div class="resource"><div class="line"><b>${artResource[k]}${t.resources[k]}</b>
        <span class="income">${t.hourly(hour[k])}</span></div>
        <progress id="capacity-${k}" value="${c.stock[k]}" max="${cap}"></progress>
        <div class="line"><span id="total-${k}">${t.number(c.stock[k])} / ${t.number(cap)}</span><span id="limit-${k}">${c.stock[k] === cap ? t.storageFull : ''}</span></div></div>`
          )
          .join('') +
        `<p>${t.resourceTip}</p>`
      break
    case 'journal':
      heading = t.journal
      body = g.events.length
        ? g.events
            .slice()
            .reverse()
            .map(
              (e) =>
                `<div class="entry">${thumb(e.kind)}<div><small>${t.history[e.type]}</small><b>${e.type === 'renamed' ? c.name : t.buildings[e.kind] + ' · ' + t.level(e.level)}</b></div></div>`
            )
            .join('')
        : `<p>${t.noEvents}</p>`
      break
    case 'site':
      if (!site) break
      heading = t.landmarks[site.type]
      body = `${site.type === 'fort' || site.type === 'spire' ? `<div class="illustration"><img class="thumb" alt="" src="${picture(site.type)}"></div>` : artResource[site.type]}
        <h3>${t.siteNeutral}</h3><div class="line">${t.biomes[terrain(site.x, site.y)]}<span>X ${site.tile.x} · Y ${site.tile.y}</span></div><p>${t.localMap}</p>`
      break
    case 'settings':
      heading = t.settings
      body = `<h3>${t.view}</h3>${setting('names', t.showNames, view.names)}${setting('motion', t.reduced, view.reduced)}
      ${document.fullscreenEnabled ? `<button class="wide" data-act="screen">${icon('expand')}${document.fullscreenElement ? t.exitFullscreen : t.fullscreen}</button>` : ''}
      <h3>${t.controls}</h3><p>${t.help}</p><p class="keys">${t.keys}</p>
      <h3>${t.solo}</h3><p>${t.local}</p><button class="wide" data-act="save">${t.saveNow}</button><button class="wide" data-act="export">${t.backup}</button>
      <button class="wide" data-act="import">${t.load}</button>
      <input id="upload" type="file" accept=".json,application/json" hidden>
      <small class="version">${t.caption}</small>`
  }
  return `<div class="panelHead"><h2>${heading}</h2>${btn('close', t.close, 'close', 'square')}</div><div id="body">${body}</div>`
}
