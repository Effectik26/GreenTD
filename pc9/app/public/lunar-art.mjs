const icons={
 crown:'<path d="M4 12 15 20 24 5 33 20 44 12 39 36H9ZM9 39H39V43H9Z"/><path d="M24 16 29 24 24 32 19 24Z" fill="url(#lunar-jade)"/>',
 star:'<path d="M24 0 28 17 40 8 31 20 48 24 31 28 40 40 28 31 24 48 20 31 8 40 17 28 0 24 17 20 8 8 20 17Z"/><circle cx="24" cy="24" r="8" fill="url(#lunar-jade)"/>',
 heart:'<path d="M24 43 4 23C-6 6 14-1 24 12 34-1 54 6 44 23Z" stroke="#ffbf84" stroke-width="2" fill="url(#lunar-ruby)"/><path d="M8 19Q8 7 19 12L14 14Z" fill="#fff4df"/>',
 coin:'<ellipse cx="24" cy="24" rx="20" ry="21" stroke="#fff09c" stroke-width="1.4"/><circle cx="24" cy="24" r="15" stroke="#744217" stroke-width="2" fill="#a66c24"/><path d="M24 10 33 24 24 37 15 24Z"/>',
 crystal:'<path d="M13 8 29 2 42 17 24 46 6 21Z" fill="url(#lunar-purple)" stroke="#efcfff" stroke-width="1.4"/><path d="M13 8 23 17 29 2 34 16 24 46 21 19 6 21Z" fill="#ffffff73"/><path d="M23 17 34 16 42 17 24 46Z" fill="#7431ac88"/>',
 tower:'<path d="M7 4H15V11H20V4H28V11H33V4H41V16L36 21H12L7 16ZM13 23H35L38 38 42 39V44H28V35Q24 29 20 35V44H6V39L10 38Z"/><path d="M22 24H26V30H22Z" fill="#102731"/>',
 swords:'<g id="blade"><path d="M3 2 13 5 36 32 32 36 5 13Z" fill="url(#lunar-steel)" stroke="#fdf1c6"/><path d="M3 2 32 34 7 12Z" fill="#304557"/><path d="M24 39 25 34 35 24 41 24 35 32 44 40 45 46 39 44 31 35Z"/></g><g transform="translate(48 0) scale(-1 1)"><path d="M3 2 13 5 36 32 32 36 5 13Z" fill="url(#lunar-steel)" stroke="#fdf1c6"/><path d="M3 2 32 34 7 12Z" fill="#506577"/><path d="M24 39 25 34 35 24 41 24 35 32 44 40 45 46 39 44 31 35Z"/></g>',
 bag:'<path d="M16 11C16-2 32-2 32 11H38L43 20H5L10 11ZM20 11H28Q24 0 20 11ZM6 22H18V31H30V22H42V42H6ZM21 22H27V28H21Z"/>',
 chart:'<path d="M6 22H15V42H6ZM20 6H29V42H20ZM34 15H43V42H34Z"/>',
 sun:'<path d="M24 0 28 10 36 3 35 14 45 12 38 21 48 24 38 28 45 36 35 35 36 45 28 38 24 48 20 38 12 45 13 35 3 36 10 28 0 24 10 20 3 12 13 13 12 3 20 10Z"/><circle cx="24" cy="24" r="11" fill="#ffe4a0" stroke="#864819" stroke-width="2"/>',
 lock:'<path d="M10 19H38V43H10Z"/><path d="M15 20V12C15-1 33-1 33 12V20" stroke="#d3b077" stroke-width="4" fill="none"/><path d="M24 25 28 30 24 38 20 30Z" fill="#241d18"/>',
 settings:'<path d="M19 2H29L30 8 35 11 40 9 46 17 41 22 41 27 46 32 40 40 34 37 30 40 29 46H19L18 40 14 37 8 40 2 32 7 27 7 21 2 16 8 8 14 11 18 8ZM24 15A9 9 0 1 0 24 33A9 9 0 1 0 24 15" fill-rule="evenodd"/>',
 flag:'<path d="M8 4H12V45H8ZM14 8C24-2 31 16 44 6V29C27 36 24 18 14 30Z"/>',
 shield:'<path d="M24 2 43 9 39 30 24 46 9 30 5 9Z"/><path d="M24 8 37 13 34 27 24 39 14 27 11 13Z" fill="#153b47"/><path d="M24 11 30 22 24 34 18 22Z" fill="url(#lunar-jade)"/>'
}
export const lunarIcon=n=>`<svg class="ico" viewBox="0 0 48 48" fill="url(#lunar-g)" aria-hidden="true">${icons[n]}</svg>`
export const frame = `<section id="lunar-window" ><div class="face"></div>
<svg class="edge crest"><use href="#lunar-diadem"/></svg>
<svg class="edge corner nw"><use href="#lunar-filigree"/></svg><svg class="edge corner ne"><use href="#lunar-filigree"/></svg><svg class="edge corner sw"><use href="#lunar-filigree"/></svg><svg class="edge corner se"><use href="#lunar-filigree"/></svg>
<svg class="edge bottomSeal" viewBox="0 0 182 42"><use href="#lunar-side" transform="translate(91 21) rotate(90) scale(.76 .7)"/></svg>
<div id="lunar-content"></div><button class="close" title="Закрыть · Esc" data-a="profileMatchClose" aria-label="Закрыть"><svg><use href="#lunar-close"/></svg></button></section>`;
export function hero(){
 return `<aside class="portrait">${Array.from({length:15},(_,i)=>`<i class="spark" style="left:${(i*47)%93}%;bottom:${(i*23)%60}%;animation-delay:-${i*.78}s"></i>`).join('')}<div class="name"><svg class="badge"><use href="#lunar-rank"/></svg><h1></h1><div class="flourish"></div></div></aside><div class="seam"><svg><use href="#lunar-side"/></svg></div>`
}
export const title=(t,i)=>`<div class="title">${lunarIcon(i)}<h2>${t}</h2></div>`
export const rule=(t,action='')=>`<div class="rule">${t}${action}</div>`
export const pair=(t,v)=>`<div class="row"><span>${t}</span><b>${v}</b></div>`
export const trim = '<svg aria-hidden="true" class="trim"><use href="#lunar-filigree"/></svg><svg aria-hidden="true" class="trim right"><use href="#lunar-filigree"/></svg>';
