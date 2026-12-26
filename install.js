// A phone browser gets this page instead of the game: what it is and how to install it. The game itself runs from the home-screen icon.
import { HEROES } from './heroes.js';

const ua = navigator.userAgent, android = /Android/.test(ua), ipad = /iPad/.test(ua) || (!android && /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const share = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
const steps = android ? ['Открой меню браузера ⋮', 'Выбери «Установить приложение» или «Добавить на главный экран»', 'Подтверди и открой игру с иконки']
  : [...(ipad ? [`Нажми ${share} «Поделиться» вверху справа`] : [`Открой меню слева от адреса и нажми ${share} «Поделиться»`, 'Нажми ⌄ «Ещё» в самом нижнем ряду']), 'Выбери «На экран „Домой“» и нажми «Добавить»', 'Открой игру с иконки'];

document.getElementById('app').remove();
const page = document.createElement('main'); page.id = 'web';
page.innerHTML = `<img src="icons/180.png" width="96" height="96" alt=""><h1>Нарва Экспресс</h1>
<p>Беги из Нарвы через Таллин, Саарбург и Лас-Вегас на Мальдивы, собирай монеты и победи пятерых боссов. ${HEROES.length}&nbsp;героев на выбор.</p>
<div class="crowd" aria-hidden="true">${HEROES.map(h => `<i style="background-image:url(heroes/${h.id}.png)"></i>`).join('')}</div>
<div id="how"><button>📲 Установить</button><p class="small">Бесплатно. Игра появится среди приложений и откроется на весь экран.</p></div>
<p class="small">Уже установил? Открывай с иконки «Нарва».</p>`;
document.body.append(page);

const how = document.getElementById('how');
const show = () => { how.innerHTML = `<b>Как установить</b><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol><p class="small">Нужен ${android ? 'Chrome' : 'Safari'}: внутри Facebook и других приложений установка не работает.</p>`; };
how.querySelector('button').onclick = async () => {
  const e = window.installPrompt; if (!e) return show(); // iPhone never lets a page ask, so show the way
  window.installPrompt = null; await e.prompt(); if ((await e.userChoice).outcome === 'dismissed') show();
};
addEventListener('appinstalled', () => { how.innerHTML = '<b>Готово!</b><p>Закрой браузер и открой «Нарву» с иконки на главном экране.</p>'; });

// the page stays upright on the phone: when the browser turns with the phone, turn it back
function upright() { const a = screen.orientation?.angle ?? window.orientation ?? 0; page.className = innerWidth > innerHeight && a % 180 ? (a === 90 ? 'left' : 'right') : ''; }
addEventListener('resize', upright); screen.orientation?.addEventListener?.('change', upright); upright();
