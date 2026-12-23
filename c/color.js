// A page of the Gobble County coloring book on its own (Dec 23): no game to
// load, nothing to install or sign up for, and nothing sent anywhere. Made for
// somebody's grandma, tapping a link in a text. tools/make_color_links.py
// writes a page per picture (so the link's preview shows that picture) and
// puts its book entry in PAGE. The map: R + G*256 = the space, B = the ink.
'use strict';
(function () {
	const W = 1200, $ = (id) => document.getElementById(id);
	const stage = $('stage'), canvas = $('page'), over = $('numbers'), pen = canvas.getContext('2d'), marks = over.getContext('2d');
	const spaces = PAGE.spaces, paints = PAGE.colors.map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));
	const PAPER = [246, 241, 231], INK = [46, 26, 38], KEY = 'color:' + PAGE.id;
	const done = new Uint8Array(spaces.length + 1), left = paints.map(() => 0);
	let ids, ink, order, start, out, color = -1, zoom = 1, x0 = 0, y0 = 0, fit = 1, rolling = [], queued = false;

	const paintOf = (s) => { const k = spaces[s - 1][0]; return k < 0 ? -1 - k : k; };
	const wanted = (s) => s > 0 && !done[s] && spaces[s - 1][0] === color;

	// --- Drawing. Each space's spots are kept in reading order, so its color rolls down it.
	function lay(s, from, to) {
		const p = paints[paintOf(s)] || PAPER, seek = wanted(s);
		for (let n = from; n < to; n++) {
			const i = order[n], b = ink[i] / 255;
			let c = done[s] ? p : PAPER;
			if (seek) { c = ((i % W >> 2) + ((i / W | 0) >> 2)) & 1 ? [224, 225, 236] : [194, 199, 217]; }
			for (let k = 0; k < 3; k++) { out.data[i * 4 + k] = c[k] + (INK[k] - c[k]) * b; }
		}
	}
	function tick() {
		queued = false;
		if (rolling.length) {
			rolling = rolling.filter((r) => {
				const end = Math.min(start[r.s + 1], r.at + r.step);
				lay(r.s, r.at, end); r.at = end;
				return end < start[r.s + 1];
			});
			pen.putImageData(out, 0, 0);
		}
		place(); number();
		if (rolling.length) { soon(); }
	}
	function soon() { if (!queued) { queued = true; requestAnimationFrame(tick); } }
	function place() {
		const w = stage.clientWidth, h = stage.clientHeight, side = W * fit * zoom;
		x0 = side <= w ? (w - side) / 2 : Math.min(0, Math.max(w - side, x0));
		y0 = side <= h ? (h - side) / 2 : Math.min(0, Math.max(h - side, y0));
		canvas.style.transform = `translate(${x0}px,${y0}px) scale(${fit * zoom})`;
	}
	function number() {
		const d = Math.min(3, devicePixelRatio || 1), w = stage.clientWidth, h = stage.clientHeight, k = fit * zoom;
		if (over.width !== Math.round(w * d) || over.height !== Math.round(h * d)) {
			over.width = Math.round(w * d); over.height = Math.round(h * d); over.style.width = w + 'px'; over.style.height = h + 'px';
		}
		marks.setTransform(d, 0, 0, d, 0, 0); marks.clearRect(0, 0, w, h);
		marks.textAlign = 'center'; marks.textBaseline = 'middle';
		spaces.forEach((s, i) => {
			const r = s[3] * k, x = x0 + s[1] * k, y = y0 + s[2] * k;
			if (s[0] < 0 || done[i + 1] || r < 5 || x < 0 || y < 0 || x > w || y > h) { return; }
			marks.font = '700 ' + Math.min(26, Math.max(8, r * 0.95)) + 'px system-ui, sans-serif';
			marks.fillStyle = s[0] === color ? '#2f3552' : '#8d8478';
			marks.fillText(s[0] + 1, x, y);
		});
	}
	function measure() { fit = Math.min(stage.clientWidth, stage.clientHeight) / W; soon(); }

	// --- Coloring
	function pick(k) {
		const was = color; color = k;
		spaces.forEach((s, i) => { if (!done[i + 1] && (s[0] === was || s[0] === k)) { lay(i + 1, start[i + 1], start[i + 2]); } });
		pen.putImageData(out, 0, 0);
		[...$('paints').children].forEach((b, i) => {
			b.setAttribute('aria-pressed', i === k); b.classList.toggle('done', !left[i]);
			b.textContent = left[i] ? i + 1 : '\u2713';
			b.setAttribute('aria-label', 'Color ' + (i + 1) + (left[i] ? ', ' + left[i] + ' left' : ', finished'));
			if (i === k) { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
		});
		tell(); soon();
	}
	function tell(words) {
		$('how').textContent = words || (color < 0 ? 'Finished!' : left[color] + ' more of number ' + (color + 1));
	}
	function roll(s) {
		done[s] = 1;
		rolling.push({ s: s, at: start[s], step: Math.ceil((start[s + 1] - start[s]) / 16) + 1 });
	}
	function fill(s) {
		roll(s); left[color]--;
		if (!left[color]) {
			spaces.forEach((t, i) => { if (t[0] === -1 - color && !done[i + 1]) { roll(i + 1); } });
			keep();
			let next = -1;
			for (let n = 1; n <= left.length; n++) { const k = (color + n) % left.length; if (left[k]) { next = k; break; } }
			pick(next);
			if (next < 0) { finished(); }
		} else { keep(); tell(); }
		soon();
	}
	function keep() { try { localStorage.setItem(KEY, [...done].slice(1).join('')); } catch (e) {} }
	function finished() { zoom = 1; soon(); setTimeout(() => {
		$('art').getContext('2d').drawImage(canvas, 0, 0, 520, 520); $('finished').showModal(); }, 1500); }

	// --- Fingers: tap or sweep the number you're on; drag from anywhere else to move; two fingers zoom.
	const down = new Map(); let sweeping = false, spread = 0, middle = null, moved = 0;
	const at = (e) => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left - stage.clientLeft, e.clientY - b.top - stage.clientTop]; };
	function under(p) {
		const x = Math.floor((p[0] - x0) / (fit * zoom)), y = Math.floor((p[1] - y0) / (fit * zoom));
		return x < 0 || y < 0 || x >= W || y >= W ? 0 : ids[y * W + x];
	}
	function near(p) { // (A fat finger beside a small space still means that space.)
		if (wanted(under(p))) { return under(p); }
		for (let r = 5; r <= 15; r += 5) { for (let a = 0; a < 8; a++) {
			const s = under([p[0] + r * Math.cos(a * 0.785), p[1] + r * Math.sin(a * 0.785)]); if (wanted(s)) { return s; } } }
		return 0;
	}
	function zoomTo(z, p) {
		z = Math.min(8, Math.max(1, z));
		x0 = p[0] - (p[0] - x0) * z / zoom; y0 = p[1] - (p[1] - y0) * z / zoom; zoom = z; soon();
	}
	stage.addEventListener('pointerdown', (e) => {
		stage.setPointerCapture(e.pointerId); const p = at(e); down.set(e.pointerId, p); moved = 0; spread = 0;
		sweeping = down.size === 1 && wanted(under(p));
	});
	stage.addEventListener('pointermove', (e) => {
		if (!down.has(e.pointerId)) { return; }
		const was = down.get(e.pointerId), p = at(e); down.set(e.pointerId, p);
		if (down.size === 2) {
			const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
			if (spread) { x0 += m[0] - middle[0]; y0 += m[1] - middle[1]; zoomTo(zoom * d / spread, m); }
			spread = d; middle = m; moved = 99; sweeping = false; return;
		}
		const far = Math.hypot(p[0] - was[0], p[1] - was[1]); moved += far;
		if (sweeping && moved > 6) {
			for (let k = 0; k <= far; k += 4) { const s = under([was[0] + (p[0] - was[0]) * k / (far || 1), was[1] + (p[1] - was[1]) * k / (far || 1)]); if (wanted(s)) { fill(s); } }
		} else if (!sweeping) { x0 += p[0] - was[0]; y0 += p[1] - was[1]; soon(); }
	});
	function up(e) {
		if (!down.delete(e.pointerId)) { return; }
		spread = 0;
		if (e.type === 'pointerup' && moved <= 8) {
			const p = at(e), s = near(p), other = under(p);
			if (s) { fill(s); } else if (other && !done[other] && spaces[other - 1][0] >= 0) { tell("That one's a " + (spaces[other - 1][0] + 1)); }
		}
		sweeping = false;
	}
	stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
	stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(zoom * Math.exp(-e.deltaY * 0.0015), at(e)); }, { passive: false });
	addEventListener('resize', measure);

	$('hint').addEventListener('click', () => {
		const s = spaces.find((t, i) => wanted(i + 1)); if (!s) { return; }
		zoom = Math.min(8, Math.max(1, 26 / (s[3] * fit)));
		x0 = stage.clientWidth / 2 - s[1] * fit * zoom; y0 = stage.clientHeight / 2 - s[2] * fit * zoom; soon();
	});
	$('again').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); });
	$('share').addEventListener('click', () => {
		const c = document.createElement('canvas'); c.width = c.height = W + 100;
		const q = c.getContext('2d'); q.fillStyle = '#faf5e8'; q.fillRect(0, 0, c.width, c.height); q.drawImage(canvas, 50, 50);
		c.toBlob((blob) => {
			const file = new File([blob], 'my-coloring.jpg', { type: 'image/jpeg' });
			if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: 'I colored this!' }).catch(() => {}); return; }
			const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
			$('share').textContent = 'Saved!';
		}, 'image/jpeg', 0.92);
	});

	// Paper and crayons: the lines, the numbers and a color key, whatever's been colored here.
	$('print').addEventListener('click', () => {
		const D = 2, c = $('sheet'), q = c.getContext('2d'), n = W * W, clean = q.createImageData(W, W);
		c.width = W * D; c.height = W * D;
		for (let i = 0; i < n; i++) { const v = 255 - ink[i] * 0.85; clean.data[i * 4] = clean.data[i * 4 + 1] = clean.data[i * 4 + 2] = v; clean.data[i * 4 + 3] = 255; }
		const flat = document.createElement('canvas'); flat.width = flat.height = W; flat.getContext('2d').putImageData(clean, 0, 0);
		q.drawImage(flat, 0, 0, W * D, W * D); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#666';
		spaces.forEach((s) => { if (s[0] < 0 || s[3] < 6) { return; }
			q.font = '600 ' + Math.min(22, Math.max(9, s[3] * 0.8)) * D + 'px system-ui, sans-serif'; q.fillText(s[0] + 1, s[1] * D, s[2] * D); });
		$('key').replaceChildren(...PAGE.colors.map((k, i) => { const d = document.createElement('span'), b = document.createElement('i'); b.style.background = '#' + k; d.append(b, String(i + 1)); return d; }));
		setTimeout(() => print(), 60);
	});

	const img = new Image();
	img.onerror = () => tell("The picture didn't load. Check your connection and try again.");
	img.onload = () => {
		pen.drawImage(img, 0, 0); const map = pen.getImageData(0, 0, W, W).data, n = W * W;
		ids = new Uint16Array(n); ink = new Uint8Array(n); start = new Uint32Array(spaces.length + 2); order = new Uint32Array(n);
		for (let i = 0; i < n; i++) { ids[i] = Math.min(spaces.length, map[i * 4] + 256 * map[i * 4 + 1]); ink[i] = map[i * 4 + 2]; start[ids[i] + 1]++; }
		for (let s = 1; s < start.length; s++) { start[s] += start[s - 1]; }
		const next = start.slice(); for (let i = 0; i < n; i++) { order[next[ids[i]]++] = i; }
		let was = ''; try { was = localStorage.getItem(KEY) || ''; } catch (e) {}
		spaces.forEach((s, i) => { done[i + 1] = was[i] === '1' ? 1 : 0; if (s[0] >= 0 && !done[i + 1]) { left[s[0]]++; } });
		out = pen.createImageData(W, W); for (let i = 3; i < n * 4; i += 4) { out.data[i] = 255; }
		for (let i = start[0]; i < start[1]; i++) { const p = order[i]; for (let k = 0; k < 3; k++) { out.data[p * 4 + k] = PAPER[k] + (INK[k] - PAPER[k]) * ink[p] / 255; } }
		for (let s = 1; s <= spaces.length; s++) { lay(s, start[s], start[s + 1]); }
		PAGE.colors.forEach((c, k) => {
			const b = document.createElement('button'), p = paints[k]; b.type = 'button'; b.style.background = '#' + c;
			b.style.color = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11 > 140 ? '#46281b' : '#fff'; b.addEventListener('click', () => pick(k)); $('paints').append(b);
		});
		measure(); pick(left.findIndex((c) => c > 0));
		if (color < 0) { finished(); }
	};
	img.src = PAGE.map;
}());
