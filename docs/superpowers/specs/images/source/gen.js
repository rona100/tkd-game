// Renders design-doc images. Pick one with the URL hash: #screen, #moves, #hits, #screens, #stages
const NS = 'http://www.w3.org/2000/svg';
const POSE = {
  guard: { dx: 0, dy: 0, t: 5, h: -5, fT: 25, fS: -10, fF: -3, nT: -20, nS: 18, nF: 2, faU: -20, faF: -120, naU: -40, naF: -100 },
  block: { dx: 0, dy: 4, t: 0, h: 0, fT: 27, fS: -14, fF: 0, nT: -22, nS: 22, nF: 0, faU: -8, faF: -150, naU: -20, naF: -150 },
  punch: { dx: 6, dy: 0, t: 12, h: -10, fT: 30, fS: -8, fF: -3, nT: -25, nS: 20, nF: 2, faU: -20, faF: -120, naU: -95, naF: 5 },
  body: { dx: 10, dy: -4, t: -25, h: 20, fT: 8, fS: 0, fF: -8, nT: -100, nS: -5, nF: 90, faU: 15, faF: -130, naU: 55, naF: -60 },
  head: { dx: 10, dy: -6, t: -38, h: 30, fT: 10, fS: 0, fF: -10, nT: -125, nS: -8, nF: 90, faU: 20, faF: -130, naU: 65, naF: -55 },
  push: { dx: 6, dy: -2, t: -15, h: 12, fT: 8, fS: 0, fF: -8, nT: -90, nS: 0, nF: 0, faU: 15, faF: -130, naU: 30, naF: -80 },
  step: { dx: 0, dy: -2, t: 8, h: -8, fT: 15, fS: -4, fF: -3, nT: -30, nS: 22, nF: 8, faU: -20, faF: -120, naU: -40, naF: -100 },
  hit: { dx: -10, dy: -2, t: -18, h: 12, fT: 32, fS: -12, fF: -4, nT: -12, nS: 12, nF: 2, faU: -5, faF: -105, naU: 0, naF: -85 },
};

function drawFighter(parent, team, x, hipY, facing, p, scale = 1) {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = fighter(team);
  parent.appendChild(g);
  const j = {};
  g.querySelectorAll('[data-j]').forEach(n => j[n.dataset.j] = n);
  g.setAttribute('transform', `translate(${x + p.dx * facing * scale},${hipY + p.dy * scale}) scale(${facing * scale},${scale})`);
  j.fT.setAttribute('transform', `rotate(${p.fT})`);
  j.fS.setAttribute('transform', `translate(0,58) rotate(${p.fS})`);
  j.fF.setAttribute('transform', `translate(0,57) rotate(${p.fF})`);
  j.nT.setAttribute('transform', `rotate(${p.nT})`);
  j.nS.setAttribute('transform', `translate(0,58) rotate(${p.nS})`);
  j.nF.setAttribute('transform', `translate(0,57) rotate(${p.nF})`);
  j.t.setAttribute('transform', `rotate(${p.t})`);
  j.h.setAttribute('transform', `translate(2,-100) rotate(${p.h})`);
  j.faU.setAttribute('transform', `translate(2,-66) rotate(${p.faU})`);
  j.faF.setAttribute('transform', `translate(0,40) rotate(${p.faF})`);
  j.naU.setAttribute('transform', `translate(2,-66) rotate(${p.naU})`);
  j.naF.setAttribute('transform', `translate(0,40) rotate(${p.naF})`);
  return j;
}

const FONT = `font-family="Arial, Helvetica, sans-serif"`;
const txt = (x, y, s, size = 14, extra = '') => `<text x="${x}" y="${y}" ${FONT} font-size="${size}" ${extra}>${s}</text>`;

