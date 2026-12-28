'use strict';
const glyphs = {
  cloud:'M6 19a4.5 4.5 0 1 1-.4-9 6 6 0 0 1 11.7 1 4 4 0 1 1 .7 8ZM18 3V1m3 8h2m-2-4 1-1',
  checkBox:'M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h8M8 11l4 4L22 4',
  check:'M4 12l5 5 11-11',
  note:'M4 6q0-3 3-3h10q3 0 3 3v9l-6 6H7q-3 0-3-3ZM14 21v-4q0-2 2-2h4M8 8h8M8 12h4',
  cog:'M9.5 2.2h5l.6 2.3 2 .95 2.35-.65 2.4 4.2-1.75 1.8v2.4l1.75 1.8-2.4 4.2-2.35-.65-2 .95-.6 2.3h-5l-.6-2.3-2-.95-2.35.65-2.4-4.2 1.75-1.8v-2.4L2.15 9l2.4-4.2 2.35.65 2-.95ZM15.6 12a3.6 3.6 0 1 0-7.2 0 3.6 3.6 0 1 0 7.2 0',
  tune:'M4 7h3m5 0h8M4 17h8m5 0h3M12 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0m5 10a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0',
  image:'M6 3.5h12q3 0 3 3v11q0 3-3 3H6q-3 0-3-3v-11q0-3 3-3ZM3 17l5-5 4 4 3-3 6 6M16 8a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 1 1 2.2 0',
  play:'M7 4v16l13-8Z',pause:'M8 5v14M16 5v14',next:'M5 5v14l11-7ZM19 5v14',
  spark:'M10.5 3.5Q12 11 19 12.5q-7 1-8.5 9Q9 14 2 12.5q7-1.5 8.5-9ZM19 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
  search:'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0M16 16l5 5',
  expand:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  plus:'M12 4v16M4 12h16',down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',x:'M6 6l12 12M18 6 6 18',
  up:'M12 20V4m-7 7 7-7 7 7',external:'M14 4h6v6M10 14 20 4M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3M5 9l-3 3 3 3m4 4 3 3 3-3',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM14 14h7v7h-7ZM3 14h7v7H3Z',
  folder:'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z',
  dots:'M5 12h.1m6.9 0h.1m6.9 0h.1',
  copy:'M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2ZM15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1',
  stop:'M6 6h12v12H6Z'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+glyphs[name]+'"/></svg>';
const marks = {
  x:'<path fill="#fff" fill-rule="evenodd" d="M1 1.5h6.45l5.67 7.59 6.6-7.59h2.56l-7.98 9.17L23 22.5h-6.45l-6.18-8.29-7.2 8.29H.6l8.57-9.86ZM4.56 3.3l12.9 17.4h2L6.55 3.3Z"/>',
  chatgpt:'<g transform="translate(12 12)" fill="none" stroke="#15151b" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+
    Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+')" d="M-2.9-1.674 4.29-5.825 8.145-3.6A5.78 5.78 0 0 1 6.94 6.94"/>').join('')+'</g>',
  translate:'<g stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
    '<path d="M9 5h12q1.5 0 1.5 1.5v15Q22.5 23 21 23H9Z" fill="var(--paper,#eef2fa)" stroke="var(--sheet,#8995a9)"/>'+
    '<path d="M14 11h6m-3-2v2m1.9 0q-.5 4.5-4.8 7.5m1.1-5.4q1.1 3.2 4.8 5.4" fill="none" stroke="var(--sheet,#58677d)"/>'+
    '<path d="M2.5 1H10l3 16H2.5Q1 17 1 15.5v-13Q1 1 2.5 1Z" fill="var(--sheet,#4285f4)" stroke="var(--sheet,#4285f4)"/>'+
    '<path d="M8.9 6.2A3.75 3.75 0 1 0 10.2 9H6.9" fill="none" stroke="var(--letter,white)" stroke-width="1.8"/></g>',
  google:'<path fill="#4285f4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.53 5.53 0 0 1-2.39 3.62v3.01h3.87c2.27-2.1 3.58-5.2 3.58-8.82Z"/><path fill="#34a853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3.01A7.3 7.3 0 0 1 5.16 14.3H1.15v3.1A12 12 0 0 0 12 24Z"/><path fill="#fbbc05" d="M5.16 14.3a7.25 7.25 0 0 1 0-4.6V6.59H1.15a12 12 0 0 0 0 10.82Z"/><path fill="#ea4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.45-3.45A11.56 11.56 0 0 0 12 0 12 12 0 0 0 1.15 6.59l4.01 3.11A7.18 7.18 0 0 1 12 4.77Z"/>',
  github:'<path fill="#191921" d="M12 .4a11.8 11.8 0 0 0-3.73 23c.59.1.8-.26.8-.57v-2.18c-3.28.71-3.97-1.4-3.97-1.4-.54-1.36-1.3-1.73-1.3-1.73-1.06-.72.08-.71.08-.71 1.19.09 1.81 1.22 1.81 1.22 1.05 1.8 2.76 1.28 3.43.98.11-.76.42-1.28.75-1.58-2.62-.3-5.37-1.31-5.37-5.83 0-1.29.46-2.34 1.22-3.17-.12-.3-.53-1.5.11-3.12 0 0 1-.32 3.25 1.2a11.4 11.4 0 0 1 5.92 0c2.25-1.52 3.24-1.2 3.24-1.2.65 1.62.24 2.82.12 3.12a4.55 4.55 0 0 1 1.21 3.17c0 4.53-2.75 5.53-5.38 5.82.42.37.8 1.09.8 2.2v3.2c0 .31.22.68.81.57A11.8 11.8 0 0 0 12 .4Z"/>',
  bilibili:'<g fill="none" stroke="white" stroke-width="2.15" stroke-linecap="round"><rect x="1.7" y="5.5" width="20.6" height="15.9" rx="4.3"/><path d="m7 1.5 4 4m6-4-4 4M7 11v3m10-3v3"/></g>',
  youtube:'<rect x=".1" y="3.6" width="23.8" height="16.8" rx="5" fill="#f03"/><path d="M10 8.4v7.2l6.2-3.6" fill="white"/>',
  gmail:'<path d="M0 5q1-4 4-2l8 6 8-6q4-1 4 2l-4 6-8 6-8-6" fill="#ea4335"/><path d="M0 6l5 4v12H2q-2 0-2-2" fill="#4285f4"/><path d="M24 6l-5 4v12h3q2 0 2-2" fill="#34a853"/><path d="M0 5q1-4 4-2l1 1v7L0 7" fill="#c5221f"/><path d="M24 5q-1-4-4-2l-1 1v7l5-4" fill="#fbbc04"/>',
  figma:'<path d="M12 0H8a4 4 0 0 0 0 8h4Z" fill="#f24e1e"/><path d="M12 0h4a4 4 0 0 1 0 8h-4Z" fill="#ff7262"/><circle cx="16" cy="12" r="4" fill="#1abcfe"/><path d="M12 8H8a4 4 0 0 0 0 8h4Z" fill="#a259ff"/><path d="M12 16H8a4 4 0 1 0 4 4Z" fill="#0acf83"/>',
  notion:'<path d="m2 2 15-1 5 3v17L6 23l-4-4ZM2 2l4 4 16-2M6 6v17" fill="none" stroke="#171719" stroke-linejoin="round" stroke-width="1.5"/><path d="M8 9v-1l4-.4 5 8V8h-1V7l4-.4v1h-1V19l-2.4.2L11 11v7h1v1l-4 .4v-1h1V9Z" fill="#171719"/>',
  zhihu:'<text x="12" y="20" text-anchor="middle" font-size="21" font-family="sans-serif" font-weight="500" fill="white">知</text>'
};
const brand = key => Object.hasOwn(marks,key) ? '<svg aria-hidden="true" viewBox="0 0 24 24">'+marks[key]+'</svg>' : '';
Object.assign(glyphs,{
  palette:'M12 2a10 10 0 0 0 0 20c2.5 0 3.1-1.9 2-3.4-1-1.5-.1-3.6 2-3.6h2a4 4 0 0 0 4-4c0-5-4.8-9-10-9ZM7 11h.1M10 7h.1M15 7h.1M18 10h.1',
  moon:'M21 14a9.5 9.5 0 0 1-11-11 9.5 9.5 0 1 0 11 11Z',
  sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  system:'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM8 21h8m-4-3v3',
  pencil:'m14 5 5 5M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1Z',
  eye:'M2 12q10-16 20 0-10 16-20 0ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
  lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  layout:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 9h18m-7 0v12',
  clock:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M12 6v6l4 2',
  calendar:'M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16M8 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  timer:'M21 14a9 9 0 1 0-18 0 9 9 0 0 0 18 0M12 10v4l3 2M9 2h6m3 5 2-2',
  type:'M4 8V4h16v4M12 4v16m-4 0h8',undo:'M8 4 3 9l5 5M4 9h10a5.5 5.5 0 1 1 0 11H9',
  redo:'m16 4 5 5-5 5m4-5H10a5.5 5.5 0 1 0 0 11h5',
  trash:'M4 6h16m-14 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  back:'M15 5l-7 7 7 7',resize:'M8 19 19 8m0 6-5 5',download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5'
});
