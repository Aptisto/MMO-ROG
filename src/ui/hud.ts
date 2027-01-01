import { t } from '../text/index.ts'
import { resources } from '../sim/balance.ts'
import { artResource, crest, icon, scroll, type Icon } from './icons.ts'

export const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const btn = (action: string, name: string, glyph: Icon, cls = 'round') =>
  `<button data-act="${action}" class="${cls}" title="${name}" aria-label="${name}">${icon(glyph)}</button>`

export function mount() {
  document.body.innerHTML = `
    <canvas id="ground" aria-hidden="true"></canvas>
    <canvas id="field" aria-label="${t.playing}" tabindex="0"></canvas>
    <div id="shade"></div>
    <header>
      <button class="plate" data-act="city" id="city">${crest}<span><b id="name"></b><small id="level"></small></span>${icon('down')}</button>
      <button class="plate" id="goods" data-act="economy" aria-label="${t.economy}">
        ${resources.map((k) => `<span title="${t.resources[k]}">${artResource[k]}<span><b id="res-${k}"></b><small id="rate-${k}"></small></span></span>`).join('')}
      </button>
      <div id="tools">${btn('journal', t.journal, 'book')}${btn('settings', t.settings, 'gear')}</div>
    </header>
    <div id="tasks">
      <button id="objective" data-act="tasks" class="plate">${scroll}<span><small>${t.goal}</small><b id="goal"></b></span>${icon('next')}</button>
      <button id="work" class="plate" data-act="queue">${icon('hammer')}<b id="workText"></b>${icon('next')}<i id="progress"></i></button>
    </div>
    <div id="atlas">
      <button id="mapframe" aria-label="${t.minimap}">
        <canvas id="mini" width="288" height="288"></canvas><i></i>
      </button>
      <button class="plate" data-act="world" id="world">${icon('world')}<span>${t.world}</span></button>
    </div>
    <nav id="controls">
      ${btn('home', t.home, 'focus')}${btn('plus', t.zoomIn, 'plus')}${btn('minus', t.zoomOut, 'minus')}
    </nav>
    <div id="lower">
      <button id="queue" data-act="queue" class="plate" title="${t.queue}">${icon('clock')}<b id="count"></b></button>
      <button id="build" data-act="build" class="primary">${icon('hammer')}${t.start}</button>
    </div>
    <div id="position" class="plate" hidden></div>
    <section id="place" class="plate" hidden>
      <div><b id="planTitle"></b><small id="reason"></small><div class="costs" id="planCost"></div></div>
      <button id="commit" data-act="confirm" class="primary"></button>${btn('cancel', t.cancel, 'close', 'square')}
    </section>
    <aside id="panel" class="plate" hidden></aside>
    <div id="toast" role="status" hidden></div>
    <div id="warning" role="alert" hidden></div>
  `
}