function arena(w = 480) {
  return `
    <rect width="${w}" height="320" fill="#f2f4f7"/>
    <rect x="0" y="232" width="${w}" height="18" fill="#cfd6df"/>
    <polygon points="0,250 ${w},250 ${w},320 0,320" fill="#2f6fb5" stroke="${INK}" stroke-width="2"/>
    <polygon points="70,256 410,256 452,316 28,316" fill="#3d84d0" stroke="#ffd23f" stroke-width="3"/>`;
}
function scoreboard(x, y, red, blue, round, clock, redWon, blueWon) {
  const dots = (n, cx, color) => [0, 1].map(i => `<circle cx="${cx + i * 12}" cy="${y + 46}" r="4.5" fill="${i < n ? color : 'none'}" stroke="${color}" stroke-width="2"/>`).join('');
  return `
    <g transform="translate(${x},${y})">
      <rect width="140" height="34" rx="5" fill="#0b0b0b" stroke="${INK}" stroke-width="2"/>
      <rect x="3" y="3" width="42" height="28" rx="3" fill="#e8322f"/>
      <rect x="95" y="3" width="42" height="28" rx="3" fill="#2f62d9"/>
      ${txt(24, 24, red, 19, 'font-weight="bold" fill="#fff" text-anchor="middle"')}
      ${txt(116, 24, blue, 19, 'font-weight="bold" fill="#fff" text-anchor="middle"')}
      ${txt(70, 14, 'ROUND ' + round, 8, 'fill="#aaa" text-anchor="middle"')}
      ${txt(70, 28, clock, 12, 'font-weight="bold" fill="#ffd23f" text-anchor="middle"')}
    </g>
    ${dots(redWon, x + 12, '#e8322f')}${dots(blueWon, x + 116, '#2f62d9')}`;
}
const speedLines = `
  <g fill="none" stroke-linecap="round">
    <path d="M196,232 Q286,230 316,134" stroke="${INK}" stroke-width="3"/>
    <path d="M210,240 Q292,236 326,150" stroke="${INK}" stroke-width="2"/>
    <path d="M188,220 Q276,214 304,128" stroke="${INK}" stroke-width="1.6"/>
  </g>`;
