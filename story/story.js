// THE CHRISTMAS STORY on a page of its own (Dec 24, 2026; Mark: "definitely be a great
// shareable with the external family"). The pictures are the game's: tests/record_story.gd
// writes their drawing steps to tall.json, wide.json and broad.json, and this plays them back. What
// touching does, the music box and the Gloria are ChristmasStory's (scripts/christmas_story.gd).
(function () {
	'use strict';
	const $ = (id) => document.getElementById(id);
	const canvas = $('picture'), ctx = canvas.getContext('2d'), stage = $('stage');
	const tag = new URL(document.currentScript.src).search;
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let book, sets = {}, set, page = 0, parts = [], stars = [], rings = [], scale = 1, left = 0, top0 = 0, wide = 870, dpr = 1;
	let gift = null, allOpen = false, glory = 0, sung = 0, walked = 0, turning = false, began = performance.now();

	// --- Drawing ------------------------------------------------------------------
	const css = (hex) => '#' + hex;
	function trace(c, pts) { c.beginPath(); c.moveTo(pts[0] / 10, pts[1] / 10); for (let i = 2; i < pts.length; i += 2) { c.lineTo(pts[i] / 10, pts[i + 1] / 10); } }
	function play(c, steps) {
		c.lineJoin = 'round'; c.lineCap = 'butt';
		let turned = false;
		for (const s of steps) {
			switch (s[0]) {
				case 'p': c.fillStyle = css(s[1]); trace(c, s[2]); c.fill(); break;
				case 'g': { const g = c.createLinearGradient(s[3][0] / 10, s[3][1] / 10, s[3][2] / 10, s[3][3] / 10); g.addColorStop(0, css(s[1])); g.addColorStop(1, css(s[2])); c.fillStyle = g; trace(c, s[4]); c.closePath(); c.fill(); break; }
				case 'l': c.strokeStyle = css(s[1]); c.lineWidth = s[2] / 10; trace(c, s[3]); c.stroke(); break;
				case 'c': c.fillStyle = css(s[1]); c.beginPath(); c.arc(s[3][0] / 10, s[3][1] / 10, s[2] / 10, 0, 7); c.fill(); break;
				case 'a': c.strokeStyle = css(s[1]); c.lineWidth = s[2] / 10; c.beginPath(); c.arc(s[3][0] / 10, s[3][1] / 10, s[4] / 10, s[5], s[6]); c.stroke(); break;
				case 'r': c.fillStyle = css(s[1]); c.fillRect(s[2][0] / 10, s[2][1] / 10, s[2][2] / 10, s[2][3] / 10); break;
				case 't': if (turned) { c.restore(); } turned = s[1] !== 0; if (turned) { c.save(); c.rotate(s[1]); } break;
			}
		}
		if (turned) { c.restore(); }
	}
	// How much room a piece takes, so it can be painted once and then only moved.
	function bounds(steps) {
		let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
		const see = (x, y, m) => { a = Math.min(a, x - m); b = Math.min(b, y - m); c = Math.max(c, x + m); d = Math.max(d, y + m); };
		for (const s of steps) {
			const pts = s[0] === 'p' ? s[2] : s[0] === 'g' ? s[4] : s[0] === 'l' || s[0] === 'c' || s[0] === 'a' ? s[3] : null;
			const more = s[0] === 'l' ? s[2] / 20 : s[0] === 'c' ? s[2] / 10 : s[0] === 'a' ? s[4] / 10 + s[2] / 20 : 0;
			if (pts) { for (let i = 0; i < pts.length; i += 2) { see(pts[i] / 10, pts[i + 1] / 10, more); } }
			else if (s[0] === 'r') { see(s[2][0] / 10, s[2][1] / 10, 0); see((s[2][0] + s[2][2]) / 10, (s[2][1] + s[2][3]) / 10, 0); }
		}
		return [a - 2, b - 2, c + 2, d + 2];
	}
	function sheet(w, h) { const s = document.createElement('canvas'); s.width = Math.max(1, Math.ceil(w)); s.height = Math.max(1, Math.ceil(h)); return s; }
	const still = (p) => !p.light && !p.sway && !p.bob && !p.twinkle && !p.turns && !p.reach && !p.walks;

	function layOut() {
		const box = stage.getBoundingClientRect();
		dpr = Math.min(window.devicePixelRatio || 1, 2.5);
		canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
		const want = box.width / (box.height / book.ground);
		set = want < 700 ? 'tall' : want < 930 ? 'wide' : 'broad'; // (As wide as the space, so nothing but a little sky is ever cut off.)
		if (!sets[set]) { return get(set).then(layOut); }
		wide = sets[set].wide;
		scale = box.width / wide * dpr;
		left = 0; top0 = canvas.height - book.ground * scale; // The ground's at the words; what's left over is sky (or cropped sky).
		build();
	}
	function build() {
		parts = []; stars = []; rings = []; gift = null; allOpen = false; glory = 0; walked = 0; sung = 0;
		let flat = null;
		for (const p of sets[set].pages[page]) {
			if (still(p)) { // Everything that never moves, in one sheet, till something that does comes along.
				if (!flat) { flat = sheet(canvas.width, canvas.height); parts.push({ flat: flat }); }
				const c = flat.getContext('2d');
				c.setTransform(scale * (p.scale || 1), 0, 0, scale * (p.scale || 1), left + p.x * scale, top0 + p.y * scale);
				play(c, p.do);
				continue;
			}
			flat = null;
			const q = Object.assign({ phase: parts.length * 1.7, home: p.x, hop: 0, glad: 0 }, p);
			if (!p.light) {
				const b = bounds(p.do), k = scale * (p.scale || 1), s = sheet((b[2] - b[0]) * k, (b[3] - b[1]) * k), c = s.getContext('2d');
				c.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k); play(c, p.do);
				q.sheet = s; q.dx = b[0] * k; q.dy = b[1] * k;
			}
			parts.push(q);
		}
	}
	function glow(x, y, r, color, alpha) {
		const n = parseInt(color.slice(0, 6), 16), a = (color.length > 6 ? parseInt(color.slice(6), 16) / 255 : 1) * alpha, rgb = (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255);
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		for (const [at, k] of [[0, 1], [0.25, 0.5], [0.6, 0.13], [1, 0]]) { g.addColorStop(at, 'rgba(' + rgb + ',' + (a * k).toFixed(3) + ')'); }
		ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over';
	}
	function starAt(x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 4 * i - Math.PI / 2, d = i % 2 ? r * 0.2 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } ctx.fillStyle = '#fffadb'; ctx.fill(); }

	let last = performance.now();
	function frame(now) {
		requestAnimationFrame(frame);
		const dt = Math.min((now - last) / 1000, 0.1), t = calm ? 0 : (now - began) / 1000; last = now;
		if (document.hidden || !parts.length) { return; }
		glory = Math.max(0, glory - dt * 0.35);
		ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
		parts.forEach((p, i) => {
			if (p.flat) { ctx.drawImage(p.flat, 0, 0); if (i === 0 || !parts.slice(0, i).some((q) => q.flat)) { stars.forEach((s) => { const k = Math.min((now - s.born) / 450, 1); ctx.globalAlpha = (0.75 + 0.25 * Math.sin(t * 1.7 + s.x)) * k; starAt(left + s.x * scale, top0 + s.y * scale, s.r * scale * (k + 0.4 * Math.sin(k * Math.PI))); }); ctx.globalAlpha = 1; } return; }
			if (p.walks) { p.x += Math.max(-1, Math.min(1, (p.home - p.x) * 2)) * dt * 26 * (Math.abs(p.home - p.x) > 0.2 ? 1 : 0); }
			if (p.light) { glow(left + p.x * scale, top0 + p.y * scale, p.r * scale * (1 + p.breathe * Math.sin(t * 1.3 + p.x) + 0.45 * glory), p.light, 1); return; }
			p.hop = Math.max(0, p.hop - dt / 0.48);
			const h = Math.sin(p.hop * Math.PI * 2) * 0.05;
			ctx.save();
			ctx.translate(left + p.x * scale, top0 + (p.y - Math.abs(Math.sin(t * 1.5 + p.phase)) * (p.bob || 0)) * scale);
			ctx.rotate(p.turns ? t * 0.05 : Math.sin(t * 0.9 + p.phase) * (p.sway || 0));
			ctx.scale(1 - h, 1 + h);
			ctx.globalAlpha = p.twinkle ? 0.72 + 0.28 * Math.sin(t * 1.7 + p.phase * 2.3) : Math.min(1, (p.alpha || 1) + p.glad);
			ctx.drawImage(p.sheet, p.dx, p.dy);
			if (p.glad > 0.2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.drawImage(p.sheet, p.dx, p.dy); }
			ctx.restore();
		});
		drawGift(now);
		rings = rings.filter((r) => now - r.born < 700);
		rings.forEach((r) => { const k = (now - r.born) / 700; glow(r.x, r.y, (26 + 40 * k) * scale, 'ffe699', 0.6 * (1 - k)); });
	}

	// --- The music box: every note's made here (no sound files) -------------------------
	let audio = null, out = null, wantMusic = true, noteAt = 0, noteIn = 0.6, chordAt = 0, chordIn = 0.6;
	function wake() {
		if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (!A) { return; } audio = new A(); out = audio.createGain(); out.gain.value = 0.5; out.connect(audio.destination); }
		if (audio.state === 'suspended' && !document.hidden) { audio.resume(); }
	}
	function note(semis, loud, when) {
		if (!audio || audio.state !== 'running') { return; }
		const f = 523.25 * Math.pow(2, semis / 12), t = when || audio.currentTime;
		for (const [m, a, r] of [[1, 1, 2.6], [2, 0.32, 4.5], [3.01, 0.16, 8], [5.43, 0.2, 16]]) {
			if (f * m > 12000) { continue; }
			const o = audio.createOscillator(), g = audio.createGain();
			o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * loud, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, 1 / r);
			o.connect(g); g.connect(out); o.start(t); o.stop(t + Math.min(2.4, 5 / r));
		}
	}
	// The animals (Sarah: "the donkey doesn't heehaw"): a buzzy voice whose pitch slides, through a filter.
	function voice(parts) {
		if (!audio || audio.state !== 'running') { return; }
		let t = audio.currentTime + 0.01;
		for (const [from, to, d, cut, loud, shake] of parts) {
			const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(), w = audio.createOscillator(), wg = audio.createGain();
			o.type = 'sawtooth'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
			w.frequency.value = shake; wg.gain.value = from * 0.05; w.connect(wg); wg.connect(o.frequency);
			f.type = 'lowpass'; f.frequency.value = cut;
			g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud, t + 0.05); g.gain.setValueAtTime(loud, t + d * 0.65); g.gain.linearRampToValueAtTime(0.0001, t + d);
			o.connect(f); f.connect(g); g.connect(out); o.start(t); w.start(t); o.stop(t + d); w.stop(t + d); t += d;
		}
	}
	const SAYS = { heehaw: [[520, 760, 0.26, 3000, 0.12, 31], [250, 168, 0.42, 1900, 0.3, 24], [540, 740, 0.24, 3000, 0.09, 31], [235, 150, 0.5, 1700, 0.22, 24]], baa: [[350, 320, 0.5, 2200, 0.16, 17]], moo: [[150, 118, 1.0, 800, 0.32, 5]] };
	setInterval(() => { // Silent Night, a little ahead of time.
		if (!audio || audio.state !== 'running' || !wantMusic || !book || scene() === 'host') { return; }
		const step = 0.1; noteIn -= step; chordIn -= step;
		while (noteIn <= 0) { const n = book.tune[noteAt]; if (n[0] > -90) { note(n[0], 0.34, audio.currentTime + 0.12 + noteIn); } noteIn += n[1] * book.beat; noteAt = (noteAt + 1) % book.tune.length; }
		while (chordIn <= 0) { const c = book.chords[Math.floor(chordAt / 6) % book.chords.length], k = chordAt % 6; note(c[c.length === 6 ? k : [0, 2, 1, 2, 1, 2][k]] + 12, 0.11, audio.currentTime + 0.12 + chordIn); chordIn += 2 * book.beat; chordAt = (chordAt + 1) % (book.chords.length * 6); }
	}, 100);
	document.addEventListener('visibilitychange', () => { if (audio) { document.hidden ? audio.suspend() : audio.resume(); } });
	$('music').onclick = () => { wantMusic = !wantMusic || !audio; wake(); $('music').setAttribute('aria-pressed', String(wantMusic)); };

	// --- Turning and touching -------------------------------------------------------------
	const scene = () => book.pages[page].scene;
	function show(n) {
		page = n; const p = book.pages[n];
		$('words').textContent = p.words; $('ref').textContent = p.ref + ', KJV \u00b7 ' + (n + 1) + ' of ' + book.pages.length;
		$('hint').textContent = book.touch[p.scene]; $('hint').style.opacity = 1;
		document.body.classList.toggle('inside', n > 0);
		$('before').disabled = n === 0; const done = n === book.pages.length - 1;
		$('next').textContent = done ? 'Done' : '\u203a'; $('next').classList.toggle('done', done);
		canvas.setAttribute('aria-label', 'A picture for ' + p.ref);
		layOut();
	}
	function turn(step) {
		wake();
		if (turning) { return; }
		if (page + step >= book.pages.length) { $('end').showModal(); return; }
		if (page + step < 0) { return; }
		turning = true; canvas.classList.add('turning');
		setTimeout(() => { show(page + step); canvas.classList.remove('turning'); turning = false; }, calm ? 0 : 280);
	}
	$('next').onclick = () => turn(1); $('before').onclick = () => turn(-1);
	addEventListener('keydown', (e) => { if ($('end').open) { return; } if (e.key === 'ArrowRight') { turn(1); } if (e.key === 'ArrowLeft') { turn(-1); } });
	let down = null;
	stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) { return; } down = [e.clientX, e.clientY]; wake(); });
	stage.addEventListener('pointerup', (e) => {
		if (!down) { return; }
		const mx = e.clientX - down[0], my = e.clientY - down[1]; down = null; wake();
		if (Math.abs(mx) > 70 && Math.abs(mx) > Math.abs(my) * 1.6) { if (mx < 0 ? page < book.pages.length - 1 : page > 0) { turn(mx < 0 ? 1 : -1); } return; }
		const box = stage.getBoundingClientRect(); touch((e.clientX - box.left) * dpr, (e.clientY - box.top) * dpr, e.clientX - box.left, e.clientY - box.top);
	});
	const flare = () => { glory = Math.min(1, glory + 0.5); };
	function newStar(x, y, chime) { if (chime) { note([-5, -1, 2, 7, 4][Math.floor(Math.abs(x)) % 5], 0.35); } stars.push({ x: x, y: y, r: 5 + x % 5, born: performance.now() }); if (stars.length > 80) { stars.shift(); } }
	// A lid off, and what's in it comes up into the light.
	function paint(steps, k) { const b = bounds(steps), s = sheet((b[2] - b[0]) * k, (b[3] - b[1]) * k), c = s.getContext('2d'); c.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k); play(c, steps); return { sheet: s, dx: b[0] * k, dy: b[1] * k }; }
	function open(p) {
		if (!p.opened) { Object.assign(p, paint(p.open, scale), { opened: true }); }
		gift = Object.assign({ born: performance.now(), from: [p.x, p.y - 14], name: p.gift, line: p.for, shine: p.shine }, paint(p.treasure, scale * 1.5));
		if (parts.filter((q) => q.opened).length === 3 && !allOpen) { allOpen = true; setTimeout(() => { glory = 1; [-12, -5, 0, 4].forEach((n) => note(n, 0.25)); }, 1300); }
	}
	function drawGift(now) {
		if (!gift) { return; }
		const u = Math.min((now - gift.born) / 1100, 1), k = 1 - Math.pow(1 - u, 3), tx = wide * 0.53, ty = 112;
		const x = left + (gift.from[0] + (tx - gift.from[0]) * k) * scale, y = top0 + (gift.from[1] + (ty - gift.from[1]) * k - (calm ? 0 : Math.abs(Math.sin(now / 700)) * 2)) * scale;
		glow(x, y, 150 * scale * (1 + 0.45 * glory), gift.shine, 0.95 * k);
		ctx.save(); ctx.translate(x, y); ctx.scale(0.1 + 0.9 * k, 0.1 + 0.9 * k); ctx.drawImage(gift.sheet, gift.dx, gift.dy); ctx.restore();
		const a = Math.max(0, Math.min(1, (now - gift.born - 600) / 700));
		ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.shadowColor = '#171127'; ctx.shadowBlur = 5 * dpr;
		ctx.fillStyle = '#ffe58c'; ctx.font = '700 ' + 21 * scale + 'px ' + getComputedStyle(document.body).fontFamily; ctx.fillText(gift.name, left + tx * scale, top0 + (ty + 74) * scale);
		ctx.fillStyle = '#fff7e6'; ctx.font = '600 ' + 15 * scale + 'px ' + getComputedStyle(document.body).fontFamily; ctx.fillText(gift.line, left + tx * scale, top0 + (ty + 94) * scale); ctx.restore();
	}
	function touch(px, py, cx, cy) {
		if (!parts.length) { return; }
		const x = (px - left) / scale, y = (py - top0) / scale, kind = scene();
		$('hint').style.opacity = 0; rings.push({ x: px, y: py, born: performance.now() });
		let near = null, best = 1;
		for (const p of parts) { if (p.reach) { const d = Math.hypot(p.x - x, p.y - p.up - y) / p.reach; if (d < best) { best = d; near = p; } } }
		if (near) {
			near.hop = 1;
			if (near.gift) { open(near); }
			if (SAYS[near.says]) { voice(SAYS[near.says]); }
			else note(near.says === 'twinkle' ? [-5, -1, 2][Math.floor(near.x) % 3] : [-12, -8, -5][Math.floor(near.x) % 3], near.says === 'twinkle' ? 0.35 : 0.22);
		}
		if (kind === 'road' || kind === 'going' || kind === 'star') { if (kind !== 'star' || !near || near.walks) { walk(); } if (kind === 'star') { flare(); } }
		else if (kind === 'field') { if (!near && y < 220) { newStar(x, y, true); } }
		else if (kind === 'angel' || kind === 'tidings') { flare(); if (!near) { note([0, 4, 7, 12][Math.floor(Math.abs(x)) % 4] - 5, 0.28); } }
		else if (kind === 'host') { sing(x, y); }
		else if (!near || near.says === 'twinkle') { flare(); }
	}
	function walk() { const step = Math.min(26, wide * (page === 8 ? 0.1 : 0.2) - walked); if (step > 1) { walked += step; parts.forEach((p) => { if (p.walks) { p.home += step; } }); } }
	function sing(x, y) {
		newStar(x, Math.min(y, 230), false);
		note(book.gloria[sung], 0.5); note(book.gloria[sung] - 12, 0.18); sung++;
		const singers = parts.filter((p) => p.sings);
		if (singers.length) { singers[(sung * 7) % singers.length].glad = 0.6; }
		if (sung >= book.gloria.length) { sung = 0; singers.forEach((p) => { p.glad = 0.6; }); [-19, -15, -12].forEach((s) => note(s, 0.3)); }
		flare();
	}
	$('again').onclick = () => { $('end').close(); show(0); };
	$('share').onclick = async () => {
		const it = { title: 'The Christmas Story', text: 'The Christmas Story, a picture book to touch:', url: location.origin + location.pathname };
		try { if (navigator.share) { await navigator.share(it); return; } await navigator.clipboard.writeText(it.text + ' ' + it.url); $('share').textContent = 'Link copied!'; } catch (e) { /* They changed their mind. */ }
	};
	const get = (n) => fetch(n + '.json' + tag).then((r) => { if (!r.ok) { throw new Error(r.status); } return r.json(); }).then((d) => { if (n === 'words') { book = d; } else { sets[n] = d; } return d; });
	let again = 0;
	addEventListener('resize', () => { clearTimeout(again); again = setTimeout(() => { if (book) { layOut(); } }, 60); });
	get('words').then(() => show(0)).then(() => requestAnimationFrame(frame)).catch(() => { $('words').textContent = 'The book didn\u2019t open. Check the internet, then try again.'; });
	window.storyTest = { turn: turn, show: show, sing: sing };
}());