const flash = (x, y) => `<polygon transform="translate(${x},${y})" points="0,-22 5,-8 20,-10 10,1 18,15 2,9 -8,20 -6,5 -21,-2 -6,-7" fill="#ffe066" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;

function callout(x, y, w, title, body, tx, ty) {
  return `
    <line x1="${x}" y1="${y + 18}" x2="${tx}" y2="${ty}" stroke="#5b6573" stroke-width="1.6" stroke-dasharray="4 3"/>
    <circle cx="${tx}" cy="${ty}" r="4" fill="#5b6573"/>
    <rect x="${x}" y="${y}" width="${w}" height="${body ? 50 : 30}" rx="6" fill="#fff" stroke="#5b6573" stroke-width="1.4"/>
    ${txt(x + 10, y + 20, title, 13, 'font-weight="bold" fill="#1d2430"')}
    ${body ? txt(x + 10, y + 39, body, 11.5, 'fill="#4a5361"') : ''}`;
}

function render(name) {
  const svg = document.getElementById('out');
  if (name === 'screen') {
    svg.setAttribute('viewBox', '0 0 820 360'); svg.setAttribute('width', 1640); svg.setAttribute('height', 720);
    svg.innerHTML = `<rect width="820" height="360" fill="#ffffff"/>
      <g transform="translate(20,20)" id="ar">
        <clipPath id="clipA"><rect width="480" height="320" rx="6"/></clipPath>
        <g clip-path="url(#clipA)" id="arIn">${arena()}${speedLines}</g>
        <rect width="480" height="320" rx="6" fill="none" stroke="${INK}" stroke-width="2"/>
        ${scoreboard(170, 8, 5, 3, 2, '1:24', 1, 0)}
      </g>`;
    const ar = svg.querySelector('#arIn');
    drawFighter(ar, 'red', 170, 168, 1, POSE.body);
    drawFighter(ar, 'blue', 330, 168, -1, POSE.hit);
    ar.insertAdjacentHTML('beforeend', flash(312, 132));
    svg.insertAdjacentHTML('beforeend',
      callout(530, 14, 270, 'Scoreboard', 'points, round, clock; dots = rounds won', 470, 38) +
      callout(530, 84, 270, 'You: the red fighter', 'keyboard controls, always on the left', 220, 120) +
      callout(530, 154, 270, 'Computer: the blue fighter', 'Easy, Medium or Hard', 360, 150) +
      callout(530, 224, 270, 'Hit flash and speed lines', 'show a kick that scored', 332, 152) +
      callout(530, 294, 270, 'Mat edge', 'fighters cannot step past it', 470, 300));
  }

  if (name === 'moves') {
    const moves = [
      ['step', '← / →', 'Step', 'back / forward, in and out of range'],
      ['block', '↓ hold', 'Arm block', 'stops body and head attacks'],
      ['punch', 'Z', 'Punch', 'fast, short; 1 point to body'],
      ['body', 'X', 'Body kick', 'roundhouse; 2 points'],
      ['head', 'C', 'Head kick', 'slower, riskier; 3 points'],
      ['push', 'V', 'Push kick', 'pushes back; 2 on protector'],
    ];
    const W = 260, H = 330;
    svg.setAttribute('viewBox', `0 0 ${W * 3} ${H * 2}`); svg.setAttribute('width', W * 6); svg.setAttribute('height', H * 4);
    svg.innerHTML = `<rect width="${W * 3}" height="${H * 2}" fill="#fff"/>`;
    moves.forEach(([pose, key, title, note], i) => {
      const ox = (i % 3) * W, oy = Math.floor(i / 3) * H;
      svg.insertAdjacentHTML('beforeend', `
        <g transform="translate(${ox},${oy})">
          <rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="10" fill="#f2f4f7" stroke="#cfd6df" stroke-width="1.5"/>
          <rect x="8" y="232" width="${W - 16}" height="${H - 240}" fill="#e3e8ef"/>
          <line x1="8" y1="232" x2="${W - 8}" y2="232" stroke="#b9c2ce" stroke-width="1.5"/>
          <g id="m${i}"></g>
          <rect x="${W - 28 - (key.length > 2 ? 70 : 34)}" y="250" width="${key.length > 2 ? 70 : 34}" height="30" rx="6" fill="#1d2430"/>
          ${txt(W - 28 - (key.length > 2 ? 35 : 17), 271, key, 15, 'font-weight="bold" fill="#fff" text-anchor="middle"')}
          ${txt(20, 268, title, 17, 'font-weight="bold" fill="#1d2430"')}
          ${txt(20, 292, note, 13, 'fill="#4a5361"')}
        </g>`);
      drawFighter(svg.querySelector('#m' + i), 'red', 80, 140, 1, POSE[pose], 0.78);
    });
  }

  if (name === 'hits') {
    svg.setAttribute('viewBox', '0 0 820 400'); svg.setAttribute('width', 1640); svg.setAttribute('height', 800);
    svg.innerHTML = `<rect width="820" height="400" fill="#fff"/>
      <g transform="translate(20,10)"><clipPath id="clipH"><rect width="480" height="320" rx="6"/></clipPath>
      <g clip-path="url(#clipH)" id="hIn">${arena()}</g>
      <rect width="480" height="320" rx="6" fill="none" stroke="${INK}" stroke-width="2"/></g>`;
    const hIn = svg.querySelector('#hIn');
    const red = drawFighter(hIn, 'red', 150, 168, 1, POSE.guard);
    drawFighter(hIn, 'blue', 330, 168, -1, POSE.body);
    red.t.insertAdjacentHTML('beforeend', `<rect x="-24" y="-67" width="49" height="64" rx="8" fill="rgba(255,210,0,.35)" stroke="#e0a800" stroke-width="2.5" stroke-dasharray="6 4"/>`);
    red.h.insertAdjacentHTML('beforeend', `<circle r="22" fill="rgba(160,90,255,.25)" stroke="#7a3fe0" stroke-width="2.5" stroke-dasharray="6 4"/>`);
    hIn.insertAdjacentHTML('beforeend', `<circle cx="207" cy="135" r="13" fill="rgba(0,200,120,.3)" stroke="#00a060" stroke-width="2.5" stroke-dasharray="5 3"/>`);
    svg.insertAdjacentHTML('beforeend',
      callout(530, 20, 270, 'Head area (head guard)', 'kick here = 3 points', 172, 80) +
      callout(530, 90, 270, 'Body area (chest protector)', 'kick = 2 points, punch = 1 point', 184, 138) +
      callout(530, 160, 270, 'Striking part: foot or fist', 'only counts in the "active" phase', 228, 148) +
      callout(530, 230, 270, 'Blocking?', 'an arm block stops it: no points', 530, 248));
    // timeline
    const seg = [['Wind-up', 'can\'t hit yet', 8, '#9aa4b2'], ['Active', 'can hit', 4, '#2fb36b'], ['Recovery', 'open to a counter', 14, '#e8a33a']];
    let x = 20; const unit = 30, y = 352;
    svg.insertAdjacentHTML('beforeend', txt(20, 344, 'Every attack (example: body kick, timings tuned while playing):', 13, 'font-weight="bold" fill="#1d2430"'));
    seg.forEach(([n, d, len, c]) => {
      const w = len * unit * 0.95;
      svg.insertAdjacentHTML('beforeend', `<rect x="${x}" y="${y}" width="${w}" height="38" rx="5" fill="${c}"/>
        ${txt(x + 10, y + 17, n, 13, 'font-weight="bold" fill="#fff"')}${txt(x + 10, y + 32, d, 11, 'fill="#fff"')}`);
      x += w + 4;
    });
  }

  if (name === 'screens') {
    svg.setAttribute('viewBox', '0 0 1232 300'); svg.setAttribute('width', 2464); svg.setAttribute('height', 600);
    const frame = (x, title) => `<rect x="${x}" y="30" width="260" height="190" rx="8" fill="#f2f4f7" stroke="${INK}" stroke-width="2"/>${txt(x + 130, 20, title, 15, 'font-weight="bold" fill="#1d2430" text-anchor="middle"')}`;
    const btn = (x, y, w, s, on) => `<rect x="${x}" y="${y}" width="${w}" height="24" rx="5" fill="${on ? '#2f62d9' : '#fff'}" stroke="#2f62d9" stroke-width="1.5"/>${txt(x + w / 2, y + 16, s, 11.5, `font-weight="bold" fill="${on ? '#fff' : '#2f62d9'}" text-anchor="middle"`)}`;
    const arrow = (x) => `<path d="M${x},125 L${x + 24},125" stroke="#5b6573" stroke-width="3"/><path d="M${x + 24},117 L${x + 36},125 L${x + 24},133 Z" fill="#5b6573"/>`;
    const keyRow = (x, y, k, label) => `<rect x="${x}" y="${y}" width="34" height="17" rx="3" fill="#1d2430"/>${txt(x + 17, y + 12.5, k, 10, 'font-weight="bold" fill="#fff" text-anchor="middle"')}${txt(x + 40, y + 12.5, label, 10.5, 'fill="#1d2430"')}`;
    const X1 = 10, X2 = 330, X3 = 650, X4 = 960;
    svg.innerHTML = `<rect width="1232" height="300" fill="#fff"/>
      ${frame(X1, '1. Title')}
      ${txt(X1 + 130, 72, 'TAEKWONDO', 24, `font-weight="900" fill="${INK}" text-anchor="middle"`)}
      ${txt(X1 + 130, 92, 'Sparring', 14, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X1 + 130, 116, 'Level', 11, 'fill="#4a5361" text-anchor="middle"')}
      ${btn(X1 + 25, 122, 66, 'Easy', false)}${btn(X1 + 97, 122, 66, 'Medium', true)}${btn(X1 + 169, 122, 66, 'Hard', false)}
      ${btn(X1 + 25, 160, 100, 'START', true)}${btn(X1 + 135, 160, 100, 'How to play', false)}
      ${arrow(X1 + 270)}
      ${frame(X2, '2. How to play')}
      ${txt(X2 + 14, 50, 'Controls', 12, 'font-weight="bold" fill="#1d2430"')}
      ${keyRow(X2 + 14, 56, '← →', 'move')}${keyRow(X2 + 14, 76, '↓', 'block (hold)')}${keyRow(X2 + 14, 96, 'Z', 'punch')}
      ${keyRow(X2 + 134, 56, 'X', 'body kick')}${keyRow(X2 + 134, 76, 'C', 'head kick')}${keyRow(X2 + 134, 96, 'V', 'push kick')}
      ${txt(X2 + 14, 134, 'Scoring', 12, 'font-weight="bold" fill="#1d2430"')}
      ${txt(X2 + 14, 150, 'punch body 1 · kick body 2 · kick head 3', 10.5, 'fill="#1d2430"')}
      ${txt(X2 + 14, 166, '3 rounds of 60 s, first to win 2 rounds', 10.5, 'fill="#1d2430"')}
      ${txt(X2 + 14, 186, 'Tip: kicks score more but leave you open', 10.5, 'fill="#4a5361" font-style="italic"')}
      ${btn(X2 + 190, 190, 56, 'Back', false)}
      ${arrow(X2 + 270)}
      ${frame(X3, '3. Fight')}
      <g transform="translate(${X3 + 2},32) scale(0.535,0.583)"><clipPath id="clipS"><rect width="480" height="320"/></clipPath><g clip-path="url(#clipS)" id="sIn">${arena()}</g></g>
      ${arrow(X3 + 270)}
      ${frame(X4, '4. Result')}
      ${txt(X4 + 130, 80, 'RED WINS', 26, `font-weight="900" fill="#e8322f" text-anchor="middle"`)}
      ${txt(X4 + 130, 104, 'Rounds 2 – 1', 14, 'fill="#1d2430" text-anchor="middle"')}
      ${txt(X4 + 130, 128, 'R1  7–4    R2  3–6    R3  9–5', 12, 'fill="#4a5361" text-anchor="middle"')}
      ${btn(X4 + 18, 160, 108, 'Play again', true)}${btn(X4 + 134, 160, 108, 'Change level', false)}
      ${txt(X1 + 130, 250, 'Pick the computer\'s level,', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X1 + 130, 268, 'or read How to play first', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X2 + 130, 250, 'Keys, scoring and tips', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X2 + 130, 268, 'on one screen', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X3 + 130, 250, 'Key hints at the bottom,', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X3 + 130, 268, '"+2" when a hit scores', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X4 + 130, 250, 'Play again, or back', 13, 'fill="#4a5361" text-anchor="middle"')}
      ${txt(X4 + 130, 268, 'to the title', 13, 'fill="#4a5361" text-anchor="middle"')}`;
    const sIn = svg.querySelector('#sIn');
    sIn.insertAdjacentHTML('beforeend', scoreboard(170, 8, 2, 0, 1, '0:48', 0, 0));
    drawFighter(sIn, 'red', 170, 168, 1, POSE.body);
    drawFighter(sIn, 'blue', 330, 168, -1, POSE.hit);
    sIn.insertAdjacentHTML('beforeend', flash(312, 132) +
      `<rect x="96" y="46" width="56" height="34" rx="6" fill="#e8322f" stroke="${INK}" stroke-width="2"/>${txt(124, 71, '+2', 22, 'font-weight="900" fill="#fff" text-anchor="middle"')}` +
      `<rect x="0" y="288" width="480" height="32" fill="rgba(0,0,0,.78)"/>${txt(240, 309, '← → move · ↓ block · Z punch · X body · C head · V push', 14, 'fill="#fff" text-anchor="middle" font-weight="bold"')}`);
  }

  if (name === 'stages') {
    const st = [
      ['1', 'First playable', 'step, guard, arm block,\npunch, body kick,\nhead kick, push kick', '#2f62d9', 'block'],
      ['2', 'More defense', 'leg block,\nhand push', '#4a7fe0', 'block'],
      ['3', 'Side-view kicks', 'front, side, axe,\nhook, crescent;\ndirection + key', '#6b5fd6', 'head'],
      ['4', 'Turning kicks', 'back kick,\nspinning back kick;\nbonus points', '#8f4fc9', 'body'],
      ['5', 'Jumping kicks', 'tornado kick,\nflying side kick', '#b2459e', 'head'],
      ['6', 'Go online', 'free website,\nonline vs player,\nmaybe mobile app', '#d0476b', null],
    ];
    const W = 150;
    svg.setAttribute('viewBox', `0 0 ${W * 6 + 20} 300`); svg.setAttribute('width', (W * 6 + 20) * 2); svg.setAttribute('height', 600);
    svg.innerHTML = `<rect width="${W * 6 + 20}" height="300" fill="#fff"/><line x1="40" y1="46" x2="${W * 6 - 20}" y2="46" stroke="#cfd6df" stroke-width="6"/>`;
    st.forEach(([n, title, body, c, pose], i) => {
      const x = 10 + i * W;
      svg.insertAdjacentHTML('beforeend', `
        <circle cx="${x + W / 2}" cy="46" r="22" fill="${c}" stroke="${INK}" stroke-width="2"/>
        ${txt(x + W / 2, 53, n, 20, 'font-weight="900" fill="#fff" text-anchor="middle"')}
        <rect x="${x + 6}" y="80" width="${W - 12}" height="210" rx="8" fill="${i === 0 ? '#eef4ff' : '#f6f7f9'}" stroke="${i === 0 ? c : '#cfd6df'}" stroke-width="${i === 0 ? 2.5 : 1.5}"/>
        ${txt(x + W / 2, 102, title, 13, 'font-weight="bold" fill="#1d2430" text-anchor="middle"')}
        ${body.split('\n').map((l, k) => txt(x + W / 2, 124 + k * 16, l, 11.5, 'fill="#4a5361" text-anchor="middle"')).join('')}
        <g id="st${i}"></g>`);
      if (pose) drawFighter(svg.querySelector('#st' + i), i % 2 ? 'blue' : 'red', x + W / 2 - (i % 2 ? -20 : 20), 222, i % 2 ? -1 : 1, POSE[pose], 0.5);
      else svg.insertAdjacentHTML('beforeend', `<g transform="translate(${x + W / 2},236)"><circle r="26" fill="none" stroke="${c}" stroke-width="3"/><ellipse rx="11" ry="26" fill="none" stroke="${c}" stroke-width="2"/><line x1="-26" y1="0" x2="26" y2="0" stroke="${c}" stroke-width="2"/></g>`);
    });
    svg.insertAdjacentHTML('beforeend', txt(10 + W / 2, 18, 'WE ARE HERE', 10, `font-weight="bold" fill="#2f62d9" text-anchor="middle"`));
  }
}
render(location.hash.slice(1) || 'screen');
