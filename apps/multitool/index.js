import { ICONS as la, icon as es, slideIndicator as ts } from "../../ui.js";
import { comet as ou, md as i, setMd as a, signInForm as o } from "../common.js";
// src/lib/protocol.ts
function s(e, t = 0) {
	for (let n of e) {
		t ^= n;
		for (let e = 0; e < 8; e++) t = t & 128 ? (t << 1 ^ 7) & 255 : t << 1 & 255;
	}
	return t;
}
var c = class {
	buf = /* @__PURE__ */ new Uint8Array();
	bad = 0;
	push(e) {
		let t = new Uint8Array(this.buf.length + e.length);
		t.set(this.buf), t.set(e, this.buf.length);
		let n = [], r = 0;
		for (;;) {
			for (; r < t.length && !(t[r] === 165 && (r + 1 >= t.length || t[r + 1] === 90));) r++;
			if (r + 5 > t.length) break;
			let e = t[r + 3] | t[r + 4] << 8;
			if (e > 4096) {
				r++, this.bad++;
				continue;
			}
			let i = r + 6 + e;
			if (i > t.length) break;
			if (s(t.subarray(r + 2, i - 1)) !== t[i - 1]) {
				r++, this.bad++;
				continue;
			}
			let a = l(t[r + 2], t.slice(r + 5, i - 1));
			a && n.push(a), r = i;
		}
		return this.buf = t.slice(r), n;
	}
};
function l(e, t) {
	if (e === 1) try {
		return {
			type: "json",
			json: JSON.parse(new TextDecoder().decode(t))
		};
	} catch {
		return null;
	}
	if (e === 2 && t.length >= 8) {
		let e = new DataView(t.buffer, t.byteOffset);
		return {
			type: "wifi",
			us: e.getUint32(0, !0),
			rssi: e.getInt8(4),
			channel: e.getUint8(5),
			length: e.getUint16(6, !0),
			data: t.slice(8)
		};
	}
	return null;
}
var u = 16, d = 112, f = 240;
function p(e) {
	let t = 0;
	for (let n of e) {
		t ^= n << 16;
		for (let e = 0; e < 8; e++) t = t & 8388608 ? (t << 1 ^ 0xfff409) & 0xffffff : t << 1 & 0xffffff;
	}
	return t;
}
var m = class {
	tail = /* @__PURE__ */ new Float32Array();
	receive(e, t) {
		let n = new Float32Array(this.tail.length + e.length);
		n.set(this.tail);
		for (let r = 0; r < e.length; r++) n[this.tail.length + r] = Math.hypot(e[r], t[r]);
		let r = [], i = 0;
		for (; i + f <= n.length;) {
			let e = h(n, i);
			e ? (r.push(e), i += f) : i++;
		}
		return this.tail = n.slice(i), r;
	}
};
function h(e, t) {
	if (!(e[t] > e[t + 1] && e[t + 2] > e[t + 1] && e[t + 2] > e[t + 3] && e[t + 7] > e[t + 6] && e[t + 9] > e[t + 8] && e[t + 9] > e[t + 10])) return null;
	let n = (e[t] + e[t + 2] + e[t + 7] + e[t + 9]) / 4 * .6;
	for (let r of [
		4,
		5,
		11,
		12,
		13,
		14
	]) if (e[t + r] > n) return null;
	let r = /* @__PURE__ */ new Uint8Array(14);
	for (let n = 0; n < d; n++) {
		let i = t + u + n * 2;
		e[i] > e[i + 1] && (r[n >> 3] |= 128 >> (n & 7));
	}
	let i = r[0] >> 3;
	return (i === 17 || i === 18) && p(r) === 0 ? r : null;
}
var g = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ##### ###############0123456789######", _ = (e, t, n) => {
	let r = 0;
	for (let i = t; i < t + n; i++) r = r * 2 + (e[i >> 3] >> 7 - (i & 7) & 1);
	return r;
}, v = (e, t) => (e % t + t) % t;
function y(e) {
	let t = Math.abs(e);
	if (t === 0) return 59;
	if (t > 87) return 1;
	if (t === 87) return 2;
	let n = 1 - (1 - Math.cos(Math.PI / 30)) / Math.cos(Math.PI / 180 * t) ** 2;
	return Math.floor(2 * Math.PI / Math.acos(n));
}
var ee = class {
	aircraft = /* @__PURE__ */ new Map();
	cpr = /* @__PURE__ */ new Map();
	update(e, t) {
		let n = [
			e[1],
			e[2],
			e[3]
		].map((e) => e.toString(16).padStart(2, "0")).join("").toUpperCase(), r = this.aircraft.get(n) ?? {
			id: n,
			messages: 0,
			seen: t
		};
		this.aircraft.set(n, r), r.messages++, r.seen = t;
		let i = _(e, 32, 5);
		if (i >= 1 && i <= 4) {
			let t = "";
			for (let n = 0; n < 8; n++) t += g[_(e, 40 + n * 6, 6)];
			r.callsign = t.replaceAll("#", "").trim();
		} else if (i >= 9 && i <= 18) _(e, 47, 1) && (r.altitude = (_(e, 40, 7) * 16 + _(e, 48, 4)) * 25 - 1e3), this.position(n, r, _(e, 53, 1), {
			lat: _(e, 54, 17) / 131072,
			lon: _(e, 71, 17) / 131072,
			time: t
		});
		else if (i === 19) {
			let t = _(e, 37, 3), [n, i] = [_(e, 46, 10), _(e, 57, 10)];
			if ((t === 1 || t === 2) && n && i) {
				let a = t === 2 ? 4 : 1, o = (n - 1) * a * (_(e, 45, 1) ? -1 : 1), s = (i - 1) * a * (_(e, 56, 1) ? -1 : 1);
				r.speed = Math.hypot(o, s), r.heading = v(Math.atan2(o, s) * 180 / Math.PI, 360);
			}
			let a = _(e, 69, 9);
			a && (r.climb = (a - 1) * 64 * (_(e, 68, 1) ? -1 : 1));
		}
		return r;
	}
	position(e, t, n, r) {
		let i = this.cpr.get(e) ?? [];
		i[n] = r, this.cpr.set(e, i);
		let [a, o] = i;
		if (!a || !o || Math.abs(a.time - o.time) > 1e4) return;
		let s = Math.floor(59 * a.lat - 60 * o.lat + .5), c = 6 * (v(s, 60) + a.lat), l = 360 / 59 * (v(s, 59) + o.lat);
		if (c >= 270 && (c -= 360), l >= 270 && (l -= 360), y(c) !== y(l)) return;
		let u = n ? l : c, d = y(u), f = Math.max(d - n, 1), p = Math.floor(a.lon * (d - 1) - o.lon * d + .5), m = 360 / f * (v(p, f) + (n ? o.lon : a.lon));
		m >= 180 && (m -= 360), t.lat = u, t.lon = m;
	}
	prune(e, t = 6e4) {
		for (let [n, r] of this.aircraft) e - r.seen > t && (this.aircraft.delete(n), this.cpr.delete(n));
	}
};
function te(e, t = .6) {
	let n = new Float32Array(f);
	for (let e of [
		0,
		2,
		7,
		9
	]) n[e] = t;
	for (let r = 0; r < d; r++) n[u + r * 2 + (e[r >> 3] >> 7 - (r & 7) & 1 ? 0 : 1)] = t;
	return n;
}
// src/lib/ook.ts
var ne = class {
	rate;
	env = 0;
	noise = 0;
	on = !1;
	run = 0;
	pulses = [];
	peak = 0;
	gapUs;
	constructor(e, t = 2e4) {
		this.rate = e, this.gapUs = t;
	}
	receive(e, t) {
		let n = [], r = 1e6 / this.rate, i = 1 - Math.exp(-r / 20), a = 1 - Math.exp(-r / 5e4);
		for (let o = 0; o < e.length; o++) {
			let s = Math.hypot(e[o], t[o]);
			this.env += i * (s - this.env), this.noise ||= Math.max(s, 1e-4), this.on || (this.noise += a * (this.env - this.noise)), this.peak = this.on ? Math.max(this.peak, this.env) : this.peak;
			let c = Math.max(this.noise * 4, this.pulses.length || this.on ? (this.noise + this.peak) / 2 : 0, .01), l = this.env > (this.on ? c * .8 : c);
			this.run += r, l === this.on ? !l && this.pulses.length && this.run > this.gapUs && (this.pulses.length >= 15 && n.push({
				pulses: this.pulses,
				level: this.peak
			}), this.pulses = [], this.peak = 0) : ((this.on || this.pulses.length) && this.pulses.push(Math.round(this.run)), this.on = l, this.run = 0);
		}
		return n;
	}
};
function b(e) {
	let t = e.filter((e, t) => t % 2 == 0).sort((e, t) => e - t), [n, r] = [t[Math.floor(t.length * .1)], t[Math.floor(t.length * .9)]];
	if (!n || r < n * 1.8) return null;
	let i = (n + r) / 2, a = [], o = "", s = () => {
		o.length >= 8 && a.push(o), o = "";
	};
	for (let t = 0; t < e.length; t += 2) {
		let [n, a] = [e[t], e[t + 1] ?? 1e400];
		if (a > r * 3) n > i && (o += "1"), s();
		else if (n > i == a > i) return null;
		else o += n > i ? "1" : "0";
	}
	if (s(), !a.length) return null;
	let c = /* @__PURE__ */ new Map();
	for (let e of a) c.set(e, (c.get(e) ?? 0) + 1);
	let [l, u] = [...c].sort((e, t) => t[1] - e[1])[0], d = (e) => {
		let n = t.filter(e);
		return Math.round(n.reduce((e, t) => e + t, 0) / n.length);
	};
	return {
		bits: l,
		repeats: u,
		shortUs: d((e) => e <= i),
		longUs: d((e) => e > i),
		hex: BigInt(`0b${l}`).toString(16).toUpperCase().padStart(Math.ceil(l.length / 4), "0")
	};
}
function re(e, t = 350, n = 4) {
	let r = [];
	for (let i = 0; i < n; i++) {
		r.push(t, t * 31);
		for (let n of e) r.push(...n === "1" ? [t * 3, t] : [t, t * 3]);
	}
	return r.push(t), r;
}
// src/simulate.ts
var x = [
	{
		ssid: "Example Home",
		bssid: "02:11:22:00:00:01",
		channel: 6,
		rssi: -48,
		security: "WPA2",
		clients: [
			"02:aa:00:00:00:01",
			"02:aa:00:00:00:02",
			"02:aa:00:00:00:03"
		]
	},
	{
		ssid: "Example Home Guest",
		bssid: "02:11:22:00:00:02",
		channel: 6,
		rssi: -51,
		security: "Open",
		clients: ["02:aa:00:00:00:04"]
	},
	{
		ssid: "Upstairs",
		bssid: "02:33:44:00:00:01",
		channel: 1,
		rssi: -67,
		security: "WPA3",
		clients: ["02:bb:00:00:00:01"]
	},
	{
		ssid: "",
		bssid: "02:55:66:00:00:01",
		channel: 11,
		rssi: -74,
		security: "WPA2",
		clients: []
	},
	{
		ssid: "Printer Setup",
		bssid: "02:77:88:00:00:01",
		channel: 11,
		rssi: -83,
		security: "Open",
		clients: []
	}
], S = (e) => e.split(":").map((e) => parseInt(e, 16)), ie = (e) => [...new TextEncoder().encode(e)], ae = "ff:ff:ff:ff:ff:ff";
function oe(e, t, n, r, i) {
	return [
		8,
		(r ? 2 : 1) | (i ? 64 : 0),
		0,
		0,
		...r ? [
			...S(t),
			...S(e.bssid),
			...S(e.bssid)
		] : [
			...S(e.bssid),
			...S(t),
			...S(e.bssid)
		],
		0,
		0,
		...n
	];
}
var se = (e) => e[Math.floor(Math.random() * e.length)], ce = class {
	emit;
	sniff;
	poll;
	channel = 0;
	watched = /* @__PURE__ */ new Set();
	last = "";
	constructor(e) {
		this.emit = e, this.poll = setInterval(() => {
			if (!this.watched.size) return;
			let e = Object.fromEntries([...this.watched].map((e) => [e, Math.floor(Date.now() / (150 + e * 40)) % 2])), t = JSON.stringify(e);
			t !== this.last && (this.last = t, this.json({
				levels: e,
				ms: Math.round(performance.now())
			}));
		}, 10);
	}
	json(e) {
		this.emit({
			type: "json",
			json: e
		});
	}
	async send(e) {
		let [t, n, r, i] = e.split(" "), a = Number(n);
		if (t === "hello") {
			let e = [
				0,
				2,
				4,
				5,
				12,
				13,
				14,
				15,
				16,
				17,
				18,
				19,
				21,
				22,
				23,
				25,
				26,
				27,
				32,
				33
			].map((e) => [
				e,
				1,
				e >= 32 || [
					0,
					2,
					4,
					12,
					13,
					14,
					15,
					25,
					26,
					27
				].includes(e) ? 1 : 0
			]);
			this.json({
				hello: "multitool",
				version: "1",
				chip: "Simulated ESP32",
				pins: [
					...e,
					[
						34,
						0,
						1
					],
					[
						35,
						0,
						1
					]
				]
			});
		} else t === "wifi" && n === "scan" ? (clearInterval(this.sniff), setTimeout(() => {
			for (let { clients: e, ...t } of x) this.json({ network: {
				...t,
				rssi: t.rssi + Math.round(Math.random() * 6 - 3)
			} });
			this.json({ scanned: x.length });
		}, 900)) : t === "wifi" && n === "start" ? (this.channel = Number(r), clearInterval(this.sniff), this.sniff = setInterval(() => this.frame(), 40), this.json({
			sniffing: !0,
			channel: this.channel
		})) : t === "wifi" ? (clearInterval(this.sniff), this.json({ sniffing: !1 })) : t === "in" ? (this.watched.add(a), this.last = "", this.json({
			ok: "in",
			pin: a
		})) : t === "out" || t === "pwm" || t === "off" ? (this.watched.delete(a), this.json({
			ok: t,
			pin: a
		})) : t === "adc" ? this.json({
			adc: a,
			mv: Math.round(1650 + 1500 * Math.sin(Date.now() / 900 + a))
		}) : t === "i2c" && r && !i ? this.json({ i2c: [
			60,
			104,
			118
		] }) : this.json({ error: "Unknown command" });
	}
	frame() {
		var e;
		let t = this.channel ? x.filter((e) => e.channel === this.channel) : x;
		if (!t.length) return;
		let n = se(t), r = se(n.clients), i = Math.random(), a = (e = n.security === "Open" ? [] : [
			48,
			20,
			1,
			0,
			0,
			15,
			172,
			4,
			1,
			0,
			0,
			15,
			172,
			4,
			1,
			0,
			0,
			15,
			172,
			n.security === "WPA3" ? 8 : 2,
			0,
			0
		], [
			128,
			0,
			0,
			0,
			...S(ae),
			...S(n.bssid),
			...S(n.bssid),
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			100,
			0,
			e.length ? 17 : 1,
			4,
			0,
			n.ssid.length,
			...ie(n.ssid),
			3,
			1,
			n.channel,
			...e
		]);
		if (r && i > .45) {
			let e = n.security !== "Open";
			a = i > .97 && e ? oe(n, r, [
				170,
				170,
				3,
				0,
				0,
				0,
				136,
				142,
				2,
				3,
				0,
				95,
				2,
				0,
				138,
				...Array(92).fill(0)
			], !0, !1) : oe(n, r, e ? Array.from({ length: 40 + Math.floor(Math.random() * 200) }, () => Math.floor(Math.random() * 256)) : function(e) {
				let t = [
					18,
					52,
					1,
					0,
					0,
					1,
					0,
					0,
					0,
					0,
					0,
					0,
					...e.split(".").flatMap((e) => [e.length, ...ie(e)]),
					0,
					0,
					1,
					0,
					1
				], n = [
					212,
					49,
					0,
					53,
					0,
					t.length + 8,
					0,
					0,
					...t
				];
				return [
					170,
					170,
					3,
					0,
					0,
					0,
					8,
					0,
					69,
					0,
					0,
					n.length + 20,
					0,
					1,
					0,
					0,
					64,
					17,
					0,
					0,
					192,
					168,
					9,
					20,
					192,
					168,
					9,
					1,
					...n
				];
			}(se([
				"example.com",
				"example.org",
				"time.example.net"
			])), e && i > .7, e);
		}
		this.emit({
			type: "wifi",
			us: Math.round(performance.now() * 1e3) % 2 ** 32,
			rssi: n.rssi + Math.round(Math.random() * 6 - 3),
			channel: n.channel,
			length: a.length,
			data: Uint8Array.from(a)
		});
	}
	async close() {
		clearInterval(this.sniff), clearInterval(this.poll);
	}
}, le = Math.PI * 2, ue = [
	392,
	440,
	494,
	587,
	494,
	440,
	392,
	294,
	330,
	392,
	440,
	392,
	330,
	294,
	247,
	294
];
function de(e, t) {
	let n = Math.floor(e / .3), r = ue[n % ue.length], i = e - n * .3, a = Math.min(1, i * 40, (.3 - i) * 40);
	return t / r * a * (1 - Math.cos(le * r * i));
}
var C = (e, t, n, r) => {
	for (let i = 0; i < n; i++) Math.floor(r / 2 ** (n - 1 - i)) % 2 && (e[t + i >> 3] |= 128 >> (t + i & 7));
};
function w(e, t) {
	let n = /* @__PURE__ */ new Uint8Array(14);
	return C(n, 0, 8, 141), C(n, 8, 24, e), t(n), C(n, 88, 24, p(n.subarray(0, 11))), n;
}
var et = (e, t) => w(e, (e) => {
	C(e, 32, 5, 4), [...t.padEnd(8)].forEach((t, n) => C(e, 40 + n * 6, 6, t === " " ? 32 : t >= "A" ? t.charCodeAt(0) - 64 : t.charCodeAt(0)));
}), tt = (e, t, n, r, i) => w(e, (e) => {
	let a = (e, t) => (e % t + t) % t, o = 360 / (60 - i), s = Math.floor(131072 * (a(t, o) / o) + .5), c = o * (s / 131072 + Math.floor(t / o)), l = Math.cos(Math.PI / 180 * c) ** 2, u = Math.floor(le / Math.acos(1 - (1 - Math.cos(Math.PI / 30)) / l)), d = 360 / Math.max(u - i, 1), f = Math.round((r + 1e3) / 25);
	C(e, 32, 5, 11), C(e, 40, 7, f >> 4), C(e, 47, 1, 1), C(e, 48, 4, f & 15), C(e, 53, 1, i), C(e, 54, 17, a(s, 131072)), C(e, 71, 17, a(Math.floor(131072 * (a(n, d) / d) + .5), 131072));
}), nt = (e, t, n) => w(e, (e) => {
	let [r, i] = [Math.round(t * Math.sin(n * Math.PI / 180)), Math.round(t * Math.cos(n * Math.PI / 180))];
	C(e, 32, 5, 19), C(e, 37, 3, 1), C(e, 45, 1, +(r < 0)), C(e, 46, 10, Math.abs(r) + 1), C(e, 56, 1, +(i < 0)), C(e, 57, 10, Math.abs(i) + 1), C(e, 69, 9, 1);
}), rt = [
	{
		id: 0xf00001,
		call: "TEST101",
		lat: .2,
		lon: .1,
		alt: 36e3,
		speed: 450,
		heading: 70
	},
	{
		id: 0xf00002,
		call: "TEST202",
		lat: -.15,
		lon: .35,
		alt: 18e3,
		speed: 320,
		heading: 200
	},
	{
		id: 0xf00003,
		call: "TEST303",
		lat: .05,
		lon: -.3,
		alt: 5200,
		speed: 160,
		heading: 310
	}
], it = ["101100111000111101010010", "101100111000111101010100"], 
// src/board.ts
at = (e) => new Promise((t) => setTimeout(t, e)), ot = class extends EventTarget {
	state = "off";
	simulated = !1;
	chip = "";
	pins = [];
	link = null;
	set(e) {
		this.state = e, this.dispatchEvent(new Event("state"));
	}
	receive = (e) => {
		e.type === "json" && e.json.hello === "multitool" && (this.chip = String(e.json.chip), this.pins = e.json.pins.map(([e, t, n]) => ({
			n: e,
			out: !!t,
			adc: !!n
		})), this.state === "connecting" && this.set("on")), this.dispatchEvent(new CustomEvent("message", { detail: e }));
	};
	onMessage(e, t) {
		this.addEventListener("message", (t) => e(t.detail), { signal: t });
	}
	async connect() {
		if (!navigator.serial) throw Error("This browser cannot use serial ports.");
		if (this.state !== "off") return;
		let e = await navigator.serial.requestPort();
		this.simulated = !1, this.set("connecting");
		try {
			this.link = await st(e, this.receive, () => {
				this.link = null, this.set("off");
			});
			for (let e = 0; e < 10 && this.state === "connecting"; e++) await this.link?.send("hello"), await at(400);
			if (this.state !== "on") throw Error("The board did not answer. If it is new, set it up under Board first.");
		} catch (e) {
			throw await this.disconnect(), e;
		}
	}
	async simulate() {
		await this.disconnect(), this.simulated = !0, this.set("connecting"), this.link = new ce(this.receive), await this.link.send("hello");
	}
	async disconnect() {
		let e = this.link;
		this.link = null, await e?.close(), this.state !== "off" && this.set("off");
	}
	async send(e) {
		if (!this.link) throw Error("No board is connected.");
		await this.link.send(e);
	}
};
async function st(e, t, n) {
	await e.open({
		baudRate: 921600,
		bufferSize: 65536
	});
	let r = new c(), i = e.writable.getWriter(), a, o = !1, s = (async () => {
		for (; e.readable && !o;) {
			a = e.readable.getReader();
			try {
				for (;;) {
					let { value: e, done: n } = await a.read();
					if (n) break;
					r.push(e).forEach(t);
				}
			} catch {} finally {
				a.releaseLock();
			}
		}
		o || n();
	})();
	return {
		send: (e) => i.write(new TextEncoder().encode(`${e}
`)),
		async close() {
			o = !0, await i.write(new TextEncoder().encode("wifi stop\n")).catch(() => {}), await a?.cancel().catch(() => {}), await s, i.releaseLock(), await e.close().catch(() => {}), await e.forget().catch(() => {});
		}
	};
}
// src/capture.ts
var ct = 5e4, lt = class extends EventTarget {
	packets = [];
	epoch = 0;
	paused = !1;
	add(e) {
		this.paused || (this.packets.push(e), this.packets.length > ct && (this.packets = this.packets.slice(ct / 5), this.epoch++), this.dispatchEvent(new Event("change")));
	}
	replace(e) {
		this.packets = e, this.epoch++, this.dispatchEvent(new Event("change"));
	}
}, 
// src/style.css?inline
T = ".multitool.app{flex-direction:row}.multitool .mono,.multitool .mt-hex{font-family:var(--mono);font-size:12.5px}.multitool [hidden]{display:none!important}.multitool .side{width:206px}.multitool .side-item svg{flex:none}.multitool .mt-pane,.multitool .mt-body{flex-direction:column;flex:1;gap:10px;min-width:0;min-height:0;display:flex}.multitool .app-top{flex-wrap:wrap}.multitool .app-top h1{white-space:nowrap}.multitool .app-top .app-search{min-width:180px}.multitool select.field{appearance:none;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%23888' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E\");background-position:right 12px center;background-repeat:no-repeat;height:36px;padding-right:30px}.multitool select.field option{background:var(--bg);color:var(--ink)}.multitool select.field:disabled,.multitool .button:disabled{opacity:.45;cursor:default}.multitool p{max-width:72ch;margin:0;line-height:1.5}.multitool :is(button,select,input,.mt-list,.mt-dial span):focus-visible{outline:2px solid color-mix(in oklab, var(--accent) 60%, transparent);outline-offset:1px}.mt-pad{padding:16px 18px}.mt-row{flex-wrap:wrap;align-items:center;gap:10px;display:flex}.mt-stack{flex-direction:column;gap:12px;display:flex}.mt-scroll{scrollbar-width:thin;scrollbar-color:var(--surface-3) transparent;overflow:auto}.mt-split{flex:1;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;min-height:0;display:grid}.mt-split>*{min-height:0}.mt-note{color:var(--muted);padding:0 6px;font-size:12.5px}.mt-short{width:130px}.mt-tiny{text-align:center;width:64px;height:36px}.mt-need{max-width:640px}.mt-code{overflow-wrap:anywhere;line-height:1.6}.mt-code .on{background:var(--ink);color:var(--bg);border-radius:3px}.mt-dot{background:var(--surface-3);width:8px;height:8px;transition:background var(--slow) var(--ease);border-radius:50%;margin-left:auto}.mt-dot.on{background:#3ddc97}.mt-dot.connecting{background:#f0b429}.mt-meter{background:var(--surface);border-radius:2px;flex:none;height:4px;overflow:hidden}.mt-meter i{background:var(--ink);width:0;height:100%;transition:width var(--fast) linear;border-radius:2px;display:block}.mt-cards{grid-template-columns:minmax(0,1fr);align-content:start;gap:10px;min-height:0;display:grid}.mt-list{outline:none;flex-direction:column;flex:1;display:flex}.mt-head,.mt-line{height:30px;padding:0 8px;line-height:30px;display:flex}.mt-head{height:36px;color:var(--muted);flex:none;font-size:12px;line-height:38px}.mt-view{scrollbar-width:thin;scrollbar-color:var(--surface-3) transparent;flex:1;min-height:0;position:relative;overflow:hidden auto}.mt-line{cursor:default;border-radius:9px;padding:0 2px;position:absolute;left:6px;right:6px}.mt-line:hover{background:color-mix(in oklab, var(--ink) 5%, transparent)}.mt-line.on{background:var(--surface-3)}.mt-c{white-space:pre;text-overflow:ellipsis;flex:none;padding:0 8px;overflow:hidden}.mt-c.grow{flex:1 1 0;min-width:0}.mt-c.r{text-align:right;font-variant-numeric:tabular-nums}.mt-none{color:var(--muted);max-width:60ch;padding:26px 18px;line-height:1.5}.mt-bars{align-items:flex-end;gap:2px;height:12px;display:inline-flex}.mt-bars i{background:var(--surface-3);border-radius:1px;width:4px}.mt-line.on .mt-bars i{background:color-mix(in oklab, var(--ink) 22%, transparent)}.mt-bars i:first-child{height:4px}.mt-bars i:nth-child(2){height:6px}.mt-bars i:nth-child(3){height:8px}.mt-bars i:nth-child(4){height:10px}.mt-bars i:nth-child(5){height:12px}.mt-bars i.on,.mt-line.on .mt-bars i.on{background:var(--ink)}.mt-scope{background:var(--bg);min-height:160px;box-shadow:inset 0 0 0 1px var(--surface-2);flex:1;position:relative}.mt-scope>canvas{width:100%;height:100%;position:absolute;inset:0}.mt-body.listen .mt-scope{cursor:crosshair}.mt-body.remotes>.mt-scope,.mt-body.planes>.mt-scope{flex:0 0 34%}.mt-cursor{background:var(--surface-3);font:12px var(--mono);pointer-events:none;white-space:nowrap;border-radius:7px;padding:3px 8px;position:absolute}.mt-dial{font:500 34px/1.15 var(--mono);letter-spacing:-.02em;user-select:none;align-items:baseline;display:flex}.mt-dial span{cursor:ns-resize;transition:background var(--fast), opacity var(--fast);border-radius:6px;padding:2px 1px}.mt-dial span:hover{background:var(--surface-3)}.mt-dial .dim{opacity:.22}.mt-dial i{font-style:normal}.mt-dial .gap{width:8px}.mt-dial b{letter-spacing:0;color:var(--muted);margin-left:10px;font:400 14px/1 ui-sans-serif,system-ui,sans-serif}.mt-pulses{flex:none;width:100%;height:74px}.mt-detail{flex:0 0 42%}.mt-tree{flex:1;min-height:0;padding-bottom:10px}.mt-tree summary{cursor:pointer;padding:7px 18px;font-weight:500}.mt-tree summary:hover{background:color-mix(in oklab, var(--ink) 4%, transparent)}.mt-tree dl,.mt-facts{grid-template-columns:minmax(110px,max-content) 1fr;margin:0;display:grid}.mt-tree dl>div{display:contents}.mt-tree dt,.mt-tree dd{overflow-wrap:anywhere;margin:0;padding:3px 10px;font-size:13px}.mt-tree dt{color:var(--muted);padding-left:32px}.mt-tree dl>div:hover>*{background:var(--surface-3)}.mt-facts dt,.mt-facts dd{overflow-wrap:anywhere;margin:0;padding:3px 14px 3px 0}.mt-hex{white-space:pre;flex:1;min-height:0;padding:14px 18px;line-height:1.6}.mt-hex .on{background:var(--ink);color:var(--bg)}.mt-channels{width:100%;height:150px;display:block}.mt-pins{flex:1;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));align-content:start;gap:10px;min-height:0;display:grid}.mt-pin{gap:10px;padding:12px 14px;display:grid}.mt-pin b{min-width:22px;font-size:17px}.mt-pin .seg button{padding:0 9px}.mt-pin .mt-row:empty{display:none}.mt-pin input[type=range]{width:120px}.mt-pin canvas{width:100%;height:38px;display:none}.mt-pin.live canvas{display:block}.mt-term{white-space:pre-wrap;overflow-wrap:anywhere;flex:1;padding:14px 18px;line-height:1.5}.mt-term:empty:before{content:attr(data-empty);color:var(--muted);font-family:ui-sans-serif,system-ui,sans-serif;font-size:14px}.mt-value{color:var(--soft)}.mt-about{color:var(--muted);margin-top:8px}.mt-about summary{cursor:pointer;font-size:12.5px}.mt-about div{max-height:220px;margin-top:6px;overflow:auto}@media (width<=860px){.multitool.app{flex-direction:column}.multitool .side{width:auto}.multitool .side-head,.multitool .side-label{display:none}.multitool .side-list{flex:none;padding:6px;display:flex;overflow-x:auto}.multitool .side-item{flex:none}.mt-split{grid-template-columns:minmax(0,1fr)}.mt-c.extra{display:none}.mt-dial{font-size:26px}}";
// src/ui.ts
function E(e, t, ...n) {
	let [r, ...i] = e.split("."), a = document.createElement(r);
	i.length && (a.className = i.join(" "));
	for (let [e, n] of Object.entries(t ?? {})) n !== void 0 && n !== !1 && (e in a && e !== "list" ? a[e] = n : a.setAttribute(e, n === !0 ? "" : String(n)));
	return a.append(...n.filter((e) => e != null && e !== !1).map((e) => e instanceof Node ? e : String(e))), a;
}
function ut(e) {
	return e instanceof Error ? e.name === "NetworkError" && /open/i.test(e.message) ? "Could not open the port. Another program or tab may be using it." : e.name === "SecurityError" && /claim|access denied/i.test(e.message) ? "The computer would not let the browser use this device. Another driver or program may have it." : e.message || e.name : String(e);
}
function dt(e) {
	let t = e instanceof Error && e.cause instanceof Error ? e.cause : e;
	return t instanceof DOMException && (t.name === "NotFoundError" || t.name === "AbortError");
}
function D(e, t) {
	return async () => {
		try {
			await t();
		} catch (t) {
			dt(t) || e.tachyon.toast(ut(t));
		}
	};
}
var O = (e, t, n = "") => E(`button.button${n && `.${n}`}`, {
	onclick: t,
	type: "button"
}, e);
function k(e, t) {
	return E("label.app-search", null, es(e), t);
}
function en(e, t, n) {
	let r = E("div.seg"), i = (t) => {
		[...r.children].forEach((n, r) => n.classList.toggle("on", e[r][0] === t)), ts(r);
	};
	return r.append(...e.map(([e, t]) => E("button", {
		type: "button",
		onclick: () => {
			i(e), n(e);
		}
	}, t))), new ResizeObserver(() => ts(r)).observe(r), i(t), {
		el: r,
		set: i
	};
}
function tn(e, t) {
	let n = URL.createObjectURL(t instanceof Blob ? t : new Blob([t]));
	E("a", {
		href: n,
		download: e
	}).click(), setTimeout(() => URL.revokeObjectURL(n), 1e4);
}
function nn(e) {
	return new Promise((t) => {
		let n = E("input", {
			type: "file",
			accept: e
		});
		n.onchange = () => t(n.files?.[0] ?? null), n.oncancel = () => t(null), n.click();
	});
}
var rn = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[T:]/g, "-");
function an(e, t) {
	let n = (r) => {
		e.signal.aborted || (e.visible && t(r), requestAnimationFrame(n));
	};
	requestAnimationFrame(n);
}
function A(e, t, n) {
	let r = setInterval(n, e);
	t.addEventListener("abort", () => clearInterval(r));
}
function on(e) {
	let t = devicePixelRatio, [n, r] = [e.clientWidth, e.clientHeight], [i, a] = [Math.max(1, Math.round(n * t)), Math.max(1, Math.round(r * t))];
	(e.width !== i || e.height !== a) && (e.width = i, e.height = a);
	let o = e.getContext("2d");
	return o.setTransform(t, 0, 0, t, 0, 0), o.clearRect(0, 0, n, r), {
		g: o,
		w: n,
		h: r
	};
}
function sn() {
	let e = getComputedStyle(document.documentElement);
	return {
		bg: e.getPropertyValue("--bg").trim(),
		ink: e.getPropertyValue("--ink").trim()
	};
}
var j = 30, cn = class {
	el;
	view = E("div.mt-view");
	space = E("div");
	none;
	items = [];
	cols;
	key;
	at;
	queued = !1;
	follow = !1;
	onselect;
	onopen;
	constructor(e, t = {}) {
		this.cols = e, this.key = t.key ?? ((e) => e), this.none = E("div.mt-none", null, t.empty ?? "Nothing here yet."), this.el = E("div.panel.mt-list", {
			tabIndex: 0,
			role: "listbox"
		}, E("div.mt-head", null, ...e.map((e) => this.cell(e, e.label))), this.view), this.view.append(this.space, this.none), this.view.onscroll = () => this.draw(), this.view.onwheel = (e) => {
			e.deltaY < 0 && (this.follow = !1);
		}, new ResizeObserver(() => this.draw()).observe(this.view), this.el.onkeydown = (e) => {
			let t = {
				ArrowDown: 1,
				ArrowUp: -1,
				PageDown: 15,
				PageUp: -15,
				Home: -1e400,
				End: 1e400
			}[e.key];
			if (t !== void 0 && this.items.length) {
				e.preventDefault();
				let n = this.index();
				this.pick(Math.max(0, Math.min(this.items.length - 1, n < 0 ? 0 : n + t)));
			} else e.key === "Enter" && this.selected && (e.preventDefault(), this.onopen?.(this.selected));
		};
	}
	cell(e, t) {
		let n = E("div.mt-c", typeof t == "string" ? { title: t } : null, t);
		return e.width ? n.style.width = `${e.width}px` : n.classList.add("grow"), e.right && n.classList.add("r"), e.mono && n.classList.add("mono"), e.extra && n.classList.add("extra"), n;
	}
	index() {
		return this.at === void 0 ? -1 : this.items.findIndex((e) => this.key(e) === this.at);
	}
	get selected() {
		return this.items[this.index()];
	}
	pick(e) {
		let t = this.items[e];
		if (t === void 0) return;
		this.at = this.key(t), this.follow = !1;
		let n = e * j;
		n < this.view.scrollTop ? this.view.scrollTop = n : n + j > this.view.scrollTop + this.view.clientHeight && (this.view.scrollTop = n + j - this.view.clientHeight), this.draw(), this.onselect?.(t);
	}
	set(e) {
		this.items = e, this.queued || (this.queued = !0, requestAnimationFrame(() => {
			this.queued = !1, this.draw(), this.follow && (this.view.scrollTop = this.view.scrollHeight);
		}));
	}
	draw() {
		this.none.hidden = this.items.length > 0, this.space.style.height = `${this.items.length * j}px`;
		let e = Math.max(0, Math.floor(this.view.scrollTop / j) - 4), t = Math.min(this.items.length, e + Math.min(200, Math.ceil(this.view.clientHeight / j)) + 8), n = [];
		for (let r = e; r < t; r++) {
			let e = this.items[r], t = this.key(e) === this.at, i = E("div", {
				className: t ? "mt-line on" : "mt-line",
				role: "option",
				ariaSelected: String(t)
			}, ...this.cols.map((t) => this.cell(t, t.get(e))));
			i.style.top = `${r * j}px`, i.onpointerdown = () => this.pick(this.items.indexOf(e)), i.ondblclick = () => this.onopen?.(e), n.push(i);
		}
		this.space.replaceChildren(...n);
	}
}, 
// src/tools/assistant.ts
ln = "The user is in Multitool, an app inside the Tachyon browser for working with radio, Wi-Fi, networks and hardware. Its tools: Radio (receive-only, with an RTL-SDR USB stick: listening, decoding simple 433 MHz remotes, tracking planes), Wi-Fi (scanning and passive listening with an ESP32 board), Bluetooth (reading Low Energy devices), Packets (opening and reading captures), Devices (finding devices on the local network), Pins (ESP32 pins and I2C), Serial, and USB. Help them understand what they see, wire things up safely, and write configs or small programs. Be accurate about numbers, and say when you are not sure.", un = [
	"How do I hear planes with a USB radio stick?",
	"What does a Wi-Fi beacon tell you?",
	"How do I wire a temperature sensor to an ESP32?",
	"Write an Arduino sketch that blinks pin 2"
], 
// src/tools/bluetooth.ts
M = [
	[6144, "About the connection"],
	[6145, "Attributes"],
	[6154, "Device information"],
	[6159, "Battery"],
	[6149, "Clock"],
	[6153, "Thermometer"],
	[6157, "Heart rate"],
	[6146, "Alert"],
	[6147, "Link loss"],
	[6148, "Transmit power"],
	[6162, "Input device"],
	[6165, "Automation"],
	[6166, "Cycling speed"],
	[6168, "Cycling power"],
	[6170, "Environment"],
	[6171, "Body composition"],
	[6172, "User data"],
	[6173, "Weight scale"],
	[6182, "Fitness machine"],
	[65173, "Xiaomi"],
	[65194, "Eddystone beacon"],
	[65504, "Simple serial"],
	[65520, "Maker’s own"],
	["6e400001-b5a3-f393-e0a9-e50e24dcca9e", "Serial over Bluetooth"]
], N = {
	10752: "Name",
	10753: "Appearance",
	10777: "Battery level",
	10788: "Model",
	10789: "Serial number",
	10790: "Firmware",
	10791: "Hardware",
	10792: "Software",
	10793: "Maker",
	10807: "Heart rate",
	10862: "Temperature",
	10863: "Humidity"
}, dn = (e) => e.endsWith("-0000-1000-8000-00805f9b34fb") ? parseInt(e.slice(0, 8), 16) : null, er = (e) => M.find(([t]) => t === (dn(e) ?? e))?.[1];
function tr(e, t) {
	let n = dn(t), r = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
	if (!r.length) return "empty";
	if (n === 10777) return `${r[0]}%`;
	if (n === 10807) return `${r[0] & 1 ? e.getUint16(1, !0) : r[1]} beats a minute`;
	if (n === 10862 && r.length >= 2) return `${e.getInt16(0, !0) / 100} °C`;
	if (n === 10863 && r.length >= 2) return `${e.getUint16(0, !0) / 100}%`;
	let i = [...r].map((e) => e.toString(16).padStart(2, "0")).join(" ");
	return r.every((e) => e >= 32 && e < 127 || e === 0) ? `“${new TextDecoder().decode(r).replaceAll("\0", "")}”` : i;
}
var nr = {
	id: "bluetooth",
	name: "Bluetooth",
	group: "Signals",
	icon: "<path d=\"m4.500 5 7 6L8 14V2l3.500 3-7 6\"/>",
	open: function(e) {
		let t = null, n = E("span.muted.small"), r = E("div.mt-cards.mt-scroll"), i = () => r.replaceChildren(E("div.panel.mt-pad", null, E("p.muted", null, "Connect to a Bluetooth Low Energy device and see everything it offers: battery, readings, settings. You can read values and watch them change."))), a = O("Connect", D(e, async () => {
			if (t) return s();
			if (!navigator.bluetooth || !await navigator.bluetooth.getAvailability()) throw Error("Bluetooth is off, or this browser does not support it. On Linux, turn on chrome://flags/#enable-web-bluetooth first.");
			let i = await navigator.bluetooth.requestDevice({
				acceptAllDevices: !0,
				optionalServices: M.map(([e]) => e)
			});
			t = i, i.addEventListener("gattserverdisconnected", () => {
				t === i && (e.tachyon.toast(`${i.name || "The device"} disconnected.`), s());
			}, { signal: e.signal }), a.textContent = "Cancel", n.textContent = `Connecting to ${i.name || "device"}…`;
			try {
				let e = await (await i.gatt.connect()).getPrimaryServices(), s = [];
				for (let t of e) {
					let e = [];
					for (let n of await t.getCharacteristics().catch(() => [])) e.push(o(n));
					s.push(E("div.panel.mt-pad.mt-stack", null, E("div.mt-row", null, E("b", null, er(t.uuid) ?? "Unknown service"), E("span.muted.mono.small", null, dn(t.uuid)?.toString(16) ?? t.uuid)), ...e));
				}
				if (t !== i) return;
				r.replaceChildren(...s), n.textContent = i.name || "Unnamed device", a.textContent = "Disconnect";
			} catch (e) {
				throw await s(), e;
			}
		}), "primary");
		function o(t) {
			let n = E("span.mono.mt-value"), r = t.properties, i = D(e, async () => {
				n.textContent = tr(await t.readValue(), t.uuid);
			}), a = [];
			if (r.read && a.push(E("button.chip", {
				type: "button",
				onclick: i
			}, "Read")), r.notify || r.indicate) {
				let r = !1;
				t.addEventListener("characteristicvaluechanged", () => {
					t.value && (n.textContent = tr(t.value, t.uuid));
				});
				let i = E("button.chip", {
					type: "button",
					onclick: D(e, async () => {
						r ? await t.stopNotifications() : await t.startNotifications(), r = !r, i.classList.toggle("on", r);
					})
				}, "Watch");
				a.push(i);
			}
			if (r.write || r.writeWithoutResponse) {
				let n = E("input.field.mt-short", { placeholder: "Hex or \"text\"" });
				n.onkeydown = (i) => {
					i.key === "Enter" && D(e, async () => {
						let i = n.value.trim(), a = /^"(.*)"$/.exec(i), o = i.replace(/\s/g, "");
						if (!a && !/^([0-9a-f]{2})+$/i.test(o)) throw Error("Type bytes in hex, such as 01 ff, or text in quotes.");
						let s = a ? new TextEncoder().encode(a[1]) : Uint8Array.from(o.match(/../g), (e) => parseInt(e, 16));
						await (r.write ? t.writeValueWithResponse(s) : t.writeValueWithoutResponse(s)), e.tachyon.toast("Sent");
					})();
				}, a.push(n);
			}
			let o = dn(t.uuid);
			return E("div.mt-row", null, E("span", null, o && N[o] || E("span.mono.small", null, o?.toString(16) ?? t.uuid)), n, E("span.spacer"), ...a);
		}
		async function s() {
			let e = t;
			t = null, a.textContent = "Connect", n.textContent = "", i(), e?.gatt?.disconnect(), await e?.forget?.();
		}
		i(), e.root.append(E("div.app-top", null, E("h1", null, "Bluetooth"), n, E("span.spacer"), a), r), e.signal.addEventListener("abort", () => void s());
	}
}, 
// src/lib/scan.ts
rr = [
	[80, "Web page"],
	[8080, "Web page"],
	[8008, "Chromecast"],
	[8123, "Home Assistant"],
	[1400, "Sonos"],
	[8060, "Roku"],
	[631, "Printer"],
	[5e3, "NAS or web app"],
	[3e3, "Web app"],
	[8e3, "Web app"],
	[8096, "Jellyfin"],
	[32400, "Plex"],
	[9e3, "Web app"],
	[8081, "Web page"]
];
async function ir(e, t, n, r) {
	let i = performance.now(), a = AbortSignal.timeout(n), o = {
		mode: "no-cors",
		cache: "no-store",
		credentials: "omit",
		redirect: "follow",
		signal: AbortSignal.any([r, a]),
		targetAddressSpace: "local"
	};
	try {
		return await fetch(`http://${e}:${t}/`, o), {
			answer: "web",
			ms: performance.now() - i
		};
	} catch {
		return r.throwIfAborted(), {
			answer: a.aborted ? "silent" : "refused",
			ms: performance.now() - i
		};
	}
}
var ar = class extends Error {};
async function or(e, t, n) {
	let r = e.values();
	await Promise.all(Array.from({ length: t }, async () => {
		for (let e of r) await n(e);
	}));
}
function sr(e) {
	let t = /^\s*(\d+)\.(\d+)\.(\d+)(?:\.\S*)?\s*$/.exec(e), n = t ? [
		Number(t[1]),
		Number(t[2]),
		Number(t[3])
	] : [], [r, i] = n, a = r === 10 || r === 172 && i >= 16 && i <= 31 || r === 192 && i === 168 || r === 169 && i === 254 || r === 100 && i >= 64 && i <= 127;
	if (!t || n.some((e) => e > 255)) throw Error("Type a network like 192.168.1");
	if (!a) throw Error("That is a public address. The scanner only covers local networks, such as 192.168.1");
	return Array.from({ length: 254 }, (e, t) => `${n.join(".")}.${t + 1}`);
}
var cr = [
	"192.168.1.1",
	"192.168.0.1",
	"192.168.1.254",
	"192.168.0.254",
	"10.0.0.1",
	"10.0.0.138",
	"192.168.2.1",
	"192.168.4.1",
	"192.168.8.1",
	"192.168.10.1",
	"192.168.50.1",
	"192.168.68.1",
	"192.168.86.1",
	"192.168.88.1",
	"192.168.100.1",
	"192.168.178.1",
	"172.16.0.1",
	"10.1.1.1",
	"10.0.1.1",
	"172.20.10.1"
];
async function lr(e) {
	let t = [];
	if (await or(cr, 10, async (n) => {
		let r = await ir(n, 80, 2e3, e);
		r.answer !== "silent" && t.push({
			ip: n,
			...r
		});
	}), t.length > cr.length * .8) throw new ar();
	return t.sort((e, t) => Number(t.answer === "web") - Number(e.answer === "web") || e.ms - t.ms), t[0]?.ip.split(".").slice(0, 3).join(".") ?? null;
}
async function ur(e, t, n) {
	let r = [], i = 0;
	if (await or(e, 48, async (a) => {
		let o = await ir(a, 80, 1500, t);
		o.answer !== "silent" && r.push({
			ip: a,
			ms: o.ms,
			web: o.answer === "web" ? [80] : []
		}), n.progress(++i, e.length);
	}), e.length > 20 && r.length > e.length * .9) throw new ar();
	r.forEach((e) => n.host(e));
	let a = r.flatMap((e) => rr.slice(1).map(([t]) => ({
		h: e,
		port: t
	})));
	i = 0, await or(a, 32, async ({ h: e, port: r }) => {
		(await ir(e.ip, r, 1200, t)).answer === "web" && (e.web.push(r), e.web.sort((e, t) => e - t), n.host(e)), n.progress(++i, a.length);
	}), await or(r.filter((e) => e.web.includes(80)), 8, async (e) => {
		await dr(e, t) && n.host(e);
	});
}
async function dr(e, t) {
	let n = [
		["/api/config", (e) => e.bridgeid ? ["Hue bridge", e.name] : null],
		["/json/info", (e) => e.brand === "WLED" ? ["WLED light", e.name] : null],
		["/shelly", (e) => e.mac && (e.type || e.model) ? ["Shelly", e.name ?? e.model ?? e.type] : null]
	];
	for (let [r, i] of n) try {
		let n = {
			cache: "no-store",
			credentials: "omit",
			signal: AbortSignal.any([t, AbortSignal.timeout(1500)]),
			targetAddressSpace: "local"
		}, a = i(await (await fetch(`http://${e.ip}${r}`, n)).json());
		if (a) return [e.kind, e.name] = a, !0;
	} catch {
		t.throwIfAborted();
	}
	return !1;
}
// src/tools/devices.ts
var ei = new Map(rr), ti = "The browser did not let this page reach your network. Allow local network access for this site, check that you are connected, and try again.";
async function ni() {
	let e;
	for (let t of ["local-network", "local-network-access"]) try {
		e = await navigator.permissions.query({ name: t });
		break;
	} catch {}
	if (e && e.state !== "granted") {
		if (e.state === "prompt") {
			let t = e, n = new Promise((e) => {
				t.onchange = () => e();
			}), r = new WebSocket("ws://192.168.1.1/"), i = new Promise((e) => {
				r.onclose = () => e();
			});
			await Promise.race([n, i]), r.close();
		}
		if (e.state === "denied") throw Error(ti);
	}
}
var P = {
	id: "devices",
	name: "Devices",
	group: "Network",
	icon: "<rect x=\"5.5\" y=\"2\" width=\"5\" height=\"4\" rx=\"1\"/><rect x=\"1.8\" y=\"10\" width=\"4.6\" height=\"4\" rx=\"1\"/><rect x=\"9.6\" y=\"10\" width=\"4.6\" height=\"4\" rx=\"1\"/><path d=\"M8 6v2M4.1 10V8h7.8v2\"/>",
	open: function(e) {
		let t = /* @__PURE__ */ new Map(), n = null, r = new cn([
			{
				label: "Address",
				width: 150,
				mono: !0,
				get: (e) => e.ip
			},
			{
				label: "What it looks like",
				get: (e) => [e.kind, e.name].filter(Boolean).join(": ") || i(e)
			},
			{
				label: "Open",
				get: (e) => e.web.map((e) => `${e} ${ei.get(e)}`).join(", "),
				extra: !0
			},
			{
				label: "Answered in",
				width: 104,
				right: !0,
				get: (e) => `${Math.round(e.ms)} ms`
			}
		], {
			key: (e) => e.ip,
			empty: "Press Scan to look for devices on your network: routers, printers, TVs, smart home gear."
		});
		r.onopen = (e) => {
			let t = e.web[0];
			t && window.open(`http://${e.ip}:${t}/`, "_blank", "noopener");
		};
		let i = (e) => /\.(1|254)$/.test(e.ip) && e.web.includes(80) ? "Probably your router" : e.web.map((e) => ei.get(e)).find((e) => !/web/i.test(e)) ?? (e.web.length ? "Has a web page" : "Something is there"), a = E("input", {
			placeholder: "Network, such as 192.168.1 (or leave empty to find it)",
			spellcheck: !1,
			onkeydown: (e) => {
				e.key === "Enter" && c();
			}
		}), o = E("span.muted.small"), s = E("i"), c = D(e, async () => {
			if (n) return n.abort();
			let i = n = new AbortController(), c = AbortSignal.any([i.signal, e.signal]);
			l.textContent = "Stop";
			try {
				let e = a.value.trim() && sr(a.value);
				await ni(), t = /* @__PURE__ */ new Map(), r.set([]);
				let n = e;
				if (!n) {
					o.textContent = "Finding your network…";
					let e = await lr(c);
					if (!e) throw Error("Could not find your network by itself. Type the first three numbers of your address, such as 192.168.1");
					a.value = e, n = sr(e);
				}
				let i = (e) => Number(e.split(".")[3]);
				await ur(n, c, {
					host: (e) => {
						t.set(e.ip, e), r.set([...t.values()].sort((e, t) => i(e.ip) - i(t.ip)));
					},
					progress: (e, t) => {
						s.style.width = `${e / t * 100}%`, o.textContent = t === n.length ? `Looking for devices, ${e} of ${t}` : "Checking what they offer";
					}
				});
			} catch (e) {
				if (e instanceof ar) throw Error(ti);
				if (!i.signal.aborted) throw e;
			} finally {
				n = null, l.textContent = "Scan", s.style.width = "0", o.textContent = t.size ? `${t.size} device${t.size === 1 ? "" : "s"}` : "";
			}
		}), l = O("Scan", c, "primary");
		e.root.append(E("div.app-top", null, E("h1", null, "Devices"), k(la.search, a), o, E("span.spacer"), l), E("div.mt-meter", null, s), r.el, E("p.muted.small", null, "Double-click a device to open its page. Devices that ignore strangers, such as most phones, will not show up."));
	}
}, 
// src/lib/dissect.ts
ri = (e, t = 2) => e.toString(16).padStart(t, "0"), F = new TextDecoder("utf-8"), I = class {
	d;
	v;
	constructor(e) {
		this.d = e, this.v = new DataView(e.buffer, e.byteOffset, e.byteLength);
	}
	get size() {
		return this.d.length;
	}
	u8(e) {
		return this.v.getUint8(e);
	}
	u16(e, t = !1) {
		return this.v.getUint16(e, t);
	}
	u32(e, t = !1) {
		return this.v.getUint32(e, t);
	}
	mac(e) {
		return this.v.getUint8(e + 5), [...this.d.subarray(e, e + 6)].map((e) => ri(e)).join(":");
	}
	ip4(e) {
		return this.v.getUint8(e + 3), this.d.subarray(e, e + 4).join(".");
	}
	ip6(e) {
		let t = Array.from({ length: 8 }, (t, n) => this.u16(e + n * 2).toString(16)), n = [0, 0];
		for (let e = 0; e < 8; e++) {
			let r = 0;
			for (; t[e + r] === "0";) r++;
			r > n[1] && (n = [e, r]);
		}
		return n[1] < 2 ? t.join(":") : `${t.slice(0, n[0]).join(":")}::${t.slice(n[0] + n[1]).join(":")}`;
	}
}, ii = {
	2048: "IPv4",
	2054: "ARP",
	34525: "IPv6",
	33024: "VLAN",
	34958: "EAPOL",
	35020: "LLDP"
}, ai = {
	20: "FTP-DATA",
	21: "FTP",
	22: "SSH",
	23: "TELNET",
	25: "SMTP",
	80: "HTTP",
	110: "POP3",
	123: "NTP",
	137: "NBNS",
	143: "IMAP",
	443: "HTTPS",
	445: "SMB",
	554: "RTSP",
	853: "DoT",
	1883: "MQTT",
	1900: "SSDP",
	3306: "MySQL",
	3389: "RDP",
	5060: "SIP",
	5432: "Postgres",
	6379: "Redis",
	8080: "HTTP"
}, oi = {
	1: "A",
	2: "NS",
	5: "CNAME",
	6: "SOA",
	12: "PTR",
	15: "MX",
	16: "TXT",
	28: "AAAA",
	33: "SRV",
	65: "HTTPS",
	255: "ANY"
};
function L(e, t, n, r, i) {
	let a = {
		name: t,
		at: n,
		len: r,
		fields: i.map(([e, t, n, r]) => ({
			name: e,
			value: t,
			at: n,
			len: r
		}))
	};
	return e.layers.push(a), a;
}
function si(e, t, n) {
	n.dst = e.mac(t), n.src = e.mac(t + 6);
	let r = e.u16(t + 12), i = t + 14, a = [
		[
			"Destination",
			n.dst,
			t,
			6
		],
		[
			"Source",
			n.src,
			t + 6,
			6
		],
		[
			"Type",
			ii[r] ?? `0x${ri(r, 4)}`,
			t + 12,
			2
		]
	];
	r === 33024 && (a.push([
		"VLAN",
		`${e.u16(i) & 4095}`,
		i,
		2
	]), r = e.u16(i + 2), i += 4), L(n, "Ethernet", t, i - t, a), ci(e, r, i, n);
}
function ci(e, t, n, r) {
	r.proto = ii[t] ?? `0x${ri(t, 4)}`, t === 2048 || t === 34525 ? li(e, n, r) : t === 2054 ? function(e, t, n) {
		let r = e.u16(t + 6), [i, a, o, s] = [
			e.mac(t + 8),
			e.ip4(t + 14),
			e.mac(t + 18),
			e.ip4(t + 24)
		];
		L(n, "ARP", t, 28, [
			[
				"Operation",
				r === 1 ? "request" : r === 2 ? "reply" : `${r}`,
				t + 6,
				2
			],
			[
				"Sender MAC",
				i,
				t + 8,
				6
			],
			[
				"Sender IP",
				a,
				t + 14,
				4
			],
			[
				"Target MAC",
				o,
				t + 18,
				6
			],
			[
				"Target IP",
				s,
				t + 24,
				4
			]
		]), n.info = r === 1 ? `Who has ${s}? Tell ${a}` : `${a} is at ${i}`;
	}(e, n, r) : t === 34958 && function(e, t, n) {
		n.proto = "EAPOL";
		let r = e.u8(t + 1);
		if (r !== 3) {
			n.info = [
				"EAP packet",
				"Start",
				"Logoff"
			][r] ?? `Type ${r}`, L(n, "EAPOL", t, 4, [[
				"Type",
				n.info,
				t + 1,
				1
			]]);
			return;
		}
		let i = e.u16(t + 5), [a, o, s, c] = [
			i & 128,
			i & 256,
			i & 64,
			i & 512
		], l = a && !o ? 1 : a && s ? 3 : c ? 4 : 2;
		n.info = `Key exchange, message ${l} of 4`, L(n, "EAPOL key", t, 4 + e.u16(t + 2), [[
			"Message",
			`${l} of 4`,
			t + 5,
			2
		], [
			"Key info",
			`0x${ri(i, 4)}`,
			t + 5,
			2
		]]);
	}(e, n, r);
}
function li(e, t, n) {
	let r = e.u8(t) >> 4, i, a, o;
	if (r === 4) {
		let r = (e.u8(t) & 15) * 4, s = e.u16(t + 2);
		i = e.u8(t + 9), n.src = e.ip4(t + 12), n.dst = e.ip4(t + 16), L(n, "IPv4", t, r, [
			[
				"Total length",
				`${s}`,
				t + 2,
				2
			],
			[
				"Time to live",
				`${e.u8(t + 8)}`,
				t + 8,
				1
			],
			[
				"Protocol",
				`${i}`,
				t + 9,
				1
			],
			[
				"Source",
				n.src,
				t + 12,
				4
			],
			[
				"Destination",
				n.dst,
				t + 16,
				4
			]
		]), a = t + r, o = s ? Math.min(e.size, t + s) : e.size;
		let c = e.u16(t + 6) & 8191;
		if (n.proto = "IPv4", c) {
			n.info = `Fragment at ${c * 8}`;
			return;
		}
	} else if (r === 6) {
		let r = e.u16(t + 4);
		for (i = e.u8(t + 6), n.src = e.ip6(t + 8), n.dst = e.ip6(t + 24), L(n, "IPv6", t, 40, [
			[
				"Payload length",
				`${r}`,
				t + 4,
				2
			],
			[
				"Next header",
				`${i}`,
				t + 6,
				1
			],
			[
				"Hop limit",
				`${e.u8(t + 7)}`,
				t + 7,
				1
			],
			[
				"Source",
				n.src,
				t + 8,
				16
			],
			[
				"Destination",
				n.dst,
				t + 24,
				16
			]
		]), a = t + 40, o = Math.min(e.size, a + r); i === 0 || i === 43 || i === 60;) i = e.u8(a), a += (e.u8(a + 1) + 1) * 8;
		n.proto = "IPv6";
	} else {
		n.info = `Unknown IP version ${r}`;
		return;
	}
	i === 6 ? function(e, t, n, r) {
		let [i, a, o, s] = [
			e.u16(t),
			e.u16(t + 2),
			e.u32(t + 4),
			e.u32(t + 8)
		], c = (e.u8(t + 12) >> 4) * 4, l = e.u8(t + 13), u = [
			"FIN",
			"SYN",
			"RST",
			"PSH",
			"ACK",
			"URG"
		].filter((e, t) => l & 1 << t).join(" ");
		L(r, "TCP", t, c, [
			[
				"Source port",
				`${i}`,
				t,
				2
			],
			[
				"Destination port",
				`${a}`,
				t + 2,
				2
			],
			[
				"Sequence",
				`${o}`,
				t + 4,
				4
			],
			[
				"Acknowledgment",
				`${s}`,
				t + 8,
				4
			],
			[
				"Flags",
				u || "none",
				t + 13,
				1
			],
			[
				"Window",
				`${e.u16(t + 14)}`,
				t + 14,
				2
			]
		]);
		let d = t + c, f = Math.max(0, n - d);
		if (r.proto = ai[a] ?? ai[i] ?? "TCP", r.info = `${i} > ${a}  ${u}  ${f} bytes`, f) {
			if (e.u8(d) === 22 && e.u8(d + 1) === 3) (function(e, t, n, r) {
				r.proto = "TLS";
				let i = e.u8(t + 5);
				r.info = {
					1: "Client hello",
					2: "Server hello",
					11: "Certificate"
				}[i] ?? "Handshake";
				let a = L(r, "TLS", t, n - t, [[
					"Handshake",
					r.info,
					t + 5,
					1
				]]);
				if (i !== 1) return;
				let o = t + 9 + 2 + 32;
				o += 1 + e.u8(o), o += 2 + e.u16(o), o += 1 + e.u8(o);
				let s = o + 2 + e.u16(o);
				for (o += 2; o + 4 <= s;) {
					let [t, n] = [e.u16(o), e.u16(o + 2)];
					if (t === 0) {
						let t = e.u16(o + 7), n = F.decode(e.d.subarray(o + 9, o + 9 + t));
						a.fields.push({
							name: "Server name",
							value: n,
							at: o + 9,
							len: t
						}), r.info = `Client hello to ${n}`;
						return;
					}
					o += 4 + n;
				}
			})(e, d, n, r);
			else {
				let t = F.decode(e.d.subarray(d, Math.min(n, d + 2048)));
				if (/^(GET|POST|PUT|HEAD|DELETE|OPTIONS|PATCH|HTTP\/1)/.test(t)) {
					let e = t.split("\r\n\r\n")[0].split("\r\n");
					r.proto = "HTTP", r.info = e[0];
					let n = d;
					L(r, "HTTP", d, f, e.map((e, t) => {
						let r = n;
						n += e.length + 2;
						let i = e.indexOf(": ");
						return t && i > 0 ? [
							e.slice(0, i),
							e.slice(i + 2),
							r,
							e.length
						] : [
							"Line",
							e,
							r,
							e.length
						];
					}));
				} else L(r, "Data", d, f, [[
					"Length",
					`${f} bytes`,
					d,
					f
				]]);
			}
		}
	}(e, a, o, n) : i === 17 ? function(e, t, n, r) {
		let [i, a] = [e.u16(t), e.u16(t + 2)];
		L(r, "UDP", t, 8, [
			[
				"Source port",
				`${i}`,
				t,
				2
			],
			[
				"Destination port",
				`${a}`,
				t + 2,
				2
			],
			[
				"Length",
				`${e.u16(t + 4)}`,
				t + 4,
				2
			]
		]);
		let o = t + 8, s = (...e) => e.includes(i) || e.includes(a);
		r.proto = ai[a] ?? ai[i] ?? "UDP", r.info = `${i} > ${a}  ${n - o} bytes`, s(53, 5353) ? function(e, t, n, r, i) {
			i.proto = r;
			let a = e.u16(t + 2) & 32768, [o, s] = [e.u16(t + 4), e.u16(t + 6)], c = L(i, r, t, n - t, [[
				"Kind",
				a ? "answer" : "question",
				t + 2,
				2
			]]), l = t + 12, u = [], d = [];
			for (let n = 0; n < o; n++) {
				let [n, r] = ui(e, t, l), i = e.u16(r), a = `${oi[i] ?? i} ${n}`;
				c.fields.push({
					name: "Question",
					value: a,
					at: l,
					len: r + 4 - l
				}), u.push(a), l = r + 4;
			}
			for (let n = 0; n < s; n++) {
				let [n, r] = ui(e, t, l), i = e.u16(r), a = e.u16(r + 8), o = r + 10, s = i === 1 ? e.ip4(o) : i === 28 ? e.ip6(o) : i === 5 || i === 12 || i === 2 ? ui(e, t, o)[0] : i === 33 ? `${ui(e, t, o + 6)[0]} port ${e.u16(o + 4)}` : `${a} bytes`;
				c.fields.push({
					name: "Answer",
					value: `${oi[i] ?? i} ${n} = ${s}`,
					at: l,
					len: o + a - l
				}), d.push(s), l = o + a;
			}
			i.info = a ? `${u[0] ?? "Answer"} = ${d.join(", ") || "nothing"}` : u.join(", ");
		}(e, o, n, s(5353) ? "mDNS" : "DNS", r) : s(67, 68) ? function(e, t, n, r) {
			r.proto = "DHCP";
			let i = [
				"",
				"Discover",
				"Offer",
				"Request",
				"Decline",
				"Ack",
				"Nak",
				"Release",
				"Inform"
			], a = L(r, "DHCP", t, n - t, [[
				"Client MAC",
				e.mac(t + 28),
				t + 28,
				6
			], [
				"Your IP",
				e.ip4(t + 16),
				t + 16,
				4
			]]), o = "", s = "";
			for (let r = t + 240; r < n && e.u8(r) !== 255;) {
				let t = e.u8(r);
				if (t === 0) {
					r++;
					continue;
				}
				let n = e.u8(r + 1);
				t === 53 && a.fields.push({
					name: "Message",
					value: o = i[e.u8(r + 2)] ?? "?",
					at: r,
					len: n + 2
				}), t === 12 && a.fields.push({
					name: "Host name",
					value: s = F.decode(e.d.subarray(r + 2, r + 2 + n)),
					at: r,
					len: n + 2
				}), r += 2 + n;
			}
			r.info = [o, s].filter(Boolean).join(" from ");
		}(e, o, n, r) : s(1900) ? (r.info = F.decode(e.d.subarray(o, n)).split("\r\n")[0], L(r, "SSDP", o, n - o, [[
			"Line",
			r.info,
			o,
			r.info.length
		]])) : s(443) && (r.proto = "QUIC");
	}(e, a, o, n) : i === 1 || i === 58 ? function(e, t, n, r, i) {
		let a = e.u8(t), o = r ? {
			1: "Destination unreachable",
			3: "Time exceeded",
			128: "Ping request",
			129: "Ping reply",
			133: "Router solicitation",
			134: "Router advertisement",
			135: "Neighbour solicitation",
			136: "Neighbour advertisement"
		} : {
			0: "Ping reply",
			3: "Destination unreachable",
			5: "Redirect",
			8: "Ping request",
			11: "Time exceeded"
		};
		i.proto = r ? "ICMPv6" : "ICMP", i.info = o[a] ?? `Type ${a}`, L(i, i.proto, t, n - t, [[
			"Type",
			`${a} ${o[a] ?? ""}`.trim(),
			t,
			1
		], [
			"Code",
			`${e.u8(t + 1)}`,
			t + 1,
			1
		]]);
	}(e, a, o, i === 58, n) : n.info = `IP protocol ${i}`;
}
function ui(e, t, n) {
	let r = [], i = -1;
	for (let a = 0; a < 64; a++) {
		let a = e.u8(n);
		if (a === 0) return [r.join(".") || ".", i < 0 ? n + 1 : i];
		(a & 192) == 192 ? (i < 0 && (i = n + 2), n = t + (e.u16(n) & 16383)) : (r.push(F.decode(e.d.subarray(n + 1, n + 1 + a))), n += 1 + a);
	}
	return [`${r.join(".")} [looping name]`, i < 0 ? n : i];
}
var di = [
	"Association request",
	"Association response",
	"Reassociation request",
	"Reassociation response",
	"Probe request",
	"Probe response",
	"",
	"",
	"Beacon",
	"ATIM",
	"Disassociation",
	"Authentication",
	"Deauthentication",
	"Action"
], ea = {
	8: "Block ack request",
	9: "Block ack",
	10: "PS-Poll",
	11: "RTS",
	12: "CTS",
	13: "Ack",
	14: "CF-End"
};
function ta(e, t, n) {
	let r = e.u8(t), i = e.u8(t + 1), a = r >> 2 & 3, o = r >> 4;
	if (n.proto = "802.11", a === 1) {
		n.info = ea[o] ?? `Control ${o}`, n.dst = e.mac(t + 4);
		let r = o === 8 || o === 9 || o === 10 || o === 11;
		r && (n.src = e.mac(t + 10)), L(n, "802.11 control", t, r ? 16 : 10, [[
			"Kind",
			n.info,
			t,
			1
		], [
			"Receiver",
			n.dst,
			t + 4,
			6
		]]);
		return;
	}
	let [s, c, l] = [
		e.mac(t + 4),
		e.mac(t + 10),
		e.mac(t + 16)
	], u = i & 1, d = i & 2, f = 24;
	if (u && d && (f += 6), a === 0) {
		n.src = c, n.dst = s, n.info = di[o] || `Management ${o}`;
		let r = L(n, "802.11 management", t, f, [
			[
				"Kind",
				n.info,
				t,
				1
			],
			[
				"To",
				s,
				t + 4,
				6
			],
			[
				"From",
				c,
				t + 10,
				6
			],
			[
				"Network ID",
				l,
				t + 16,
				6
			]
		]);
		if (i & 64) {
			n.info += " (protected)";
			return;
		}
		if ((o === 10 || o === 12) && r.fields.push({
			name: "Reason",
			value: `${e.u16(t + 24, !0)}`,
			at: t + 24,
			len: 2
		}), o === 8 || o === 5 || o === 4) {
			let r = na(e.d.subarray(t)), i = t + 24 + (o === 4 ? 0 : 12), a = r?.ssid || (o === 4 ? "any network" : "hidden network");
			n.info += ` "${a}"`;
			let s = [[
				"Name",
				a,
				i,
				2 + (r?.ssidLen ?? 0)
			]];
			o !== 4 && r && s.push([
				"Security",
				r.security,
				i,
				e.size - i
			], [
				"Channel",
				`${r.channel ?? "?"}`,
				i,
				e.size - i
			]), L(n, "Network details", i, e.size - i, s);
		}
	} else n.dst = u ? l : s, n.src = d ? u ? e.mac(t + 24) : l : c, o & 8 && (f += 2), L(n, "802.11 data", t, f, [
		[
			"Address 1",
			s,
			t + 4,
			6
		],
		[
			"Address 2",
			c,
			t + 10,
			6
		],
		[
			"Address 3",
			l,
			t + 16,
			6
		],
		[
			"Encrypted",
			i & 64 ? "yes" : "no",
			t + 1,
			1
		]
	]), o & 4 ? n.info = "No data (power saving)" : i & 64 ? n.info = `Encrypted data, ${e.size - t - f} bytes` : e.u8(t + f) === 170 && e.u8(t + f + 1) === 170 ? ci(e, e.u16(t + f + 6), t + f + 8, n) : n.info = `Data, ${e.size - t - f} bytes`;
}
function na(e) {
	if (e.length < 26 || e[0] >> 2 & 3) return null;
	let t = e[0] >> 4;
	if (t !== 8 && t !== 5 && t !== 4) return null;
	let n = new I(e), r = {
		bssid: n.mac(16),
		ssid: "",
		ssidLen: 0,
		security: "Open"
	}, i = 24;
	if (t !== 4) {
		if (e.length < 36) return null;
		n.u16(34, !0) & 16 && (r.security = "WEP"), i = 36;
	}
	for (; i + 2 <= e.length;) {
		let [t, a] = [e[i], e[i + 1]], o = i + 2;
		if (o + a > e.length) break;
		if (t === 0) {
			r.ssidLen = a;
			let t = e.subarray(o, o + a);
			r.ssid = t.every((e) => e === 0) ? "" : F.decode(t);
		} else t === 3 && a ? r.channel = e[o] : t === 61 && a ? r.channel ??= e[o] : t === 48 && a >= 10 ? r.security = ra(n, o, a) : t === 221 && a >= 4 && n.u32(o) === 5304833 && !r.security.startsWith("WPA") && (r.security = "WPA");
		i = o + a;
	}
	return r;
}
function ra(e, t, n) {
	let r = t + n, i = t + 6;
	if ((i += 2 + e.u16(i, !0) * 4) + 2 > r) return "WPA2";
	let a = e.u16(i, !0), o = /* @__PURE__ */ new Set();
	for (let t = 0; t < a && i + 6 + t * 4 <= r; t++) o.add(e.u8(i + 2 + t * 4 + 3));
	let s = o.has(8) || o.has(24), c = o.has(2) || o.has(6);
	return s ? c ? "WPA2/WPA3" : "WPA3" : o.has(18) ? "OWE" : o.has(1) || o.has(5) || o.has(12) ? "Enterprise" : "WPA2";
}
// src/tools/packets.ts
var ia = /* @__PURE__ */ new WeakMap(), aa = (e) => {
	let t = ia.get(e);
	return t || ia.set(e, t = function(e) {
		let t = {
			src: "",
			dst: "",
			proto: "?",
			info: "",
			layers: []
		}, n = new I(e.data);
		try {
			if (e.link === 1) si(n, 0, t);
			else if (e.link === 105) ta(n, 0, t);
			else if (e.link === 127) {
				let e = n.u16(2, !0);
				L(t, "Radiotap", 0, e, [[
					"Header length",
					`${e}`,
					2,
					2
				]]), ta(n, e, t);
			} else e.link === 101 ? li(n, 0, t) : (t.proto = `LINK ${e.link}`, t.info = "This kind of capture is not decoded yet");
		} catch (e) {
			if (!(e instanceof RangeError)) throw e;
			t.info = `${t.info} [cut short]`.trim();
		}
		return t;
	}(e)), t;
}, oa = (e) => ({
	id: "packets",
	name: "Packets",
	group: "Network",
	icon: "<path d=\"M2.5 4.5h11M2.5 8h7M2.5 11.5h9\"/>",
	open(t) {
		let n = [], r = /* @__PURE__ */ new WeakMap(), i = 1, a = 0, o = -1, s = [], c = !0, l = new cn([
			{
				label: "#",
				width: 64,
				right: !0,
				extra: !0,
				get: (e) => String(r.get(e) ?? "")
			},
			{
				label: "Time",
				width: 86,
				right: !0,
				extra: !0,
				get: (t) => ((t.time - e.packets[0].time) / 1e3).toFixed(3)
			},
			{
				label: "From",
				width: 160,
				mono: !0,
				get: (e) => aa(e).src
			},
			{
				label: "To",
				width: 160,
				mono: !0,
				get: (e) => aa(e).dst
			},
			{
				label: "Kind",
				width: 84,
				get: (e) => aa(e).proto
			},
			{
				label: "What it says",
				get: (e) => aa(e).info
			}
		], { empty: "Open a capture file (pcap or pcapng), or listen to Wi-Fi with a board and packets will arrive here." });
		l.follow = !0;
		let u = (e) => {
			if (!s.length) return !0;
			let t = aa(e), n = `${t.src} ${t.dst} ${t.proto} ${t.info}`.toLowerCase();
			return s.every((e) => n.includes(e));
		}, d = E("input", {
			placeholder: "Filter: an address, a kind, or a word",
			spellcheck: !1,
			oninput: () => {
				s = d.value.toLowerCase().split(/\s+/).filter(Boolean), o = -1, c = !0;
			}
		}), f = E("span.muted.small"), p = O("Pause", () => {
			e.paused = !e.paused, p.textContent = e.paused ? "Resume" : "Pause";
		}), m = E("div.mt-tree.mt-scroll"), h = E("div.mt-hex.mono.mt-scroll"), g = E("div.mt-split.mt-detail", { hidden: !0 }, E("div.panel.mt-stack", null, m), E("div.panel.mt-stack", null, h));
		function _(e, t = -1, n = 0) {
			let r = [], i = Math.min(e.data.length, 2048);
			for (let a = 0; a < i; a += 16) {
				let o = e.data.subarray(a, Math.min(a + 16, i)), s = (e) => a + e >= t && a + e < t + n, c = E("div", null, E("span.muted", null, `${a.toString(16).padStart(4, "0")}  `));
				o.forEach((e, t) => c.append(E("span", { className: s(t) ? "on" : "" }, e.toString(16).padStart(2, "0")), t === 7 ? "  " : " ")), c.append("   ".repeat(16 - o.length) + (o.length < 8 ? " " : "") + " "), o.forEach((e, t) => c.append(E("span", { className: s(t) ? "on" : "" }, e >= 32 && e < 127 ? String.fromCharCode(e) : "·"))), r.push(c);
			}
			e.data.length > i && r.push(E("div.muted", null, `… ${e.data.length - i} more bytes`)), h.replaceChildren(...r);
		}
		t.root.append(E("div.app-top", null, E("h1", null, "Packets"), k(la.search, d), f, E("span.spacer"), p, O("Clear", () => e.replace([])), O("Save", D(t, async () => {
			if (!n.length) throw Error("There are no packets to save yet.");
			tn(`${rn()}.pcap`, function(e) {
				let t = e[0]?.link ?? 1;
				if (e.some((e) => e.link !== t)) throw Error("These packets come from different kinds of network, so they cannot share one file.");
				let n = new Uint8Array(24 + e.reduce((e, t) => e + 16 + t.data.length, 0)), r = new DataView(n.buffer);
				r.setUint32(0, 0xa1b2c3d4, !0), r.setUint16(4, 2, !0), r.setUint16(6, 4, !0), r.setUint32(16, 65535, !0), r.setUint32(20, t, !0);
				let i = 24;
				for (let t of e) {
					let e = Math.floor(t.time / 1e3);
					r.setUint32(i, e, !0), r.setUint32(i + 4, Math.min(999999, Math.round((t.time - e * 1e3) * 1e3)), !0), r.setUint32(i + 8, t.data.length, !0), r.setUint32(i + 12, t.length, !0), n.set(t.data, i + 16), i += 16 + t.data.length;
				}
				return n;
			}(n));
		})), O("Open file", D(t, async () => {
			let t = await nn(".pcap,.pcapng,.cap");
			if (!t) return;
			let n = function(e) {
				if (e.byteLength < 24) throw Error("This file is too short to be a capture.");
				return new DataView(e).getUint32(0, !0) === 0xa0d0d0a ? function(e) {
					let t = new DataView(e), n = [], r = !0, i = [], a = 0;
					for (; a + 12 <= e.byteLength;) {
						t.getUint32(a, !0) === 0xa0d0d0a && (r = t.getUint32(a + 8, !0) === 439041101, i = []);
						let o = t.getUint32(a, r), s = t.getUint32(a + 4, r);
						if (s < 12 || a + s > e.byteLength) break;
						if (o === 1) {
							let e = 1e3, n = a + 16;
							for (; n + 4 <= a + s - 4;) {
								let i = t.getUint16(n, r), a = t.getUint16(n + 2, r);
								if (i === 0) break;
								if (i === 9) {
									let r = t.getUint8(n + 4);
									e = (r & 128 ? 2 ** (r & 127) : 10 ** r) / 1e3;
								}
								n += 4 + (a + 3 & -4);
							}
							i.push({
								link: t.getUint16(a + 8, r),
								perMs: e
							});
						} else if (o === 6) {
							let o = i[t.getUint32(a + 8, r)], c = t.getUint32(a + 20, r);
							if (o && c <= s - 32) {
								let i = t.getUint32(a + 12, r) * 2 ** 32 + t.getUint32(a + 16, r);
								n.push({
									time: i / o.perMs,
									length: t.getUint32(a + 24, r),
									link: o.link,
									data: new Uint8Array(e, a + 28, c)
								});
							}
						} else if (o === 3 && i[0]) {
							let o = t.getUint32(a + 8, r);
							n.push({
								time: 0,
								length: o,
								link: i[0].link,
								data: new Uint8Array(e, a + 12, Math.min(o, s - 16))
							});
						}
						a += s;
					}
					return n;
				}(e) : function(e) {
					let t = new DataView(e), n = {
						0xa1b2c3d4: [!0, 1e3],
						0xd4c3b2a1: [!1, 1e3],
						0xa1b23c4d: [!0, 1e6],
						0x4d3cb2a1: [!1, 1e6]
					}[t.getUint32(0, !0)];
					if (!n) throw Error("This is not a pcap or pcapng file.");
					let [r, i] = n, a = t.getUint32(20, r) & 65535, o = [], s = 24;
					for (; s + 16 <= e.byteLength;) {
						let n = t.getUint32(s + 8, r);
						if (s + 16 + n > e.byteLength) break;
						o.push({
							time: t.getUint32(s, r) * 1e3 + t.getUint32(s + 4, r) / i,
							length: t.getUint32(s + 12, r),
							link: a,
							data: new Uint8Array(e, s + 16, n)
						}), s += 16 + n;
					}
					return o;
				}(e);
			}(await t.arrayBuffer());
			if (!n.length) throw Error("That capture has no packets in it.");
			l.follow = !1, e.replace(n);
		}), "primary")), l.el, g), l.onselect = (e) => {
			let n = aa(e);
			g.hidden = !1, m.replaceChildren(E("div.mt-row.mt-pad", null, E("b", null, n.proto), E("span.muted", null, `${e.length} bytes${e.rssi === void 0 ? "" : `, ${e.rssi} dBm, channel ${e.channel}`}`), E("span.spacer"), E("button.chip", {
				type: "button",
				onclick: () => t.ask("Explain this packet. What is it doing, and is anything unusual?", `Kind: ${n.proto}
From: ${n.src}
To: ${n.dst}
Summary: ${n.info}
${e.rssi === void 0 ? "" : `Signal: ${e.rssi} dBm on Wi-Fi channel ${e.channel}
`}
${n.layers.map((e) => `${e.name}
${e.fields.map((e) => `  ${e.name}: ${e.value}`).join("\n")}`).join("\n")}`)
			}, "Ask AI")), ...n.layers.map((t) => E("details", { open: !0 }, E("summary", null, t.name), E("dl", null, ...t.fields.map((t) => {
				let n = E("div", null, E("dt", null, t.name), E("dd", null, t.value));
				return n.onpointerenter = () => _(e, t.at, t.len), n.onpointerleave = () => _(e), n;
			}))))), _(e);
		}, e.addEventListener("change", () => {
			c = !0;
		}, { signal: t.signal }), A(100, t.signal, () => {
			if (!c) return;
			c = !1;
			let t = e.packets;
			for (o !== e.epoch && (o = e.epoch, n = [], a = 0, t.length || (i = 1, r = /* @__PURE__ */ new WeakMap(), g.hidden = !0, l.follow = !0)); a < t.length; a++) {
				let e = t[a];
				r.has(e) || r.set(e, i++), u(e) && n.push(e);
			}
			f.textContent = t.length ? s.length ? `${n.length.toLocaleString()} of ${t.length.toLocaleString()}` : t.length.toLocaleString() : "", l.set(n);
		});
	}
}), 
// src/tools/pins.ts
sa = {
	32: "pin expander",
	35: "light sensor (BH1750)",
	39: "LCD adapter",
	41: "distance sensor (VL53L0X)",
	56: "temperature (AHT20)",
	60: "OLED display",
	61: "OLED display",
	64: "power or humidity sensor",
	68: "temperature (SHT3x)",
	72: "voltage reader (ADS1115)",
	80: "memory chip",
	87: "memory chip or pulse sensor",
	90: "touch or heat sensor",
	104: "clock or motion sensor",
	105: "motion sensor",
	118: "weather sensor (BME280)",
	119: "weather sensor (BME280)"
}, ca = (e, t) => ({
	id: "pins",
	name: "Pins",
	group: "Hardware",
	icon: "<rect x=\"4.5\" y=\"2.5\" width=\"7\" height=\"11\" rx=\"1.5\"/><path d=\"M2 5h2.5M2 8h2.5M2 11h2.5M11.5 5H14M11.5 8H14M11.5 11H14\"/>",
	open(n) {
		let r = /* @__PURE__ */ new Map(), i = t(n, "Connect an ESP32 board and its pins show up here. You can read switches and sensors, turn things on, and dim or drive them."), a = E("div.mt-pins.mt-scroll"), [o, s] = [E("input.field.mt-tiny", {
			value: "21",
			title: "Data pin (SDA)"
		}), E("input.field.mt-tiny", {
			value: "22",
			title: "Clock pin (SCL)"
		})], c = E("p.mt-note", { hidden: !0 }), l = E("div.mt-row", null, E("span.muted", null, "I2C chips on data"), o, E("span.muted", null, "clock"), s, O("Find chips", D(n, () => e.send(`i2c ${Number(o.value)} ${Number(s.value)}`))));
		n.root.append(E("div.app-top", null, E("h1", null, "Pins"), E("span.spacer"), l), i, c, a);
		let u = "";
		function d() {
			let t = e.state === "on";
			if (i.hidden = t, l.hidden = a.hidden = !t, !t) {
				c.hidden = !0, u = "";
				return;
			}
			if (u === e.chip) return;
			u = e.chip;
			let d = /S3/.test(e.chip), f = /C3/.test(e.chip);
			[o.value, s.value] = d ? ["8", "9"] : f ? ["5", "6"] : ["21", "22"], r = new Map(e.pins.map((t) => [t.n, function(t) {
				let r = E("output.mono"), i = E("canvas"), a = {
					pin: t,
					use: "off",
					el: E("div.panel.mt-pin"),
					value: r,
					trace: i,
					points: []
				}, o = E("div.mt-row"), s = E("input", {
					type: "range",
					min: "0",
					max: "100",
					value: "50",
					title: "How much of the time the pin is on"
				}), c = E("input.field.mt-tiny", {
					value: "1000",
					title: "Times a second"
				}), l = D(n, async () => {
					r.textContent = `${s.value}%`, await e.send(`pwm ${t.n} ${Number(c.value) || 1e3} ${s.value}`);
				});
				s.oninput = l, c.onchange = l;
				let u = E("button.toggle", {
					type: "button",
					title: "Turn the pin on or off",
					onclick: D(n, async () => {
						let n = u.classList.toggle("on");
						r.textContent = n ? "high" : "low", await e.send(`out ${t.n} ${+!!n}`);
					})
				}), d = D(n, async () => {
					a.points = [], r.textContent = "", u.classList.remove("on"), o.replaceChildren(...a.use === "out" ? [u] : a.use === "pwm" ? [
						s,
						c,
						E("span.muted.small", null, "Hz")
					] : []), a.el.classList.toggle("live", a.use === "in" || a.use === "adc"), a.use === "pwm" ? await l() : a.use === "out" ? (r.textContent = "low", await e.send(`out ${t.n} 0`)) : a.use === "in" ? await e.send(`in ${t.n} up`) : await e.send(`off ${t.n}`);
				}), f = [["off", "Off"], ["in", "Read"]];
				t.adc && f.push(["adc", "Volts"]), t.out && f.push(["out", "Switch"], ["pwm", "Dim"]);
				let p = en(f, "off", (e) => {
					a.use = e, d();
				});
				return a.el.append(E("div.mt-row", null, E("b", null, String(t.n)), p.el, E("span.spacer"), r), o, i), a;
			}(t)])), a.replaceChildren(...[...r.values()].map((e) => e.el));
		}
		e.addEventListener("state", d, { signal: n.signal }), e.onMessage((e) => {
			if (e.type !== "json") return;
			let t = e.json, i = performance.now();
			if (t.levels) for (let [e, n] of Object.entries(t.levels)) {
				let t = r.get(Number(e));
				t?.use === "in" && (t.value.textContent = n ? "high" : "low", t.points.at(-1)?.[1] !== n && t.points.push([i, n]));
			}
			else if (t.adc !== void 0) {
				let e = r.get(t.adc);
				e?.use === "adc" && (e.value.textContent = `${(t.mv / 1e3).toFixed(2)} V`, e.points.push([i, t.mv / 3300]));
			} else t.i2c ? (c.hidden = !1, c.textContent = t.i2c.length ? `Found ${t.i2c.map((e) => `0x${e.toString(16)}${sa[e] ? `, likely a ${sa[e]}` : ""}`).join("; ")}.` : "No chips answered. Check power, ground and that data and clock are not swapped.") : t.error && n.visible && n.tachyon.toast(t.error);
		}, n.signal), A(100, n.signal, () => {
			if (e.state === "on") for (let t of r.values()) t.use === "adc" && e.send(`adc ${t.pin.n}`);
		}), an(n, (e) => {
			let t = sn().ink;
			for (let n of r.values()) {
				if (n.use !== "in" && n.use !== "adc") continue;
				for (; n.points.length > 1 && n.points[1][0] < e - 5e3;) n.points.shift();
				let { g: r, w: i, h: a } = on(n.trace);
				r.strokeStyle = t, r.lineWidth = 1.5, r.beginPath();
				let o = NaN;
				for (let [t, s] of n.points) {
					let c = Math.max(0, (1 - (e - t) / 5e3) * i), l = a - 4 - Math.min(1, s) * (a - 8);
					n.use === "in" && !Number.isNaN(o) && r.lineTo(c, o), r.lineTo(c, l), o = l;
				}
				Number.isNaN(o) || r.lineTo(i, o), r.stroke();
			}
		}), d();
	}
});
// node_modules/@jtarrio/signals/dist/demod/modes.js
function e(e, t, n) {
	to.set(e, {
		demod: t,
		config: n
	});
}
function ua(e) {
	return new (no(e)).config(e).mode;
}
function da(e) {
	return new (no(e)).config(e);
}
var eo = class {
	base;
	constructor(e) {
		this.base = e;
	}
	get mode() {
		return typeof this.base == "string" && (this.base = this.create(this.base)), this.base;
	}
	set mode(e) {
		this.base = e;
	}
	hasStereo() {
		return !1;
	}
	getStereo() {
		return !1;
	}
	setStereo(e) {
		return this;
	}
	hasBandwidth() {
		return !1;
	}
	setBandwidth(e) {
		return this;
	}
	hasSquelch() {
		return !1;
	}
	getSquelch() {
		return 0;
	}
	setSquelch(e) {
		return this;
	}
}, to = /* @__PURE__ */ new Map();
function no(e) {
	let t = typeof e == "string" ? e : e.scheme, n = to.get(t);
	if (!n) throw `Scheme "${t}" was not registered.`;
	return n;
}
// node_modules/@jtarrio/signals/dist/players/audioplayer.js
var ro = class e {
	static OUT_RATE = 48e3;
	constructor(e) {
		this.newAudioContext = e?.newAudioContext || (() => new AudioContext()), this.timeBuffer = e?.timeBuffer || .05, this.pool = /* @__PURE__ */ new Map(), this.lastPlayedAt = -1, this.ac = void 0, this.gainNode = void 0, this.gain = 0;
	}
	newAudioContext;
	timeBuffer;
	pool = /* @__PURE__ */ new Map();
	lastPlayedAt;
	ac;
	gainNode;
	gain;
	play(t, n) {
		(this.ac === void 0 || this.gainNode === void 0) && (this.ac = this.newAudioContext(), this.gainNode = this.ac.createGain(), this.gainNode.gain.value = this.gain, this.gainNode.connect(this.ac.destination));
		let r = this.ac.currentTime, i = this.lastPlayedAt + t.length / e.OUT_RATE;
		this.lastPlayedAt = i > r ? i : r + this.timeBuffer;
		let a = this.getBuffer(t.length);
		a.copyToChannel(t, 0), a.copyToChannel(n, 1);
		let o = new AudioBufferSourceNode(this.ac, { buffer: a });
		o.connect(this.gainNode), o.onended = () => this.returnBuffer(a), o.start(this.lastPlayedAt);
	}
	setVolume(e) {
		this.gain = e, this.gainNode !== void 0 && (this.gainNode.gain.value = e);
	}
	getVolume() {
		return this.gain;
	}
	get sampleRate() {
		return 48e3;
	}
	getBuffer(t) {
		let n = this.pool.get(t);
		return n && n.length > 0 ? n.pop() : new AudioBuffer({
			sampleRate: e.OUT_RATE,
			numberOfChannels: 2,
			length: t
		});
	}
	returnBuffer(e) {
		let t = this.pool.get(e.length);
		t || (t = [], this.pool.set(e.length, t)), t.push(e);
	}
}, 
// node_modules/@jtarrio/signals/dist/demod/empty-demodulator.js
io = class extends EventTarget {
	constructor(e) {
		super(), this.inRate = 1024e3, this.player = e?.player || new ro(), this.squelchControl = new oo(this.player.sampleRate), this.modeOptions = e?.modeOptions || {}, this.mode = ua("WBFM"), this.demod = this.getScheme(this.mode), this.frequencyOffset = 0, this.latestStereo = !1;
	}
	inRate;
	player;
	squelchControl;
	modeOptions;
	mode;
	demod;
	frequencyOffset;
	latestStereo;
	expectingFrequency;
	setMode(e) {
		this.demod = this.getScheme(e, this.demod), this.mode = e;
	}
	getMode() {
		return this.mode;
	}
	setFrequencyOffset(e) {
		this.frequencyOffset = e;
	}
	getFrequencyOffset() {
		return this.frequencyOffset;
	}
	expectFrequencyAndSetOffset(e, t) {
		this.expectingFrequency = {
			center: e,
			offset: t
		};
	}
	setVolume(e) {
		this.player.setVolume(e);
	}
	getVolume() {
		return this.player.getVolume();
	}
	getScheme(e, t) {
		return e.scheme == t?.getMode().scheme ? (t.setMode(e), t) : function(e, t, n, r) {
			return new (no(n)).demod(e, t, n, r);
		}(this.inRate, this.player.sampleRate, e, this.modeOptions[e.scheme]);
	}
	setSampleRate(e) {
		this.inRate = e, this.demod = this.getScheme(this.mode, void 0);
	}
	receiveSamples(e) {
		this.expectingFrequency?.center === e.frequency && (this.frequencyOffset = this.expectingFrequency.offset, this.expectingFrequency = void 0);
		let { left: t, right: n, stereo: r, snr: i } = this.demod.demodulate(e.I, e.Q, this.frequencyOffset);
		this.squelchControl.applySquelch(this.mode, t, n, i), this.player.play(t, n), r != this.latestStereo && (this.dispatchEvent(new ao(r)), this.latestStereo = r);
	}
	addEventListener(e, t, n) {
		super.addEventListener(e, t, n);
	}
}, ao = class extends CustomEvent {
	constructor(e) {
		super("stereo-status", {
			detail: e,
			bubbles: !0,
			composed: !0
		});
	}
}, oo = class {
	sampleRate;
	constructor(e) {
		this.sampleRate = e;
	}
	countdown = 0;
	applySquelch(e, t, n, r) {
		let i = da(e);
		i.hasSquelch() && (i.getSquelch() < r ? this.countdown = .1 * this.sampleRate : this.countdown > 0 ? this.countdown -= t.length : (t.fill(0), n.fill(0)));
	}
}, 
// node_modules/@jtarrio/signals/dist/dsp/buffers.js
so = class {
	make;
	constructor(e, t, n) {
		this.make = e, this.buffers = [...Array(t).keys()].map(() => e(n || 0)), this.current = 0;
	}
	buffers;
	current;
	get(e) {
		let t = this.buffers[this.current];
		return t.length < e && (t = this.make(e), this.buffers[this.current] = t), this.current = (this.current + 1) % this.buffers.length, t.length == e ? t : t.subarray(0, e);
	}
}, R = class extends so {
	constructor(e, t) {
		super((e) => new Float32Array(e), e, t);
	}
}, z = class {
	constructor(e, t) {
		this.pools = new R(e * 2, t);
	}
	pools;
	get(e) {
		return [this.pools.get(e), this.pools.get(e)];
	}
}, co = class {
	buffer;
	constructor(e) {
		this.buffer = e, this.readPos = 0, this.writePos = 0, this.filled = 0;
	}
	readPos;
	writePos;
	filled;
	get capacity() {
		return this.buffer.length;
	}
	get available() {
		return this.filled;
	}
	clear() {
		this.readPos = 0, this.writePos = 0, this.filled = 0;
	}
	fill(e, t) {
		if (t === void 0 || t >= this.buffer.length) {
			this.buffer.fill(e), this.readPos = 0, this.writePos = 0, this.filled = this.buffer.length;
			return;
		}
		let n = t, r = this.writePos;
		for (; n > 0;) {
			let t = Math.min(n, this.buffer.length - r);
			this.buffer.subarray(r, r + t).fill(e), r = (r + t) % this.buffer.length, n -= t;
		}
		this.writePos = r, this.filled = Math.min(this.buffer.length, this.filled + t), this.filled == this.buffer.length && (this.readPos = this.writePos);
	}
	store(e) {
		let t = Math.min(e.length, this.buffer.length), { dstOffset: n } = this.doCopy(t, e, e.length - t, this.buffer, this.writePos);
		this.writePos = n, this.filled = Math.min(this.buffer.length, this.filled + t), this.filled == this.buffer.length && (this.readPos = this.writePos);
	}
	moveTo(e) {
		let t = Math.min(e.length, this.buffer.length, this.filled);
		if (t == 0) return 0;
		let { srcOffset: n } = this.doCopy(t, this.buffer, this.readPos, e, 0);
		return this.readPos = n, this.filled -= t, t;
	}
	consume(e) {
		let t = Math.min(this.filled, e);
		this.readPos = (this.readPos + t) % this.buffer.length, this.filled -= t;
	}
	copyTo(e) {
		let t = Math.min(e.length, this.buffer.length), n = (this.writePos + this.buffer.length - t) % this.buffer.length;
		this.doCopy(t, this.buffer, n, e, 0);
	}
	doCopy(e, t, n, r, i) {
		for (; e > 0;) {
			let a = Math.min(e, t.length - n, r.length - i);
			r.set(t.subarray(n, n + a), i), n = (n + a) % t.length, i = (i + a) % r.length, e -= a;
		}
		return {
			srcOffset: n,
			dstOffset: i
		};
	}
}, B = class extends co {
	constructor(e) {
		super(new Float32Array(e));
	}
}, lo = class {
	constructor(e) {
		this.ringI = new B(e), this.ringQ = new B(e);
	}
	ringI;
	ringQ;
	get capacity() {
		return this.ringI.capacity;
	}
	get available() {
		return this.ringI.available;
	}
	clear() {
		this.ringI.clear(), this.ringQ.clear();
	}
	fill(e, t, n) {
		this.ringI.fill(e, n), this.ringQ.fill(t, n);
	}
	store(e, t) {
		if (e.length == t.length) this.ringI.store(e), this.ringQ.store(t);
		else {
			let n = Math.min(e.length, t.length);
			this.ringI.store(e.subarray(0, n)), this.ringQ.store(t.subarray(0, n));
		}
	}
	moveTo(e, t) {
		return this.ringI.moveTo(e), this.ringQ.moveTo(t);
	}
	consume(e) {
		this.ringI.consume(e), this.ringQ.consume(e);
	}
	copyTo(e, t) {
		this.ringI.copyTo(e), this.ringQ.copyTo(t);
	}
};
// node_modules/@jtarrio/signals/dist/dsp/coefficients.js
function V(e, t, n, r) {
	r === void 0 && (r = 1), n += (n + 1) % 2;
	let i = t / e, a = new Float32Array(n), o = Math.floor(n / 2), s = 0;
	for (let e = 0; e < n; ++e) {
		let t;
		e == o ? t = 2 * Math.PI * i : (t = Math.sin(2 * Math.PI * i * (e - o)) / (e - o), t *= .54 - .46 * Math.cos(2 * Math.PI * e / (n - 1))), s += t, a[e] = t;
	}
	s /= r;
	for (let e = 0; e < n; ++e) a[e] /= s;
	return a;
}
function uo(e) {
	let t = new Float32Array(e);
	for (let n = 0; n < e; ++n) t[n] = .42 - .5 * Math.cos(2 * Math.PI * n / (e - 1)) + .08 * Math.cos(4 * Math.PI * n / (e - 1));
	return t;
}
// node_modules/@jtarrio/signals/dist/wasm/wasm-bytes.js
var t = new Uint8Array([
	0,
	97,
	115,
	109,
	1,
	0,
	0,
	0,
	1,
	19,
	3,
	96,
	1,
	127,
	1,
	127,
	96,
	3,
	127,
	127,
	127,
	1,
	127,
	96,
	2,
	127,
	127,
	1,
	127,
	3,
	7,
	6,
	2,
	0,
	0,
	1,
	0,
	1,
	5,
	3,
	1,
	0,
	0,
	6,
	26,
	5,
	127,
	1,
	65,
	0,
	11,
	127,
	1,
	65,
	0,
	11,
	127,
	1,
	65,
	0,
	11,
	127,
	1,
	65,
	0,
	11,
	127,
	1,
	65,
	0,
	11,
	7,
	113,
	7,
	8,
	99,
	111,
	101,
	102,
	115,
	80,
	116,
	114,
	0,
	0,
	7,
	100,
	97,
	116,
	97,
	80,
	116,
	114,
	0,
	1,
	8,
	99,
	111,
	110,
	118,
	111,
	108,
	118,
	101,
	0,
	2,
	18,
	99,
	111,
	110,
	118,
	111,
	108,
	118,
	101,
	87,
	105,
	116,
	104,
	83,
	116,
	114,
	105,
	100,
	101,
	0,
	3,
	17,
	99,
	111,
	110,
	118,
	111,
	108,
	118,
	101,
	69,
	120,
	112,
	97,
	110,
	100,
	105,
	110,
	103,
	0,
	4,
	27,
	99,
	111,
	110,
	118,
	111,
	108,
	118,
	101,
	69,
	120,
	112,
	97,
	110,
	100,
	105,
	110,
	103,
	87,
	105,
	116,
	104,
	83,
	116,
	114,
	105,
	100,
	101,
	0,
	5,
	6,
	109,
	101,
	109,
	111,
	114,
	121,
	2,
	0,
	10,
	241,
	12,
	6,
	88,
	0,
	32,
	0,
	36,
	0,
	35,
	0,
	65,
	3,
	107,
	65,
	0,
	35,
	0,
	65,
	4,
	79,
	27,
	36,
	1,
	32,
	1,
	36,
	2,
	2,
	127,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	35,
	3,
	65,
	2,
	116,
	106,
	35,
	4,
	65,
	2,
	116,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	0,
	63,
	0,
	74,
	4,
	64,
	32,
	0,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	65,
	128,
	136,
	2,
	11,
	78,
	0,
	32,
	0,
	36,
	3,
	2,
	127,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	35,
	3,
	65,
	2,
	116,
	106,
	35,
	4,
	65,
	2,
	116,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	0,
	63,
	0,
	74,
	4,
	64,
	32,
	0,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	11,
	211,
	2,
	3,
	7,
	127,
	1,
	123,
	1,
	125,
	2,
	127,
	32,
	0,
	36,
	4,
	65,
	127,
	2,
	127,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	35,
	3,
	65,
	2,
	116,
	106,
	35,
	4,
	65,
	2,
	116,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	1,
	63,
	0,
	74,
	4,
	64,
	32,
	1,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	13,
	0,
	26,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	35,
	3,
	65,
	2,
	116,
	106,
	11,
	34,
	4,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	33,
	3,
	32,
	4,
	33,
	2,
	3,
	64,
	32,
	0,
	32,
	7,
	75,
	4,
	64,
	65,
	128,
	136,
	2,
	33,
	5,
	32,
	3,
	33,
	1,
	65,
	0,
	33,
	6,
	35,
	1,
	4,
	125,
	253,
	12,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	33,
	8,
	3,
	64,
	32,
	5,
	253,
	0,
	4,
	0,
	32,
	1,
	253,
	0,
	4,
	0,
	32,
	8,
	253,
	133,
	2,
	33,
	8,
	32,
	5,
	65,
	16,
	106,
	33,
	5,
	32,
	1,
	65,
	16,
	106,
	33,
	1,
	32,
	6,
	65,
	4,
	106,
	34,
	6,
	35,
	1,
	73,
	13,
	0,
	11,
	32,
	8,
	253,
	31,
	0,
	32,
	8,
	253,
	31,
	1,
	146,
	32,
	8,
	253,
	31,
	2,
	146,
	32,
	8,
	253,
	31,
	3,
	146,
	67,
	0,
	0,
	0,
	0,
	146,
	5,
	67,
	0,
	0,
	0,
	0,
	11,
	33,
	9,
	3,
	64,
	32,
	6,
	35,
	0,
	73,
	4,
	64,
	32,
	9,
	32,
	5,
	42,
	2,
	0,
	32,
	1,
	42,
	2,
	0,
	148,
	146,
	33,
	9,
	32,
	5,
	65,
	4,
	106,
	33,
	5,
	32,
	1,
	65,
	4,
	106,
	33,
	1,
	32,
	6,
	65,
	1,
	106,
	33,
	6,
	12,
	1,
	11,
	11,
	32,
	2,
	32,
	9,
	56,
	2,
	0,
	32,
	2,
	65,
	4,
	106,
	33,
	2,
	32,
	3,
	65,
	4,
	106,
	33,
	3,
	32,
	7,
	65,
	1,
	106,
	33,
	7,
	12,
	1,
	11,
	11,
	32,
	4,
	11,
	220,
	2,
	3,
	6,
	127,
	1,
	123,
	1,
	125,
	2,
	127,
	32,
	0,
	36,
	4,
	65,
	127,
	2,
	127,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	35,
	3,
	65,
	2,
	116,
	106,
	35,
	4,
	65,
	2,
	116,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	3,
	63,
	0,
	74,
	4,
	64,
	32,
	3,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	13,
	0,
	26,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	35,
	3,
	65,
	2,
	116,
	106,
	11,
	34,
	5,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	32,
	2,
	65,
	2,
	116,
	106,
	33,
	4,
	32,
	5,
	33,
	2,
	3,
	64,
	32,
	0,
	32,
	8,
	75,
	4,
	64,
	65,
	128,
	136,
	2,
	33,
	6,
	32,
	4,
	33,
	3,
	65,
	0,
	33,
	7,
	35,
	1,
	4,
	125,
	253,
	12,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	33,
	9,
	3,
	64,
	32,
	6,
	253,
	0,
	4,
	0,
	32,
	3,
	253,
	0,
	4,
	0,
	32,
	9,
	253,
	133,
	2,
	33,
	9,
	32,
	6,
	65,
	16,
	106,
	33,
	6,
	32,
	3,
	65,
	16,
	106,
	33,
	3,
	32,
	7,
	65,
	4,
	106,
	34,
	7,
	35,
	1,
	73,
	13,
	0,
	11,
	32,
	9,
	253,
	31,
	0,
	32,
	9,
	253,
	31,
	1,
	146,
	32,
	9,
	253,
	31,
	2,
	146,
	32,
	9,
	253,
	31,
	3,
	146,
	67,
	0,
	0,
	0,
	0,
	146,
	5,
	67,
	0,
	0,
	0,
	0,
	11,
	33,
	10,
	3,
	64,
	32,
	7,
	35,
	0,
	73,
	4,
	64,
	32,
	10,
	32,
	6,
	42,
	2,
	0,
	32,
	3,
	42,
	2,
	0,
	148,
	146,
	33,
	10,
	32,
	6,
	65,
	4,
	106,
	33,
	6,
	32,
	3,
	65,
	4,
	106,
	33,
	3,
	32,
	7,
	65,
	1,
	106,
	33,
	7,
	12,
	1,
	11,
	11,
	32,
	2,
	32,
	10,
	56,
	2,
	0,
	32,
	2,
	65,
	4,
	106,
	33,
	2,
	32,
	4,
	32,
	1,
	65,
	2,
	116,
	106,
	33,
	4,
	32,
	8,
	65,
	1,
	106,
	33,
	8,
	12,
	1,
	11,
	11,
	32,
	5,
	11,
	252,
	2,
	3,
	9,
	127,
	1,
	123,
	1,
	125,
	2,
	127,
	32,
	0,
	35,
	2,
	108,
	36,
	4,
	65,
	127,
	2,
	127,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	35,
	3,
	65,
	2,
	116,
	106,
	35,
	4,
	65,
	2,
	116,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	1,
	63,
	0,
	74,
	4,
	64,
	32,
	1,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	13,
	0,
	26,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	35,
	3,
	65,
	2,
	116,
	106,
	11,
	34,
	5,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	33,
	3,
	32,
	5,
	33,
	1,
	3,
	64,
	32,
	0,
	32,
	9,
	75,
	4,
	64,
	32,
	1,
	33,
	4,
	65,
	128,
	136,
	2,
	33,
	6,
	65,
	0,
	33,
	8,
	3,
	64,
	32,
	8,
	35,
	2,
	73,
	4,
	64,
	32,
	3,
	33,
	2,
	65,
	0,
	33,
	7,
	35,
	1,
	4,
	125,
	253,
	12,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	33,
	10,
	3,
	64,
	32,
	6,
	253,
	0,
	4,
	0,
	32,
	2,
	253,
	0,
	4,
	0,
	32,
	10,
	253,
	133,
	2,
	33,
	10,
	32,
	6,
	65,
	16,
	106,
	33,
	6,
	32,
	2,
	65,
	16,
	106,
	33,
	2,
	32,
	7,
	65,
	4,
	106,
	34,
	7,
	35,
	1,
	73,
	13,
	0,
	11,
	32,
	10,
	253,
	31,
	0,
	32,
	10,
	253,
	31,
	1,
	146,
	32,
	10,
	253,
	31,
	2,
	146,
	32,
	10,
	253,
	31,
	3,
	146,
	67,
	0,
	0,
	0,
	0,
	146,
	5,
	67,
	0,
	0,
	0,
	0,
	11,
	33,
	11,
	3,
	64,
	32,
	7,
	35,
	0,
	73,
	4,
	64,
	32,
	11,
	32,
	6,
	42,
	2,
	0,
	32,
	2,
	42,
	2,
	0,
	148,
	146,
	33,
	11,
	32,
	6,
	65,
	4,
	106,
	33,
	6,
	32,
	2,
	65,
	4,
	106,
	33,
	2,
	32,
	7,
	65,
	1,
	106,
	33,
	7,
	12,
	1,
	11,
	11,
	32,
	4,
	32,
	11,
	56,
	2,
	0,
	32,
	4,
	65,
	4,
	106,
	33,
	4,
	32,
	8,
	65,
	1,
	106,
	33,
	8,
	12,
	1,
	11,
	11,
	32,
	1,
	35,
	2,
	65,
	2,
	116,
	106,
	33,
	1,
	32,
	3,
	65,
	4,
	106,
	33,
	3,
	32,
	9,
	65,
	1,
	106,
	33,
	9,
	12,
	1,
	11,
	11,
	32,
	5,
	11,
	149,
	3,
	3,
	7,
	127,
	1,
	125,
	1,
	123,
	2,
	127,
	32,
	0,
	35,
	2,
	108,
	36,
	4,
	65,
	127,
	2,
	127,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	35,
	3,
	65,
	2,
	116,
	106,
	35,
	4,
	65,
	2,
	116,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	3,
	63,
	0,
	74,
	4,
	64,
	32,
	3,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	13,
	0,
	26,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	35,
	3,
	65,
	2,
	116,
	106,
	11,
	34,
	6,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	35,
	0,
	35,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	33,
	4,
	32,
	6,
	33,
	3,
	3,
	64,
	32,
	2,
	35,
	2,
	79,
	4,
	64,
	32,
	2,
	35,
	2,
	107,
	33,
	2,
	32,
	4,
	65,
	4,
	106,
	33,
	4,
	12,
	1,
	11,
	11,
	3,
	64,
	32,
	0,
	32,
	7,
	75,
	4,
	64,
	35,
	0,
	32,
	2,
	108,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	33,
	9,
	32,
	4,
	33,
	5,
	65,
	0,
	33,
	8,
	35,
	1,
	4,
	125,
	253,
	12,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	33,
	11,
	3,
	64,
	32,
	9,
	253,
	0,
	4,
	0,
	32,
	5,
	253,
	0,
	4,
	0,
	32,
	11,
	253,
	133,
	2,
	33,
	11,
	32,
	9,
	65,
	16,
	106,
	33,
	9,
	32,
	5,
	65,
	16,
	106,
	33,
	5,
	32,
	8,
	65,
	4,
	106,
	34,
	8,
	35,
	1,
	73,
	13,
	0,
	11,
	32,
	11,
	253,
	31,
	0,
	32,
	11,
	253,
	31,
	1,
	146,
	32,
	11,
	253,
	31,
	2,
	146,
	32,
	11,
	253,
	31,
	3,
	146,
	67,
	0,
	0,
	0,
	0,
	146,
	5,
	67,
	0,
	0,
	0,
	0,
	11,
	33,
	10,
	3,
	64,
	32,
	8,
	35,
	0,
	73,
	4,
	64,
	32,
	10,
	32,
	9,
	42,
	2,
	0,
	32,
	5,
	42,
	2,
	0,
	148,
	146,
	33,
	10,
	32,
	9,
	65,
	4,
	106,
	33,
	9,
	32,
	5,
	65,
	4,
	106,
	33,
	5,
	32,
	8,
	65,
	1,
	106,
	33,
	8,
	12,
	1,
	11,
	11,
	32,
	3,
	32,
	10,
	56,
	2,
	0,
	32,
	3,
	65,
	4,
	106,
	33,
	3,
	32,
	1,
	32,
	2,
	106,
	33,
	2,
	3,
	64,
	32,
	2,
	35,
	2,
	79,
	4,
	64,
	32,
	2,
	35,
	2,
	107,
	33,
	2,
	32,
	4,
	65,
	4,
	106,
	33,
	4,
	12,
	1,
	11,
	11,
	32,
	7,
	65,
	1,
	106,
	33,
	7,
	12,
	1,
	11,
	11,
	32,
	6,
	11
]), n = new Uint8Array([
	0,
	97,
	115,
	109,
	1,
	0,
	0,
	0,
	1,
	17,
	4,
	96,
	0,
	1,
	127,
	96,
	0,
	0,
	96,
	1,
	127,
	1,
	127,
	96,
	1,
	127,
	0,
	3,
	11,
	10,
	0,
	2,
	0,
	0,
	0,
	0,
	0,
	3,
	1,
	1,
	5,
	3,
	1,
	0,
	0,
	6,
	16,
	3,
	127,
	1,
	65,
	0,
	11,
	127,
	1,
	65,
	0,
	11,
	127,
	1,
	65,
	0,
	11,
	7,
	155,
	1,
	11,
	12,
	103,
	101,
	116,
	70,
	102,
	116,
	76,
	101,
	110,
	103,
	116,
	104,
	0,
	0,
	8,
	99,
	111,
	101,
	102,
	115,
	80,
	116,
	114,
	0,
	1,
	11,
	114,
	101,
	97,
	108,
	68,
	97,
	116,
	97,
	80,
	116,
	114,
	0,
	2,
	11,
	105,
	109,
	97,
	103,
	68,
	97,
	116,
	97,
	80,
	116,
	114,
	0,
	3,
	12,
	101,
	120,
	112,
	110,
	67,
	111,
	101,
	102,
	115,
	80,
	116,
	114,
	0,
	4,
	15,
	101,
	120,
	112,
	110,
	82,
	101,
	97,
	108,
	68,
	97,
	116,
	97,
	80,
	116,
	114,
	0,
	5,
	15,
	101,
	120,
	112,
	110,
	73,
	109,
	97,
	103,
	68,
	97,
	116,
	97,
	80,
	116,
	114,
	0,
	6,
	3,
	102,
	102,
	116,
	0,
	7,
	13,
	101,
	120,
	112,
	97,
	110,
	100,
	82,
	101,
	97,
	108,
	70,
	102,
	116,
	0,
	8,
	15,
	99,
	111,
	108,
	108,
	97,
	112,
	115,
	101,
	82,
	101,
	97,
	108,
	70,
	102,
	116,
	0,
	9,
	6,
	109,
	101,
	109,
	111,
	114,
	121,
	2,
	0,
	10,
	171,
	13,
	10,
	4,
	0,
	35,
	0,
	11,
	94,
	0,
	32,
	0,
	36,
	1,
	32,
	0,
	65,
	1,
	118,
	65,
	4,
	106,
	36,
	0,
	2,
	127,
	35,
	0,
	65,
	3,
	116,
	65,
	0,
	35,
	2,
	27,
	34,
	0,
	32,
	0,
	32,
	0,
	35,
	0,
	65,
	2,
	116,
	34,
	0,
	35,
	1,
	65,
	2,
	116,
	32,
	0,
	106,
	106,
	106,
	106,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	0,
	63,
	0,
	74,
	4,
	64,
	32,
	0,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	65,
	128,
	136,
	2,
	11,
	12,
	0,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	11,
	18,
	0,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	35,
	0,
	65,
	2,
	116,
	106,
	11,
	98,
	1,
	1,
	127,
	65,
	1,
	36,
	2,
	2,
	127,
	35,
	0,
	65,
	2,
	116,
	34,
	0,
	35,
	1,
	65,
	2,
	116,
	106,
	32,
	0,
	106,
	35,
	0,
	65,
	3,
	116,
	34,
	0,
	106,
	32,
	0,
	106,
	32,
	0,
	106,
	65,
	255,
	135,
	6,
	106,
	65,
	16,
	118,
	34,
	0,
	63,
	0,
	74,
	4,
	64,
	32,
	0,
	63,
	0,
	107,
	64,
	0,
	12,
	1,
	11,
	65,
	0,
	11,
	65,
	0,
	72,
	4,
	64,
	65,
	127,
	15,
	11,
	35,
	0,
	65,
	2,
	116,
	34,
	0,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	106,
	32,
	0,
	106,
	11,
	36,
	1,
	1,
	127,
	35,
	0,
	65,
	2,
	116,
	34,
	0,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	32,
	0,
	106,
	106,
	35,
	0,
	65,
	3,
	116,
	65,
	0,
	35,
	2,
	27,
	106,
	11,
	41,
	1,
	1,
	127,
	35,
	0,
	65,
	3,
	116,
	65,
	0,
	35,
	2,
	27,
	34,
	0,
	32,
	0,
	35,
	0,
	65,
	2,
	116,
	34,
	0,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	32,
	0,
	106,
	106,
	106,
	106,
	11,
	253,
	4,
	3,
	13,
	127,
	8,
	123,
	10,
	125,
	67,
	0,
	0,
	128,
	191,
	67,
	0,
	0,
	128,
	63,
	32,
	0,
	27,
	34,
	29,
	253,
	19,
	33,
	20,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	34,
	12,
	35,
	0,
	65,
	2,
	116,
	106,
	33,
	9,
	65,
	0,
	33,
	0,
	3,
	64,
	32,
	0,
	35,
	0,
	73,
	4,
	64,
	32,
	12,
	32,
	0,
	65,
	1,
	106,
	65,
	2,
	116,
	34,
	8,
	106,
	42,
	2,
	0,
	33,
	23,
	32,
	12,
	32,
	0,
	65,
	2,
	106,
	65,
	2,
	116,
	34,
	7,
	106,
	42,
	2,
	0,
	33,
	28,
	32,
	12,
	32,
	0,
	65,
	3,
	106,
	65,
	2,
	116,
	34,
	6,
	106,
	42,
	2,
	0,
	33,
	26,
	32,
	0,
	65,
	2,
	116,
	34,
	1,
	32,
	9,
	106,
	34,
	5,
	42,
	2,
	0,
	33,
	27,
	32,
	8,
	32,
	9,
	106,
	34,
	4,
	42,
	2,
	0,
	33,
	25,
	32,
	7,
	32,
	9,
	106,
	34,
	3,
	42,
	2,
	0,
	33,
	31,
	32,
	6,
	32,
	9,
	106,
	34,
	2,
	42,
	2,
	0,
	33,
	30,
	32,
	1,
	32,
	12,
	106,
	34,
	1,
	42,
	2,
	0,
	33,
	22,
	32,
	1,
	32,
	22,
	32,
	23,
	146,
	34,
	24,
	32,
	28,
	146,
	32,
	26,
	146,
	56,
	2,
	0,
	32,
	8,
	32,
	12,
	106,
	32,
	22,
	32,
	23,
	147,
	34,
	23,
	32,
	29,
	32,
	30,
	32,
	31,
	147,
	148,
	34,
	22,
	147,
	56,
	2,
	0,
	32,
	7,
	32,
	12,
	106,
	32,
	24,
	32,
	28,
	147,
	32,
	26,
	147,
	56,
	2,
	0,
	32,
	6,
	32,
	12,
	106,
	32,
	23,
	32,
	22,
	146,
	56,
	2,
	0,
	32,
	5,
	32,
	27,
	32,
	25,
	146,
	34,
	24,
	32,
	31,
	146,
	32,
	30,
	146,
	56,
	2,
	0,
	32,
	4,
	32,
	27,
	32,
	25,
	147,
	34,
	23,
	32,
	29,
	32,
	28,
	32,
	26,
	147,
	148,
	34,
	22,
	147,
	56,
	2,
	0,
	32,
	3,
	32,
	24,
	32,
	31,
	147,
	32,
	30,
	147,
	56,
	2,
	0,
	32,
	2,
	32,
	23,
	32,
	22,
	146,
	56,
	2,
	0,
	32,
	0,
	65,
	4,
	106,
	33,
	0,
	12,
	1,
	11,
	11,
	65,
	8,
	33,
	13,
	3,
	64,
	32,
	13,
	35,
	0,
	77,
	4,
	64,
	32,
	13,
	65,
	2,
	116,
	65,
	224,
	135,
	2,
	106,
	34,
	2,
	32,
	13,
	65,
	1,
	118,
	34,
	6,
	65,
	2,
	116,
	106,
	33,
	1,
	65,
	0,
	33,
	8,
	3,
	64,
	32,
	8,
	35,
	0,
	73,
	4,
	64,
	32,
	2,
	33,
	0,
	32,
	1,
	33,
	3,
	32,
	8,
	65,
	2,
	116,
	34,
	5,
	32,
	12,
	106,
	34,
	10,
	32,
	6,
	65,
	2,
	116,
	34,
	4,
	106,
	33,
	7,
	32,
	4,
	32,
	5,
	32,
	9,
	106,
	34,
	11,
	106,
	33,
	5,
	65,
	0,
	33,
	4,
	3,
	64,
	32,
	4,
	32,
	6,
	73,
	4,
	64,
	32,
	11,
	253,
	0,
	4,
	0,
	33,
	21,
	32,
	10,
	32,
	10,
	253,
	0,
	4,
	0,
	34,
	15,
	32,
	0,
	253,
	0,
	4,
	0,
	34,
	14,
	32,
	7,
	253,
	0,
	4,
	0,
	34,
	19,
	253,
	230,
	1,
	32,
	3,
	253,
	0,
	4,
	0,
	32,
	20,
	253,
	230,
	1,
	34,
	18,
	32,
	5,
	253,
	0,
	4,
	0,
	34,
	17,
	253,
	230,
	1,
	253,
	229,
	1,
	34,
	16,
	253,
	228,
	1,
	253,
	11,
	4,
	0,
	32,
	7,
	32,
	15,
	32,
	16,
	253,
	229,
	1,
	253,
	11,
	4,
	0,
	32,
	11,
	32,
	21,
	32,
	14,
	32,
	17,
	253,
	230,
	1,
	32,
	18,
	32,
	19,
	253,
	230,
	1,
	253,
	228,
	1,
	34,
	14,
	253,
	228,
	1,
	253,
	11,
	4,
	0,
	32,
	5,
	32,
	21,
	32,
	14,
	253,
	229,
	1,
	253,
	11,
	4,
	0,
	32,
	0,
	65,
	16,
	106,
	33,
	0,
	32,
	3,
	65,
	16,
	106,
	33,
	3,
	32,
	10,
	65,
	16,
	106,
	33,
	10,
	32,
	11,
	65,
	16,
	106,
	33,
	11,
	32,
	7,
	65,
	16,
	106,
	33,
	7,
	32,
	5,
	65,
	16,
	106,
	33,
	5,
	32,
	4,
	65,
	4,
	106,
	33,
	4,
	12,
	1,
	11,
	11,
	32,
	8,
	32,
	13,
	106,
	33,
	8,
	12,
	1,
	11,
	11,
	32,
	13,
	65,
	1,
	116,
	33,
	13,
	12,
	1,
	11,
	11,
	11,
	175,
	3,
	2,
	7,
	125,
	13,
	127,
	35,
	0,
	65,
	2,
	116,
	34,
	8,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	34,
	9,
	106,
	33,
	11,
	32,
	9,
	35,
	0,
	34,
	14,
	65,
	1,
	107,
	65,
	2,
	116,
	34,
	7,
	106,
	33,
	17,
	32,
	7,
	32,
	11,
	106,
	33,
	16,
	35,
	0,
	65,
	1,
	116,
	65,
	1,
	107,
	65,
	2,
	116,
	34,
	7,
	32,
	8,
	32,
	11,
	106,
	34,
	10,
	35,
	0,
	65,
	3,
	116,
	65,
	0,
	35,
	2,
	27,
	34,
	12,
	106,
	34,
	13,
	106,
	33,
	15,
	32,
	7,
	32,
	12,
	32,
	13,
	106,
	34,
	19,
	106,
	33,
	18,
	32,
	13,
	32,
	9,
	42,
	2,
	0,
	34,
	0,
	32,
	11,
	42,
	2,
	0,
	34,
	1,
	146,
	67,
	0,
	0,
	0,
	63,
	148,
	56,
	2,
	0,
	32,
	19,
	67,
	0,
	0,
	0,
	0,
	56,
	2,
	0,
	32,
	14,
	65,
	2,
	116,
	34,
	7,
	32,
	13,
	106,
	32,
	0,
	32,
	1,
	147,
	67,
	0,
	0,
	0,
	63,
	148,
	56,
	2,
	0,
	32,
	7,
	32,
	19,
	106,
	67,
	0,
	0,
	0,
	0,
	56,
	2,
	0,
	32,
	10,
	65,
	4,
	106,
	33,
	7,
	32,
	8,
	32,
	10,
	106,
	65,
	4,
	106,
	33,
	10,
	32,
	9,
	65,
	4,
	106,
	33,
	12,
	32,
	11,
	65,
	4,
	106,
	33,
	11,
	32,
	13,
	65,
	4,
	106,
	33,
	13,
	32,
	19,
	65,
	4,
	106,
	33,
	9,
	65,
	1,
	33,
	8,
	3,
	64,
	32,
	8,
	32,
	14,
	73,
	4,
	64,
	32,
	12,
	42,
	2,
	0,
	34,
	0,
	32,
	17,
	42,
	2,
	0,
	34,
	1,
	147,
	33,
	4,
	32,
	13,
	32,
	0,
	32,
	1,
	146,
	32,
	7,
	42,
	2,
	0,
	34,
	5,
	32,
	11,
	42,
	2,
	0,
	34,
	3,
	32,
	16,
	42,
	2,
	0,
	34,
	2,
	146,
	34,
	1,
	148,
	146,
	32,
	10,
	42,
	2,
	0,
	34,
	0,
	32,
	4,
	148,
	146,
	67,
	0,
	0,
	128,
	62,
	148,
	34,
	6,
	56,
	2,
	0,
	32,
	9,
	32,
	3,
	32,
	2,
	147,
	32,
	5,
	32,
	4,
	148,
	147,
	32,
	0,
	32,
	1,
	148,
	146,
	67,
	0,
	0,
	128,
	62,
	148,
	34,
	0,
	56,
	2,
	0,
	32,
	15,
	32,
	6,
	56,
	2,
	0,
	32,
	18,
	32,
	0,
	140,
	56,
	2,
	0,
	32,
	7,
	65,
	4,
	106,
	33,
	7,
	32,
	10,
	65,
	4,
	106,
	33,
	10,
	32,
	12,
	65,
	4,
	106,
	33,
	12,
	32,
	11,
	65,
	4,
	106,
	33,
	11,
	32,
	17,
	65,
	4,
	107,
	33,
	17,
	32,
	16,
	65,
	4,
	107,
	33,
	16,
	32,
	13,
	65,
	4,
	106,
	33,
	13,
	32,
	9,
	65,
	4,
	106,
	33,
	9,
	32,
	15,
	65,
	4,
	107,
	33,
	15,
	32,
	18,
	65,
	4,
	107,
	33,
	18,
	32,
	8,
	65,
	1,
	106,
	33,
	8,
	12,
	1,
	11,
	11,
	11,
	194,
	2,
	2,
	6,
	125,
	10,
	127,
	35,
	0,
	34,
	13,
	65,
	1,
	107,
	65,
	2,
	116,
	34,
	11,
	35,
	1,
	65,
	2,
	116,
	65,
	128,
	136,
	2,
	106,
	34,
	10,
	35,
	0,
	65,
	2,
	116,
	34,
	9,
	106,
	34,
	8,
	32,
	9,
	106,
	34,
	7,
	35,
	0,
	65,
	3,
	116,
	65,
	0,
	35,
	2,
	27,
	34,
	6,
	106,
	34,
	12,
	106,
	33,
	14,
	32,
	6,
	32,
	12,
	106,
	34,
	6,
	32,
	11,
	106,
	33,
	11,
	32,
	10,
	32,
	12,
	42,
	2,
	0,
	34,
	1,
	32,
	12,
	32,
	13,
	65,
	2,
	116,
	106,
	42,
	2,
	0,
	34,
	0,
	146,
	56,
	2,
	0,
	32,
	8,
	32,
	1,
	32,
	0,
	147,
	56,
	2,
	0,
	32,
	7,
	65,
	4,
	106,
	33,
	15,
	32,
	7,
	32,
	9,
	106,
	65,
	4,
	106,
	33,
	9,
	32,
	12,
	65,
	4,
	106,
	33,
	12,
	32,
	6,
	65,
	4,
	106,
	33,
	7,
	32,
	10,
	65,
	4,
	106,
	33,
	10,
	32,
	8,
	65,
	4,
	106,
	33,
	8,
	65,
	1,
	33,
	6,
	3,
	64,
	32,
	6,
	32,
	13,
	73,
	4,
	64,
	32,
	12,
	42,
	2,
	0,
	34,
	1,
	32,
	14,
	42,
	2,
	0,
	34,
	0,
	147,
	33,
	2,
	32,
	10,
	32,
	1,
	32,
	0,
	146,
	32,
	15,
	42,
	2,
	0,
	34,
	4,
	32,
	7,
	42,
	2,
	0,
	34,
	3,
	32,
	11,
	42,
	2,
	0,
	34,
	1,
	146,
	34,
	0,
	148,
	147,
	32,
	9,
	42,
	2,
	0,
	34,
	5,
	32,
	2,
	148,
	146,
	56,
	2,
	0,
	32,
	8,
	32,
	3,
	32,
	1,
	147,
	32,
	4,
	32,
	2,
	148,
	146,
	32,
	5,
	32,
	0,
	148,
	146,
	56,
	2,
	0,
	32,
	15,
	65,
	4,
	106,
	33,
	15,
	32,
	9,
	65,
	4,
	106,
	33,
	9,
	32,
	12,
	65,
	4,
	106,
	33,
	12,
	32,
	7,
	65,
	4,
	106,
	33,
	7,
	32,
	14,
	65,
	4,
	107,
	33,
	14,
	32,
	11,
	65,
	4,
	107,
	33,
	11,
	32,
	10,
	65,
	4,
	106,
	33,
	10,
	32,
	8,
	65,
	4,
	106,
	33,
	8,
	32,
	6,
	65,
	1,
	106,
	33,
	6,
	12,
	1,
	11,
	11,
	11
]), 
// node_modules/@jtarrio/signals/dist/wasm/convolver.js
ns = new WebAssembly.Module(t);
function H(e) {
	if (e < 0) throw "could not reserve memory";
	return e;
}
var rs = class {
	wasm;
	constructor(e) {
		this.wasm = e;
	}
	setCoefs(e) {
		let t = H(this.wasm.coefsPtr(e.length, 1));
		new Float32Array(this.wasm.memory.buffer, t, e.length).set(e);
	}
	setCoefArray(e) {
		let t = e.map((e) => e.length).reduce((e, t) => Math.min(e, t)), n = e.length, r = H(this.wasm.coefsPtr(t, n)), i = new Float32Array(this.wasm.memory.buffer, r, n * t);
		for (let r = 0; r < n; r++) i.set(e[r].subarray(0, t), r * t);
	}
	convolve(e, t) {
		let n = H(this.wasm.dataPtr(e.length));
		new Float32Array(this.wasm.memory.buffer, n, e.length).set(e);
		let r = H(this.wasm.convolve(t));
		return new Float32Array(this.wasm.memory.buffer, r, t);
	}
	convolveWithStride(e, t, n, r) {
		let i = H(this.wasm.dataPtr(e.length));
		new Float32Array(this.wasm.memory.buffer, i, e.length).set(e);
		let a = H(this.wasm.convolveWithStride(t, n, r));
		return new Float32Array(this.wasm.memory.buffer, a, t);
	}
	convolveExpanding(e, t, n) {
		let r = H(this.wasm.dataPtr(e.length));
		new Float32Array(this.wasm.memory.buffer, r, e.length).set(e);
		let i = H(this.wasm.convolveExpanding(t));
		return new Float32Array(this.wasm.memory.buffer, i, t * n);
	}
	convolveExpandingWithStride(e, t, n, r) {
		let i = H(this.wasm.dataPtr(e.length));
		new Float32Array(this.wasm.memory.buffer, i, e.length).set(e);
		let a = H(this.wasm.convolveExpandingWithStride(t, n, r));
		return new Float32Array(this.wasm.memory.buffer, a, t);
	}
}, 
// node_modules/@jtarrio/signals/dist/wasm/fft.js
is = new WebAssembly.Module(n);
function as(e) {
	if (e < 0) throw "could not reserve memory";
	return e;
}
var os = class {
	wasm;
	constructor(e) {
		this.wasm = e;
	}
	setCoefs(e) {
		let t = as(this.wasm.coefsPtr(e.length));
		this.setArray(t, e.length, e);
	}
	setExpnCoefs(e) {
		let t = as(this.wasm.expnCoefsPtr());
		this.setArray(t, e.length, e);
	}
	fft(e, t, n) {
		let r = this.wasm.getFftLength(), i = this.setArray(this.wasm.realDataPtr(), r, e), a = this.setArray(this.wasm.imagDataPtr(), r, t);
		return this.wasm.fft(n), [i, a];
	}
	realFftPost() {
		let e = this.wasm.getFftLength();
		return this.wasm.expandRealFft(), [this.getArray(this.wasm.expnRealDataPtr(), e * 2), this.getArray(this.wasm.expnImagDataPtr(), e * 2)];
	}
	reverseRealFftPre(e, t) {
		let n = this.wasm.getFftLength();
		return this.setArray(this.wasm.expnRealDataPtr(), 2 * n, e), this.setArray(this.wasm.expnImagDataPtr(), 2 * n, t), this.wasm.collapseRealFft(), [this.getArray(this.wasm.realDataPtr(), n), this.getArray(this.wasm.imagDataPtr(), n)];
	}
	getArray(e, t) {
		return new Float32Array(this.wasm.memory.buffer, e, t);
	}
	setArray(e, t, n) {
		let r = this.getArray(e, t);
		return n.length > t ? r.set(n.subarray(0, t)) : (n.length < t && r.fill(0, n.length), r.set(n)), r;
	}
};
function ss() {
	return new os(new WebAssembly.Instance(is).exports);
}
// node_modules/@jtarrio/signals/dist/dsp/fft.js
function cs(e) {
	if (e < 4 && (e = 4), !(e - 1 & e)) return e;
	let t = 1;
	for (; t < e;) t <<= 1;
	return t;
}
var ls = class e {
	length;
	static ofLength(t) {
		return new e(cs(t));
	}
	constructor(e) {
		this.length = e, this.revIndex = ec(e), this.wasmFft = ss(), this.wasmFft.setCoefs(ds(e)), this.out = new z(4, e);
	}
	revIndex;
	wasmFft;
	out;
	transform(e, t) {
		let n = this.length, [r, i] = this.out.get(n);
		if (r.fill(0), i.fill(0), t === void 0) for (let t = 0; t < n && t < e.length; ++t) {
			let i = this.revIndex[t];
			r[i] = e[t] / n;
		}
		else for (let a = 0; a < n && a < e.length && a < t.length; ++a) {
			let o = this.revIndex[a];
			r[o] = e[a] / n, i[o] = t[a] / n;
		}
		let a = this.wasmFft.fft(r, i, !1);
		return r.set(a[0]), i.set(a[1]), [r, i];
	}
	reverse(e, t) {
		let n = this.length, [r, i] = this.out.get(n);
		r.fill(0), i.fill(0);
		for (let a = 0; a < n && a < e.length && a < t.length; ++a) {
			let n = this.revIndex[a];
			r[n] = e[a], i[n] = t[a];
		}
		let a = this.wasmFft.fft(r, i, !0);
		return r.set(a[0]), i.set(a[1]), [r, i];
	}
}, us = class e {
	length;
	static ofLength(t) {
		return new e(cs(t));
	}
	constructor(e) {
		this.length = e;
		let t = e / 2;
		this.revIndex = ec(t), this.wasmFft = ss(), this.wasmFft.setCoefs(ds(t)), this.wasmFft.setExpnCoefs(function(e) {
			let t = new Float32Array(2 * (e + 1)), n = 0;
			for (let r = 0; r < e; ++r) t[n++] = Math.cos(-Math.PI * r / e);
			for (let r = 0; r < e; ++r) t[n++] = Math.sin(-Math.PI * r / e);
			return t;
		}(t)), this.copyEven = new Float32Array(t), this.copyOdd = new Float32Array(t), this.out = new z(2, t), this.outReal = new R(2, e);
	}
	revIndex;
	wasmFft;
	out;
	outReal;
	copyEven;
	copyOdd;
	transform(e) {
		let t = this.length, n = t / 2;
		this.copyEven.fill(0), this.copyOdd.fill(0);
		for (let t = 0; t < n; ++t) {
			let r = this.revIndex[t];
			this.copyEven[r] = e[2 * t] / n, this.copyOdd[r] = e[2 * t + 1] / n;
		}
		this.wasmFft.fft(this.copyEven, this.copyOdd, !1);
		let r = this.wasmFft.realFftPost(), i = this.out.get(t);
		return i[0].set(r[0]), i[1].set(r[1]), i;
	}
	reverse(e, t) {
		let n = this.length, r = n / 2, [i, a] = this.wasmFft.reverseRealFftPre(e, t);
		for (let e = 0; e < r; ++e) {
			let t = this.revIndex[e];
			this.copyEven[t] = i[e], this.copyOdd[t] = a[e];
		}
		let [o, s] = this.wasmFft.fft(this.copyEven, this.copyOdd, !0), c = this.outReal.get(n);
		for (let e = 0; e < r; ++e) c[2 * e] = o[e], c[2 * e + 1] = s[e];
		return c;
	}
};
function ds(e) {
	let t = tc(e), n = 2 * e - 8, r = new Float32Array(n), i = 0;
	for (let e = 0, n = 4; e < t - 2; ++e, n *= 2) {
		for (let e = 0; e < n; ++e) r[i++] = Math.cos(-Math.PI * e / n);
		for (let e = 0; e < n; ++e) r[i++] = Math.sin(-Math.PI * e / n);
	}
	return r;
}
function ec(e) {
	let t = tc(e), n = new Int32Array(e);
	for (let r = 0; r < e; ++r) n[r] = nc(r, t);
	return n;
}
function tc(e) {
	let t = 0;
	for (let n = e - 1; n > 0; n >>= 1) ++t;
	return t;
}
function nc(e, t) {
	let n = 0;
	for (let r = 0; r < t; ++r) n <<= 1, n |= e & 1, e >>= 1;
	return n;
}
// node_modules/@jtarrio/signals/dist/dsp/math.js
function rc(e, t) {
	if (t == 0 && e == 0) return 0;
	let n = Math.abs(t) < Math.abs(e), r = n ? t / e : e / t, i = r * r, a = r * (.9999993329 + i * (-.3332985605 + i * (.1994653599 + i * (-.1390853351 + i * (.0964200441 + i * (-.0559098861 + i * (.0218612288 + i * -.004054058)))))));
	return n && (a = r > 0 || t == 0 && e > 0 ? Math.PI / 2 - a : -Math.PI / 2 - a), t >= 0 ? a : e > 0 || Object.is(e, 0) ? a + Math.PI : a - Math.PI;
}
// node_modules/@jtarrio/signals/dist/dsp/filters.js
var ic = class {
	offset;
	delay;
	constructor(e, t) {
		this.offset = e, this.delay = t, this.pool = new R(2, 2 * this.offset), this.curSamples = this.pool.get(this.offset), this.convolver = new rs(new WebAssembly.Instance(ns).exports);
	}
	pool;
	curSamples;
	convolver;
	getDelay() {
		return this.delay;
	}
	loadSamples(e) {
		let t = e.length + this.offset;
		if (this.curSamples.length != t) {
			let e = this.pool.get(t);
			e.set(this.curSamples.subarray(this.curSamples.length - this.offset)), this.curSamples = e;
		} else this.curSamples.copyWithin(0, e.length);
		this.curSamples.set(e, this.offset);
	}
}, ac = class e extends ic {
	coefs;
	constructor(e) {
		super(e.length - 1, Math.floor(e.length / 2)), this.coefs = e, this.convolver.setCoefs(e);
	}
	setCoefficients(e) {
		this.convolver.setCoefs(e);
		let t = this.curSamples;
		this.coefs = e, this.offset = this.coefs.length - 1, this.delay = Math.floor(this.coefs.length / 2), this.curSamples = this.pool.get(this.offset), this.loadSamples(t);
	}
	clone() {
		return new e(this.coefs);
	}
	getDelay() {
		return this.delay;
	}
	inPlace(e) {
		this.loadSamples(e), e.set(this.convolver.convolve(this.curSamples, e.length));
	}
}, oc = class e {
	constructor(e) {
		this.fft = us.ofLength(e.length * 2), this.kernel = this.computeKernel(e), this.overlap = e.length - 1, this.input = new B(this.fft.length), this.input.fill(0, this.overlap), this.work = new Float32Array(this.fft.length), this.output = new B((this.fft.length - this.overlap) * 2), this.output.fill(0, this.fft.length - this.overlap);
	}
	fft;
	kernel;
	overlap;
	input;
	work;
	output;
	computeKernel(e) {
		let t = new Float32Array(this.fft.length);
		t.set(e), t.subarray(0, e.length).reverse();
		for (let e = 0; e < t.length; ++e) t[e] *= t.length;
		let n = this.fft.transform(t);
		return [new Float32Array(n[0]), new Float32Array(n[1])];
	}
	setCoefficients(e) {
		let t = cs(e.length * 2), n = e.length - 1;
		if (t == this.fft.length && n == this.overlap) {
			this.kernel = this.computeKernel(e);
			return;
		}
		this.fft = us.ofLength(t), this.overlap = n, this.kernel = this.computeKernel(e);
		let r = new Float32Array(this.input.available);
		this.input.moveTo(r), this.input = new B(this.fft.length), n > r.length && this.input.fill(0, n - r.length), this.input.store(r), this.work = new Float32Array(this.fft.length), this.output = new B((this.fft.length - this.overlap) * 2), this.output.fill(0, this.fft.length - this.overlap);
	}
	clone() {
		let t = new e(new Float32Array(this.overlap + 1));
		return t.kernel = this.kernel, t;
	}
	getDelay() {
		return this.fft.length - this.overlap / 2;
	}
	inPlace(e) {
		let t = 0, n = 0;
		for (; e.length - t > 0;) {
			if (this.input.available < this.input.capacity) {
				let n = Math.min(e.length - t, this.input.capacity - this.input.available);
				this.input.store(e.subarray(t, t + n)), t += n;
			}
			if (this.input.available == this.input.capacity) {
				this.input.copyTo(this.work), this.input.consume(this.input.capacity - this.overlap);
				let e = this.fft.transform(this.work);
				for (let t = 0; t < e[0].length; ++t) {
					let n = e[0][t], r = e[1][t], i = this.kernel[0][t], a = this.kernel[1][t];
					e[0][t] = n * i - r * a, e[1][t] = r * i + n * a;
				}
				let t = this.fft.reverse(e[0], e[1]);
				this.output.store(t.subarray(this.overlap));
			}
			if (n < e.length) {
				let r = this.output.moveTo(e.subarray(n, t));
				n += r;
			}
		}
	}
}, sc = class e {
	constructor(e) {
		this.filterI = new ac(e), this.filterQ = this.filterI.clone();
	}
	filterI;
	filterQ;
	setCoefficients(e) {
		this.filterI.setCoefficients(e), this.filterQ.setCoefficients(e);
	}
	clone() {
		let t = new e(/* @__PURE__ */ new Float32Array(3));
		return t.filterI = this.filterI.clone(), t.filterQ = this.filterQ.clone(), t;
	}
	getDelay() {
		return this.filterI.getDelay();
	}
	inPlace(e, t) {
		this.filterI.inPlace(e), this.filterQ.inPlace(t);
	}
}, cc = class e {
	constructor(e) {
		this.fft = ls.ofLength(e.length * 2), this.kernel = this.computeKernel(e), this.overlap = e.length - 1, this.input = new lo(this.fft.length), this.input.fill(0, 0, this.overlap), this.workI = new Float32Array(this.fft.length), this.workQ = new Float32Array(this.fft.length), this.output = new lo((this.fft.length - this.overlap) * 2), this.output.fill(0, 0, this.fft.length - this.overlap);
	}
	fft;
	kernel;
	overlap;
	input;
	workI;
	workQ;
	output;
	computeKernel(e) {
		let t = new Float32Array(this.fft.length);
		t.set(e), t.subarray(0, e.length).reverse();
		for (let e = 0; e < t.length; ++e) t[e] *= t.length;
		let n = us.ofLength(this.fft.length).transform(t);
		return [new Float32Array(n[0]), new Float32Array(n[1])];
	}
	setCoefficients(e) {
		let t = cs(e.length * 2), n = e.length - 1;
		if (t == this.fft.length && n == this.overlap) {
			this.kernel = this.computeKernel(e);
			return;
		}
		this.fft = ls.ofLength(t), this.overlap = n, this.kernel = this.computeKernel(e);
		let r = new Float32Array(this.input.available), i = new Float32Array(this.input.available);
		this.input.moveTo(r, i), this.input = new lo(this.fft.length), n > r.length && this.input.fill(0, 0, n - r.length), this.input.store(r, i), this.workI = new Float32Array(this.fft.length), this.workQ = new Float32Array(this.fft.length), this.output = new lo((this.fft.length - this.overlap) * 2), this.output.fill(0, 0, this.fft.length - this.overlap);
	}
	clone() {
		let t = new e(new Float32Array(this.overlap + 1));
		return t.kernel = this.kernel, t;
	}
	getDelay() {
		return this.fft.length - this.overlap / 2;
	}
	inPlace(e, t) {
		let n = Math.min(e.length, t.length), r = 0, i = 0;
		for (; n - r > 0;) {
			if (this.input.available < this.input.capacity) {
				let i = Math.min(n - r, this.input.capacity - this.input.available);
				this.input.store(e.subarray(r, r + i), t.subarray(r, r + i)), r += i;
			}
			if (this.input.available == this.input.capacity) {
				this.input.copyTo(this.workI, this.workQ), this.input.consume(this.input.capacity - this.overlap);
				let e = this.fft.transform(this.workI, this.workQ);
				for (let t = 0; t < e[0].length; ++t) {
					let n = e[0][t], r = e[1][t], i = this.kernel[0][t], a = this.kernel[1][t];
					e[0][t] = n * i - r * a, e[1][t] = r * i + n * a;
				}
				let t = this.fft.reverse(e[0], e[1]);
				this.output.store(t[0].subarray(this.overlap), t[1].subarray(this.overlap));
			}
			if (i < n) {
				let n = this.output.moveTo(e.subarray(i, r), t.subarray(i, r));
				i += n;
			}
		}
	}
}, lc = class e {
	constructor(e) {
		this.buffer = new Float32Array(e), this.ptr = 0;
	}
	buffer;
	ptr;
	clone() {
		return new e(this.getDelay());
	}
	getDelay() {
		return this.buffer.length;
	}
	inPlace(e) {
		for (let t = 0; t < e.length; ++t) {
			let n = e[t];
			e[t] = this.buffer[this.ptr], this.buffer[this.ptr] = n, this.ptr = (this.ptr + 1) % this.buffer.length;
		}
	}
}, uc = class e {
	sampleRate;
	constructor(e, t, n) {
		this.sampleRate = e, this.dcBlocker = new dc(e), this.alpha = el(e, t), this.counter = 0, this.maxPower = 0, this.maxGain = n || 100;
	}
	dcBlocker;
	alpha;
	counter;
	maxPower;
	maxGain;
	clone() {
		let t = new e(this.sampleRate, 1, this.maxGain);
		return t.alpha = this.alpha, t;
	}
	getDelay() {
		return 0;
	}
	inPlace(e) {
		let t = this.alpha, n = this.maxPower, r = this.counter, i;
		this.dcBlocker.inPlace(e);
		for (let a = 0; a < e.length; ++a) {
			let o = e[a], s = o * o;
			s > .9 * n ? (r = this.sampleRate, s > n && (n = s)) : r > 0 ? --r : n -= t * n, i = Math.min(this.maxGain, 1 / Math.sqrt(n)), e[a] *= i;
		}
		this.maxPower = n, this.counter = r;
	}
}, dc = class e {
	constructor(e) {
		this.alpha = el(e, .5), this.dc = 0;
	}
	alpha;
	dc;
	clone() {
		let t = new e(1e3);
		return t.alpha = this.alpha, t.dc = this.dc, t;
	}
	getDelay() {
		return 0;
	}
	inPlace(e) {
		let t = this.alpha, n = this.dc;
		for (let r = 0; r < e.length; ++r) n += t * (e[r] - n), e[r] -= n;
		this.dc = n;
	}
};
function el(e, t) {
	return 1 - Math.exp(-1 / (e * t));
}
var tl = class e {
	sampleRate;
	constructor(e, t, n, r) {
		this.sampleRate = e, this.q = [
			t,
			n,
			r
		], this.v = [0, 0];
	}
	q;
	v;
	clone() {
		return new e(this.sampleRate, ...this.q);
	}
	getDelay() {
		return 0;
	}
	inPlace(e) {
		let t = this.q, n = this.v[0], r = this.v[1];
		for (let i = 0; i < e.length; ++i) {
			let a = e[i];
			e[i] = r = t[0] * a + t[1] * n + t[2] * r, n = a;
		}
		this.v[0] = n, this.v[1] = r;
	}
}, nl = class e {
	sampleRate;
	constructor(e, t, n, r, i, a) {
		this.sampleRate = e, this.q = [
			t,
			n,
			r,
			i,
			a
		], this.v = [
			0,
			0,
			0,
			0
		];
	}
	q;
	v;
	clone() {
		return new e(this.sampleRate, ...this.q);
	}
	getDelay() {
		return 0;
	}
	inPlace(e) {
		let t = this.q, n = this.v[0], r = this.v[1], i = this.v[2], a = this.v[3];
		for (let o = 0; o < e.length; ++o) {
			let s = e[o], c = e[o] = t[0] * s + t[1] * n + t[2] * r + t[3] * i + t[4] * a;
			a = i, i = c, r = n, n = s;
		}
		this.v[0] = n, this.v[1] = r, this.v[2] = i, this.v[3] = a;
	}
}, rl = class extends tl {
	constructor(e, t) {
		super(e, ...function(e, t) {
			let n = 2 * Math.PI * t / e, r = 1 / (2 * e * Math.tan(n / 2)), i = 1 + 2 * r * e, a = 1 - 2 * r * e;
			return [
				1 / i,
				1 / i,
				-a / i
			];
		}(e, 1 / (2 * Math.PI * t)));
	}
}, il = class extends nl {
	constructor(e, t, n) {
		super(e, ...function(e, t, n) {
			let r = 2 * Math.PI * t / e, i = Math.sin(r) / (2 * n), a = (1 - Math.cos(r)) / 2, o = 1 - Math.cos(r), s = (1 - Math.cos(r)) / 2, c = 1 + i, l = -2 * Math.cos(r), u = 1 - i;
			return [
				a / c,
				o / c,
				s / c,
				-l / c,
				-u / c
			];
		}(e, t, n));
	}
}, U = class {
	sampleRate;
	constructor(e) {
		this.sampleRate = e, this.cosine = 1, this.sine = 0;
	}
	cosine;
	sine;
	inPlace(e, t, n) {
		let r = this.cosine, i = this.sine, a = Math.cos(2 * Math.PI * n / this.sampleRate), o = Math.sin(2 * Math.PI * n / this.sampleRate);
		for (let n = 0; n < e.length; ++n) {
			let s = e[n] * r - t[n] * i;
			t[n] = e[n] * i + t[n] * r, e[n] = s;
			let c = r * o + i * a;
			r = r * a - i * o, i = c;
		}
		let s = Math.hypot(r, i);
		this.cosine = r / s, this.sine = i / s;
	}
}, al = class {
	sampleRate;
	targetFreq;
	constructor(e, t, n) {
		this.sampleRate = e, this.targetFreq = t, this.iqPool = new z(2), this.downShifter = new U(e), this.upShifter = new U(e), this.filterI = new il(e, n * 100, 1), this.filterQ = this.filterI.clone(), this.prev = [1, 0], this.tolerance = 2 * Math.PI * n / e, this.speedEstimate = 0, this.speedDecay = el(e, .25), this.isLocked = !1;
	}
	iqPool;
	downShifter;
	upShifter;
	filterI;
	filterQ;
	prev;
	tolerance;
	speedEstimate;
	speedDecay;
	isLocked;
	get locked() {
		return this.isLocked;
	}
	extract(e) {
		let t = this.speedDecay, n = this.prev[0], r = this.prev[1], i = this.speedEstimate, a = this.iqPool.get(e.length), o = a[0], s = a[1];
		o.set(e), s.fill(0), this.downShifter.inPlace(o, s, -this.targetFreq), this.filterI.inPlace(o), this.filterQ.inPlace(s);
		for (let e = 0; e < o.length; ++e) {
			let a = Math.hypot(o[e], s[e]);
			a > 0 ? (o[e] /= a, s[e] /= a, i += t * (rc(s[e] * n - o[e] * r, o[e] * n + s[e] * r) - i)) : i += t * (2 * this.tolerance - i), n = o[e], r = s[e];
		}
		return this.upShifter.inPlace(o, s, this.targetFreq), this.prev[0] = n, this.prev[1] = r, this.speedEstimate = i, this.isLocked = i >= -this.tolerance && i <= this.tolerance, a;
	}
}, 
// node_modules/@jtarrio/signals/dist/dsp/demodulators.js
W;
{
	let e = W ||= {};
	e[e.Upper = 0] = "Upper", e[e.Lower = 1] = "Lower";
}
var ol = class {
	constructor(e, t, n) {
		let r = function(e) {
			e += (e + 1) % 2;
			let t = Math.floor(e / 2), n = new Float32Array(e);
			for (let e = 0; e < n.length; ++e) (t - e) % 2 != 0 && (n[e] = 2 / (Math.PI * (t - e)));
			return n;
		}(t);
		this.filterHilbert = n?.useFftFilter ? new oc(r) : new ac(r), this.filterDelay = new lc(this.filterHilbert.getDelay()), this.hilbertMul = e == W.Upper ? -1 : 1;
	}
	filterHilbert;
	filterDelay;
	hilbertMul;
	setSideband(e) {
		this.hilbertMul = e == W.Upper ? -1 : 1;
	}
	demodulate(e, t, n) {
		this.filterDelay.inPlace(e), this.filterHilbert.inPlace(t);
		for (let r = 0; r < n.length; ++r) n[r] = (e[r] + t[r] * this.hilbertMul) / 2;
	}
}, sl = class {
	constructor(e) {
		this.alpha = el(e, .5), this.carrierAmplitude = 0;
	}
	alpha;
	carrierAmplitude;
	demodulate(e, t, n) {
		let r = this.alpha, i = this.carrierAmplitude;
		for (let a = 0; a < n.length; ++a) {
			let o = e[a], s = t[a], c = o * o + s * s, l = Math.sqrt(c);
			i += r * (l - i), n[a] = i == 0 ? 0 : l / i - 1;
		}
		this.carrierAmplitude = i;
	}
}, cl = class {
	constructor(e) {
		this.mul = 1 / (2 * Math.PI * e), this.lI = 0, this.lQ = 0;
	}
	mul;
	lI;
	lQ;
	setMaxDeviation(e) {
		this.mul = 1 / (2 * Math.PI * e);
	}
	demodulate(e, t, n) {
		let r = this.mul, i = this.lI, a = this.lQ;
		for (let o = 0; o < e.length; ++o) {
			let s = i * e[o] + a * t[o], c = i * t[o] - e[o] * a;
			i = e[o], a = t[o], n[o] = rc(c, s) * r;
		}
		this.lI = i, this.lQ = a;
	}
}, ll = class {
	constructor(e, t) {
		this.pool = new R(4), this.detector = new al(e, t, 2);
	}
	pool;
	detector;
	separate(e) {
		let t = this.pool.get(e.length), n = this.detector.extract(e), r = n[0], i = n[1];
		for (let n = 0; n < e.length; ++n) t[n] = e[n] * r[n] * i[n] * 4;
		return {
			found: this.detector.locked,
			diff: t
		};
	}
};
// node_modules/@jtarrio/signals/dist/dsp/power.js
function G(e, t) {
	let n = 0;
	for (let r = 0; r < e.length; ++r) {
		let i = e[r], a = t[r];
		n += i * i + a * a;
	}
	return n / e.length;
}
// node_modules/@jtarrio/signals/dist/errors.js
var K = class extends Error {
	constructor(e, t, n) {
		super(e, n === void 0 ? typeof t == "object" ? t : void 0 : n), typeof t == "number" && (this.type = t, this.name = `RadioError.${q[t]}`);
	}
	type;
}, q;
{
	let e = q ||= {};
	e[e.TransferError = 0] = "TransferError", e[e.DemodulationError = 1] = "DemodulationError";
}
// node_modules/@jtarrio/signals/dist/dsp/resamplers.js
var ul = class e {
	ratio;
	constructor(e, t) {
		if (this.ratio = e, e != Math.floor(e)) throw new K(`Non-integer downsample ratio: ${e}`, q.DemodulationError);
		this.filter = new iu(t), this.pool = new R(2), this.residual = 0;
	}
	filter;
	pool;
	residual;
	resample(e) {
		let t = this.ratio, n = (t - this.residual) % t, r = Math.floor((this.residual + e.length - 1) / t) - Math.floor((this.residual - 1) / t), i = this.pool.get(r);
		return i.set(this.filter.filter(e, r, t, n)), this.residual = (this.residual + e.length) % t, i;
	}
	getDelay() {
		return this.filter.getDelay() / this.ratio;
	}
	clone() {
		let t = new e(this.ratio, /* @__PURE__ */ new Float32Array(1));
		return t.filter = this.filter.clone(), t;
	}
}, dl = class e {
	ratio;
	constructor(e, t) {
		if (this.ratio = e, e != Math.floor(e)) throw new K(`Non-integer upsample ratio: ${e}`, q.DemodulationError);
		this.filter = new au(t, e), this.pool = new R(2);
	}
	filter;
	pool;
	resample(e) {
		let t = this.ratio, n = e.length * t, r = this.pool.get(n);
		return r.set(this.filter.filter(e)), r;
	}
	getDelay() {
		return this.filter.getDelay();
	}
	clone() {
		let t = new e(this.ratio, new Float32Array(this.ratio));
		return t.filter = this.filter.clone(), t;
	}
}, eu = class e {
	upRatio;
	downRatio;
	constructor(e, t, n) {
		if (this.upRatio = e, this.downRatio = t, e != Math.floor(e)) throw new K(`Non-integer upsample ratio: ${e}`, q.DemodulationError);
		if (t != Math.floor(t)) throw new K(`Non-integer downsample ratio: ${t}`, q.DemodulationError);
		this.filter = new au(n, e), this.pool = new R(2), this.residual = 0;
	}
	filter;
	pool;
	residual;
	resample(e) {
		let t = this.upRatio, n = this.downRatio, r = (n - this.residual) % n, i = e.length * t, a = Math.floor((this.residual + i - 1) / n) - Math.floor((this.residual - 1) / n), o = this.pool.get(a);
		return o.set(this.filter.filterWithStride(e, a, n, r)), this.residual = (this.residual + i) % n, o;
	}
	getDelay() {
		return this.filter.getDelay() / this.downRatio;
	}
	clone() {
		let t = new e(this.upRatio, this.downRatio, new Float32Array(this.upRatio));
		return t.filter = this.filter.clone(), t;
	}
}, tu = class e {
	constructor(e) {
		this.resampleI = e.clone(), this.resampleQ = e.clone();
	}
	resampleI;
	resampleQ;
	resample(e, t) {
		return [this.resampleI.resample(e), this.resampleQ.resample(t)];
	}
	getDelay() {
		return this.resampleI.getDelay();
	}
	clone() {
		return new e(this.resampleI);
	}
};
function nu(e, t, n) {
	if (e > t && e % t == 0) {
		let r = e / t, i = n?.lowPassFrequency || t / 2, a = n?.legacyTaps ? n?.legacyTaps : (n?.taps || 41) * r, o = n?.gain, s = n?.kernel || V(e, i, a, o);
		return new ul(e / t, s);
	}
	if (e < t && t % e == 0) {
		let r = t / e, i = n?.lowPassFrequency || e / 2, a = n?.legacyTaps ? Math.round(n?.legacyTaps * t / e) : n?.taps || 41, o = n?.gain;
		return new dl(r, n?.kernel || V(t, i, a, o));
	}
	let r = function(e, t) {
		for (e < t && ([e, t] = [t, e]); t != 0;) [e, t] = [t, e % t];
		return e;
	}(e, t), i = t / r, a = e / r, o = e * t / r, s = n?.lowPassFrequency || Math.min(e, t) / 2, c = n?.legacyTaps ? Math.round(n?.legacyTaps * t / r) : (n?.taps || 41) * a, l = n?.gain;
	return new eu(i, a, n?.kernel || V(o, s, c, l));
}
function ru(e, t, n) {
	return new tu(nu(e, t, n));
}
var iu = class e extends ic {
	coefs;
	constructor(e) {
		super(e.length - 1, Math.floor(e.length / 2)), this.coefs = e, this.convolver.setCoefs(e);
	}
	setCoefficients(e) {
		this.convolver.setCoefs(e);
		let t = this.curSamples;
		this.coefs = e, this.offset = this.coefs.length - 1, this.delay = Math.floor(this.coefs.length / 2), this.curSamples = this.pool.get(this.offset), this.loadSamples(t);
	}
	clone() {
		return new e(this.coefs);
	}
	getDelay() {
		return this.delay;
	}
	filter(e, t, n, r) {
		return this.loadSamples(e), this.convolver.convolveWithStride(this.curSamples, t, n, r);
	}
}, au = class e extends ic {
	kernel;
	ratio;
	constructor(e, t) {
		let { delay: n, coefs: r } = function(e, t) {
			let n = Math.floor(e.length / 2);
			if (e.length % t != 0) {
				let n = t * Math.ceil(e.length / t), r = new Float32Array(n);
				r.subarray(n - e.length, n).set(e), e = r;
			}
			let r = e.length / t, i = [];
			for (let n = 0; n < t; ++n) {
				let a = new Float32Array(r);
				for (let i = 0; i < r; ++i) a[i] = e[(i + 1) * t - n - 1] * t;
				i[n] = a;
			}
			return {
				delay: n,
				coefs: i
			};
		}(e, t);
		super(r[0].length - 1, n), this.kernel = e, this.ratio = t, this.convolver.setCoefArray(r);
	}
	clone() {
		return new e(this.kernel, this.ratio);
	}
	filter(e) {
		return this.loadSamples(e), this.convolver.convolveExpanding(this.curSamples, e.length, this.ratio);
	}
	filterWithStride(e, t, n, r) {
		return this.loadSamples(e), this.convolver.convolveExpandingWithStride(this.curSamples, t, n, r);
	}
}, 
// node_modules/@jtarrio/signals/dist/demod/demod-am.js
r = class {
	outRate;
	mode;
	constructor(e, t, n, r) {
		this.outRate = t, this.mode = n;
		let i = r?.downsamplerTaps || 151;
		this.rfTaps = r?.rfTaps || 151, this.shifter = new U(e), this.downsampler = ru(e, t, { legacyTaps: i });
		let a = V(t, this.mode.bandwidth / 2, this.rfTaps);
		this.filter = r?.useFftFilter ? new cc(a) : new sc(a), this.demodulator = new sl(t), this.outPool = new R(1);
	}
	rfTaps;
	shifter;
	downsampler;
	filter;
	demodulator;
	outPool;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e;
		let t = V(this.outRate, e.bandwidth / 2, this.rfTaps);
		this.filter.setCoefficients(t);
	}
	demodulate(e, t, n) {
		this.shifter.inPlace(e, t, -n);
		let [r, i] = this.downsampler.resample(e, t), a = G(r, i);
		this.filter.inPlace(r, i);
		let o = G(r, i) * this.outRate / this.mode.bandwidth;
		this.demodulator.demodulate(r, i, r);
		let s = this.outPool.get(r.length);
		return s.set(r), {
			left: r,
			right: s,
			stereo: !1,
			snr: o / a
		};
	}
}, su = class extends eo {
	constructor(e) {
		super(e);
	}
	create() {
		return {
			scheme: "AM",
			bandwidth: 15e3,
			squelch: 0
		};
	}
	hasBandwidth() {
		return !0;
	}
	getBandwidth() {
		return this.mode.bandwidth;
	}
	setBandwidth(e) {
		return this.mode = {
			...this.mode,
			bandwidth: Math.max(250, Math.min(e, 3e4))
		}, this;
	}
	hasSquelch() {
		return !0;
	}
	getSquelch() {
		return this.mode.squelch;
	}
	setSquelch(e) {
		return this.mode = {
			...this.mode,
			squelch: Math.max(0, Math.min(e, 6))
		}, this;
	}
}, 
// node_modules/@jtarrio/signals/dist/demod/demod-cw.js
cu = class {
	outRate;
	mode;
	constructor(e, t, n, r) {
		this.outRate = t, this.mode = n;
		let i = r?.downsamplerTaps || 151;
		this.audioTaps = r?.audioTaps || 351;
		let a = r?.toneFrequency || 600;
		this.shifter = new U(e), this.downsampler = ru(e, t, { legacyTaps: i });
		let o = V(t, n.bandwidth / 2, this.audioTaps);
		this.filter = r?.useFftFilter ? new cc(o) : new sc(o), this.toneShifter = new U(t), this.toneFrequency = a, this.agc = new uc(t, 10), this.outPool = new R(1);
	}
	audioTaps;
	shifter;
	downsampler;
	filter;
	toneShifter;
	toneFrequency;
	agc;
	outPool;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e;
		let t = V(this.outRate, e.bandwidth / 2, this.audioTaps);
		this.filter.setCoefficients(t);
	}
	demodulate(e, t, n) {
		this.shifter.inPlace(e, t, -n);
		let [r, i] = this.downsampler.resample(e, t), a = G(r, i);
		this.filter.inPlace(r, i);
		let o = G(r, i) * this.outRate / this.mode.bandwidth;
		this.toneShifter.inPlace(r, i, this.toneFrequency), this.agc.inPlace(r);
		let s = this.outPool.get(r.length);
		return s.set(r), {
			left: r,
			right: s,
			stereo: !1,
			snr: o / a
		};
	}
}, lu = class extends eo {
	constructor(e) {
		super(e);
	}
	create() {
		return {
			scheme: "CW",
			bandwidth: 50
		};
	}
	hasBandwidth() {
		return !0;
	}
	getBandwidth() {
		return this.mode.bandwidth;
	}
	setBandwidth(e) {
		return this.mode = {
			...this.mode,
			bandwidth: Math.max(5, Math.min(e, 1e3))
		}, this;
	}
}, 
// node_modules/@jtarrio/signals/dist/demod/demod-nbfm.js
uu = class {
	outRate;
	mode;
	constructor(e, t, n, r) {
		this.outRate = t, this.mode = n;
		let i = r?.downsamplerTaps || 151;
		this.rfTaps = r?.rfTaps || 151, this.shifter = new U(e), this.downsampler = ru(e, t, { legacyTaps: i });
		let a = V(t, n.maxF, this.rfTaps);
		this.filter = r?.useFftFilter ? new cc(a) : new sc(a), this.demodulator = new cl(n.maxF / t), this.outPool = new R(1);
	}
	rfTaps;
	shifter;
	downsampler;
	filter;
	demodulator;
	outPool;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e;
		let t = V(this.outRate, e.maxF, this.rfTaps);
		this.filter.setCoefficients(t), this.demodulator.setMaxDeviation(e.maxF / this.outRate);
	}
	demodulate(e, t, n) {
		this.shifter.inPlace(e, t, -n);
		let [r, i] = this.downsampler.resample(e, t), a = G(r, i);
		this.filter.inPlace(r, i);
		let o = G(r, i) * this.outRate / (this.mode.maxF * 2);
		this.demodulator.demodulate(r, i, r);
		let s = this.outPool.get(r.length);
		return s.set(r), {
			left: r,
			right: s,
			stereo: !1,
			snr: o / a
		};
	}
}, du = class extends eo {
	constructor(e) {
		super(e);
	}
	create() {
		return {
			scheme: "NBFM",
			maxF: 5e3,
			squelch: 0
		};
	}
	hasBandwidth() {
		return !0;
	}
	getBandwidth() {
		return 2 * this.mode.maxF;
	}
	setBandwidth(e) {
		return this.mode = {
			...this.mode,
			maxF: Math.max(125, Math.min(e / 2, 15e3))
		}, this;
	}
	hasSquelch() {
		return !0;
	}
	getSquelch() {
		return this.mode.squelch;
	}
	setSquelch(e) {
		return this.mode = {
			...this.mode,
			squelch: Math.max(0, Math.min(e, 6))
		}, this;
	}
}, 
// node_modules/@jtarrio/signals/dist/demod/demod-ssb.js
ed = class {
	outRate;
	mode;
	constructor(e, t, n, r) {
		this.outRate = t, this.mode = n;
		let i = r?.downsamplerTaps || 151;
		this.rfTaps = r?.rfTaps || 151;
		let a = r?.hilbertTaps || 351;
		this.shifter = new U(e), this.downsampler = ru(e, t, { legacyTaps: i });
		let o = V(this.outRate, n.bandwidth, this.rfTaps);
		this.filter = r?.useFftFilter ? new oc(o) : new ac(o), this.demodulator = new ol(n.scheme == "USB" ? W.Upper : W.Lower, a, { useFftFilter: r?.useFftFilter }), this.agc = new uc(t, 3), this.outPool = new R(1);
	}
	rfTaps;
	shifter;
	downsampler;
	filter;
	demodulator;
	agc;
	outPool;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e;
		let t = V(this.outRate, e.bandwidth, this.rfTaps);
		this.filter.setCoefficients(t), this.demodulator.setSideband(e.scheme == "USB" ? W.Upper : W.Lower);
	}
	demodulate(e, t, n) {
		this.shifter.inPlace(e, t, -n);
		let [r, i] = this.downsampler.resample(e, t), a = G(r, i);
		this.demodulator.demodulate(r, i, r), this.filter.inPlace(r);
		let o = G(r, r) * this.outRate / this.mode.bandwidth;
		this.agc.inPlace(r);
		let s = this.outPool.get(r.length);
		return s.set(r), {
			left: r,
			right: s,
			stereo: !1,
			snr: o / a
		};
	}
}, td = class extends eo {
	constructor(e) {
		super(e);
	}
	create(e) {
		return {
			scheme: e,
			bandwidth: 2800,
			squelch: 0
		};
	}
	hasBandwidth() {
		return !0;
	}
	getBandwidth() {
		return this.mode.bandwidth;
	}
	setBandwidth(e) {
		return this.mode = {
			...this.mode,
			bandwidth: Math.max(10, Math.min(e, 15e3))
		}, this;
	}
	hasSquelch() {
		return !0;
	}
	getSquelch() {
		return this.mode.squelch;
	}
	setSquelch(e) {
		return this.mode = {
			...this.mode,
			squelch: Math.max(0, Math.min(e, 6))
		}, this;
	}
}, 
// node_modules/@jtarrio/signals/dist/demod/demod-wbfm.js
nd = class {
	mode;
	constructor(e, t, n, r) {
		this.mode = n;
		let i = Math.min(e, 336e3);
		this.stage1 = new rd(e, i, n, r), this.stage2 = new id(i, t, n, r);
	}
	stage1;
	stage2;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e, this.stage1.setMode(e), this.stage2.setMode(e);
	}
	demodulate(e, t, n) {
		let r = this.stage1.demodulate(e, t, n), i = this.stage2.demodulate(r.left);
		return i.snr = r.snr, i;
	}
}, rd = class {
	outRate;
	mode;
	constructor(e, t, n, r) {
		this.outRate = t, this.mode = n;
		let i = r?.downsamplerTaps || 151, a = r?.rfTaps || 151;
		this.shifter = new U(e), e != t && (this.downsampler = ru(e, t, { legacyTaps: i }));
		let o = V(t, 75e3, a);
		this.filter = r?.useFftFilter ? new cc(o) : new sc(o), this.demodulator = new cl(75e3 / t);
	}
	shifter;
	downsampler;
	filter;
	demodulator;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e;
	}
	demodulate(e, t, n) {
		this.shifter.inPlace(e, t, -n);
		let [r, i] = this.downsampler ? this.downsampler.resample(e, t) : [e, t], a = G(r, i);
		this.filter.inPlace(r, i);
		let o = G(r, i) * this.outRate / 15e4;
		return this.demodulator.demodulate(r, i, r), {
			left: r,
			right: new Float32Array(r),
			stereo: !1,
			snr: o / a
		};
	}
}, id = class {
	mode;
	constructor(e, t, n, r) {
		this.mode = n;
		let i = (r?.deemphasizerTc === void 0 ? 50 : r.deemphasizerTc) / 1e6, a = r?.audioTaps || 41, o = Math.min(15e3, t / 2);
		this.monoSampler = nu(e, t, {
			lowPassFrequency: o,
			legacyTaps: a,
			gain: 1 / .9
		}), this.stereoSampler = this.monoSampler.clone(), this.stereoSeparator = new ll(e, 19e3), this.leftDeemph = new rl(t, i), this.rightDeemph = new rl(t, i), this.outPool = new R(2, 1024);
	}
	monoSampler;
	stereoSampler;
	stereoSeparator;
	leftDeemph;
	rightDeemph;
	outPool;
	getMode() {
		return this.mode;
	}
	setMode(e) {
		this.mode = e;
	}
	demodulate(e) {
		let t = this.monoSampler.resample(e);
		if (this.mode.stereo) {
			let n = this.stereoSeparator.separate(e);
			if (n.found) {
				let e = this.stereoSampler.resample(n.diff), r = this.outPool.get(t.length);
				for (let n = 0; n < e.length; ++n) r[n] = t[n] - e[n], t[n] = t[n] + e[n];
				return this.leftDeemph.inPlace(r), this.rightDeemph.inPlace(t), {
					left: r,
					right: t,
					stereo: !0,
					snr: 1
				};
			}
		}
		this.leftDeemph.inPlace(t);
		let n = this.outPool.get(t.length);
		return n.set(t), {
			left: t,
			right: n,
			stereo: !1,
			snr: 1
		};
	}
};
e("WBFM", nd, class extends eo {
	constructor(e) {
		super(e);
	}
	create() {
		return {
			scheme: "WBFM",
			stereo: !0
		};
	}
	hasStereo() {
		return !0;
	}
	getStereo() {
		return this.mode.stereo;
	}
	setStereo(e) {
		return this.mode = {
			...this.mode,
			stereo: e
		}, this;
	}
	getBandwidth() {
		return 15e4;
	}
}), e("NBFM", uu, du), e("AM", r, su), e("USB", ed, td), e("LSB", ed, td), e("CW", cu, lu);
// node_modules/@jtarrio/signals/dist/demod/spectrum.js
var ad = class {
	constructor(e) {
		e = e === void 0 ? 2048 : Math.max(32, Math.min(131072, e)), this.I = new B(131072), this.Q = new B(131072), this.fft = ls.ofLength(e), this.window = uo(this.fft.length), this.copy = new z(4, this.fft.length), this.lastOutput = new Float32Array(this.fft.length), this.dirty = !0;
	}
	I;
	Q;
	lastFrequency;
	fft;
	window;
	copy;
	lastOutput;
	dirty;
	set size(e) {
		this.fft = ls.ofLength(Math.max(32, Math.min(131072, e))), this.window = uo(this.fft.length), this.lastOutput = new Float32Array(this.fft.length), this.dirty = !0;
	}
	get size() {
		return this.fft.length;
	}
	setSampleRate(e) {}
	receiveSamples(e) {
		this.I.store(e.I), this.Q.store(e.Q), this.lastFrequency = e.frequency, this.dirty = !0;
	}
	frequency() {
		return this.lastFrequency;
	}
	getSpectrum(e) {
		if (this.dirty) {
			let [e, t] = this.copy.get(this.fft.length);
			this.I.copyTo(e), this.Q.copyTo(t);
			for (let n = 0; n < this.fft.length; ++n) e[n] *= this.window[n], t[n] *= this.window[n];
			let n = this.fft.transform(e, t);
			this.lastOutput.fill(-1e400);
			for (let e = 0; e < this.lastOutput.length; ++e) this.lastOutput[e] = 20 * Math.log10(Math.hypot(n[0][e], n[1][e]));
			this.dirty = !1;
		}
		e.set(this.lastOutput.subarray(0, e.length));
	}
}, 
// node_modules/@jtarrio/signals/dist/radio/single_thread.js
od = class {
	constructor() {
		this.promise = Promise.resolve();
	}
	promise;
	run(e) {
		let t = this.promise.then(() => e());
		return this.promise = t.then(() => {}, () => {}), t;
	}
}, 
// node_modules/@jtarrio/signals/dist/radio/radio.js
J = class extends CustomEvent {
	constructor(e) {
		super("radio", { detail: e });
	}
}, Y;
{
	let e = Y ||= {};
	e[e.OFF = 0] = "OFF", e[e.PLAYING = 1] = "PLAYING";
}
var sd = class extends EventTarget {
	sourceProvider;
	sampleReceiver;
	options;
	constructor(e, t, n) {
		super(), this.sourceProvider = e, this.sampleReceiver = t, this.options = n, this.sampleRate = 1024e3, this.state = Y.OFF, this.frequency = 885e5, this.parameterValues = /* @__PURE__ */ new Map(), this.singleThread = new od();
	}
	sampleRate;
	state;
	frequency;
	parameterValues;
	singleThread;
	transfers;
	source;
	async start() {
		return this.singleThread.run(async () => {
			if (this.state == Y.OFF) try {
				this.source = await this.sourceProvider.get();
				for (let [e, t] of this.parameterValues.entries()) await this.source.setParameter(e, t);
				this.sampleRate = await this.source.setSampleRate(this.sampleRate), this.frequency = await this.source.setCenterFrequency(this.frequency), await this.source.startReceiving(), this.transfers = new cd(this.source, this.sampleReceiver, this, this.sampleRate, this.options), await this.transfers.startStream(), this.state = Y.PLAYING, this.dispatchEvent(new J({ type: "started" }));
			} catch (e) {
				this.dispatchEvent(new J({
					type: "error",
					exception: e
				}));
				try {
					await this.transfers?.stopStream();
				} catch {}
				try {
					await this.source?.close();
				} catch {}
				this.transfers = void 0, this.source = void 0, this.state = Y.OFF;
			}
		});
	}
	async stop() {
		return this.singleThread.run(async () => {
			if (this.state == Y.PLAYING) {
				try {
					await this.transfers.stopStream();
				} catch (e) {
					this.dispatchEvent(new J({
						type: "error",
						exception: e
					}));
				}
				try {
					await this.source.close();
				} catch (e) {
					this.dispatchEvent(new J({
						type: "error",
						exception: e
					}));
				}
				this.state = Y.OFF, this.dispatchEvent(new J({ type: "stopped" }));
			}
		});
	}
	ready() {
		return this.singleThread.run(() => {});
	}
	isPlaying() {
		return this.state != Y.OFF;
	}
	async setFrequency(e) {
		return this.singleThread.run(async () => {
			if (this.state == Y.OFF) this.frequency = e;
			else if (this.frequency != e) try {
				this.frequency = await this.source.setCenterFrequency(e);
			} catch (e) {
				this.dispatchEvent(new J({
					type: "error",
					exception: e
				}));
			}
		});
	}
	getFrequency() {
		return this.frequency;
	}
	async setSampleRate(e) {
		return this.singleThread.run(async () => {
			if (this.sampleRate !== e) {
				if (this.state == Y.OFF) this.sampleRate = e;
				else try {
					await this.transfers.stopStream(), this.sampleRate = await this.source.setSampleRate(e), this.transfers = new cd(this.source, this.sampleReceiver, this, this.sampleRate, this.options), await this.transfers.startStream();
				} catch (e) {
					this.dispatchEvent(new J({
						type: "error",
						exception: e
					}));
				}
			}
		});
	}
	getSampleRate() {
		return this.sampleRate;
	}
	async setParameter(e, t) {
		return this.singleThread.run(async () => {
			if (this.state == Y.OFF) this.parameterValues.set(e, t);
			else try {
				this.parameterValues.set(e, await this.source.setParameter(e, t));
			} catch (e) {
				this.dispatchEvent(new J({
					type: "error",
					exception: e
				}));
			}
		});
	}
	getParameter(e) {
		return this.parameterValues.get(e);
	}
	async setOptions(e) {
		return this.singleThread.run(async () => {
			if (this.options = e, this.state != Y.OFF) try {
				await this.transfers.stopStream(), this.transfers = new cd(this.source, this.sampleReceiver, this, this.sampleRate, this.options), await this.transfers.startStream();
			} catch (e) {
				this.dispatchEvent(new J({
					type: "error",
					exception: e
				}));
			}
		});
	}
	getOptions() {
		return this.options || {};
	}
	onReceiveSamples(e) {}
	addEventListener(e, t, n) {
		super.addEventListener(e, t, n);
	}
}, cd = class e {
	source;
	sampleReceiver;
	radio;
	sampleRate;
	static DEFAULT_BUFS_PER_SEC = 20;
	constructor(t, n, r, i, a) {
		this.source = t, this.sampleReceiver = n, this.radio = r, this.sampleRate = i;
		let o = a?.buffersPerSecond;
		(o === void 0 || o <= 0) && (o = e.DEFAULT_BUFS_PER_SEC), this.samplesPerBuf = 512 * Math.ceil(i / o / 512), this.buffersWanted = 0, this.buffersRunning = 0, this.stopCallback = e.nilCallback;
	}
	samplesPerBuf;
	buffersWanted;
	buffersRunning;
	stopCallback;
	static PARALLEL_BUFFERS = 2;
	async startStream() {
		for (this.sampleReceiver.setSampleRate(this.sampleRate), this.buffersWanted = e.PARALLEL_BUFFERS; this.buffersRunning < this.buffersWanted;) ++this.buffersRunning, this.readStream();
	}
	async stopStream() {
		if (this.buffersRunning == 0 && this.buffersWanted == 0) return;
		let e = new Promise((e) => {
			this.stopCallback = e;
		});
		return this.buffersWanted = 0, e;
	}
	async readStream() {
		try {
			for (; this.buffersRunning <= this.buffersWanted;) {
				let e = await this.source.readSamples(this.samplesPerBuf);
				this.radio.onReceiveSamples(e), this.sampleReceiver.receiveSamples(e);
			}
		} catch (e) {
			if (this.buffersWanted > 0) {
				let t = new J({
					type: "error",
					exception: new K("Sample transfer was interrupted. Did you unplug your device?", q.TransferError, { cause: e })
				});
				this.radio.dispatchEvent(t);
				let n = this.stopCallback;
				this.stopCallback = () => {
					this.radio.stop(), n();
				}, this.buffersWanted = 0;
			}
		}
		--this.buffersRunning, this.buffersRunning == 0 && (this.stopCallback(), this.stopCallback = e.nilCallback);
	}
	static nilCallback() {}
}, 
// node_modules/@jtarrio/signals/dist/sources/read_ring.js
ld = class {
	constructor(e) {
		this.pending = Array(e), this.writePtr = 0, this.readPtr = 0, this.size = 0;
	}
	pending;
	writePtr;
	readPtr;
	size;
	add(e) {
		if (this.size == this.pending.length) throw new K("Too many simultaneous reads", q.TransferError);
		let { promise: t, resolve: n, reject: r } = Promise.withResolvers();
		return this.pending[this.writePtr] = {
			length: e,
			resolve: n,
			reject: r
		}, this.writePtr = (this.writePtr + 1) % this.pending.length, this.size++, t;
	}
	resolve(e) {
		this.size != 0 && (this.pending[this.readPtr].resolve(e), this.readPtr = (this.readPtr + 1) % this.pending.length, this.size--);
	}
	cancel() {
		for (; this.size > 0;) this.pending[this.readPtr].reject(new K("Transfer has been canceled", q.TransferError)), this.readPtr = (this.readPtr + 1) % this.pending.length, this.size--;
	}
	hasPendingRead() {
		return this.size > 0;
	}
	nextReadSize() {
		return this.size == 0 ? 0 : this.pending[this.readPtr].length;
	}
}, 
// node_modules/@jtarrio/signals/dist/sources/realtime.js
ud = class {
	constructor() {
		this.sampleRate = 1024e3, this.centerFrequency = 0, this.I = new B(Math.max(65536, this.sampleRate / 10)), this.Q = new B(this.I.capacity), this.lastSampleInBuffer = 0, this.inPool = new z(1, 65536), this.outPool = new z(16, 65536), this.pendingReads = new ld(8), this.running = !1, this.firstTs = null;
	}
	sampleRate;
	centerFrequency;
	I;
	Q;
	lastSampleInBuffer;
	inPool;
	outPool;
	pendingReads;
	running;
	firstTs;
	getSamples(e, t, n) {
		t.fill(0), n.fill(0);
	}
	async setParameter(e, t) {}
	async setSampleRate(e) {
		let t = this.sampleRate;
		return this.sampleRate = e, this.I = new B(Math.max(65536, this.sampleRate / 10)), this.Q = new B(this.I.capacity), this.lastSampleInBuffer = Math.floor(e * this.lastSampleInBuffer / t), this.sampleRate;
	}
	async setCenterFrequency(e) {
		return this.centerFrequency = e, this.centerFrequency;
	}
	async startReceiving() {
		this.firstTs = null, this.lastSampleInBuffer = 0, this.running = !0, this.schedule();
	}
	readSamples(e) {
		return this.pendingReads.add(e);
	}
	async close() {
		this.running = !1, this.pendingReads.cancel();
	}
	schedule() {
		setTimeout(() => this.frame(performance.now()), 16);
	}
	frame(e) {
		if (!this.running) return;
		this.firstTs === null && (this.firstTs = e);
		let t = Math.floor((e - this.firstTs) * this.sampleRate / 1e3);
		for (this.I.capacity > this.I.available && !this.pendingReads.hasPendingRead() && this.fillBuffer(t); this.pendingReads.hasPendingRead();) {
			let e = t - (this.lastSampleInBuffer - this.I.available), n = this.pendingReads.nextReadSize();
			if (n > e) break;
			if (e > this.I.available) {
				this.fillBuffer(t);
				continue;
			}
			let [r, i] = this.outPool.get(n);
			this.I.moveTo(r), this.Q.moveTo(i), this.pendingReads.resolve({
				I: r,
				Q: i,
				frequency: this.centerFrequency
			});
		}
		this.schedule();
	}
	fillBuffer(e) {
		let t = e - this.pendingReads.nextReadSize(), n = this.lastSampleInBuffer - this.I.available + this.I.capacity, r, i;
		if (t >= n ? (r = t, i = this.I.capacity) : e >= n ? (r = this.lastSampleInBuffer, i = e - this.lastSampleInBuffer) : (r = this.lastSampleInBuffer, i = this.I.capacity - this.I.available), i == 0) return;
		let [a, o] = this.inPool.get(i);
		this.getSamples(r, a, o), this.I.store(a), this.Q.store(o), this.lastSampleInBuffer = r + i;
	}
}, 
// node_modules/@jtarrio/signals/dist/sources/generated.js
dd = class extends ud {
	generator;
	constructor(e) {
		super(), this.generator = e;
	}
	getSamples(e, t, n) {
		this.generator(e, this.sampleRate, this.centerFrequency, t, n);
	}
}, 
// node_modules/@jtarrio/webrtlsdr/dist/rtlsdr/rtldevice.js
X;
{
	let e = X ||= {};
	e[e.Off = 0] = "Off", e[e.I = 1] = "I", e[e.Q = 2] = "Q";
}
// node_modules/@jtarrio/webrtlsdr/dist/errors.js
var Z = class extends Error {
	constructor(e, t, n) {
		super(e, n === void 0 ? typeof t == "object" ? t : void 0 : n), typeof t == "number" && (this.type = t, this.name = `RadioError.${Q[t]}`);
	}
	type;
}, Q;
{
	let e = Q ||= {};
	e[e.NoUsbSupport = 0] = "NoUsbSupport", e[e.NoDeviceSelected = 1] = "NoDeviceSelected", e[e.UnsupportedDevice = 2] = "UnsupportedDevice", e[e.UsbTransferError = 3] = "UsbTransferError", e[e.TunerError = 4] = "TunerError";
}
// node_modules/@jtarrio/webrtlsdr/dist/rtlsdr/r8xx.js
var ef = [
	[
		0,
		8,
		2,
		223
	],
	[
		50,
		8,
		2,
		190
	],
	[
		55,
		8,
		2,
		139
	],
	[
		60,
		8,
		2,
		123
	],
	[
		65,
		8,
		2,
		105
	],
	[
		70,
		8,
		2,
		88
	],
	[
		75,
		0,
		2,
		68
	],
	[
		90,
		0,
		2,
		52
	],
	[
		110,
		0,
		2,
		36
	],
	[
		140,
		0,
		2,
		20
	],
	[
		180,
		0,
		2,
		19
	],
	[
		250,
		0,
		2,
		17
	],
	[
		280,
		0,
		2,
		0
	],
	[
		310,
		0,
		65,
		0
	],
	[
		588,
		0,
		64,
		0
	]
], tf = class e {
	com;
	i2c;
	muxCfgs;
	vcoPowerRef;
	static XTAL_FREQ = 288e5;
	static REGISTERS = [
		131,
		50,
		117,
		192,
		64,
		214,
		108,
		245,
		99,
		117,
		104,
		100,
		131,
		128,
		0,
		15,
		0,
		192,
		48,
		72,
		204,
		96,
		0,
		84,
		174,
		74,
		192
	];
	static BIT_REVS = [
		0,
		8,
		4,
		12,
		2,
		10,
		6,
		14,
		1,
		9,
		5,
		13,
		3,
		11,
		7,
		15
	];
	static IF_FREQ = 357e4;
	xtalFreq;
	hasPllLock;
	shadowRegs;
	static async check(e, t) {
		await e.openI2C();
		let n = !1;
		try {
			n = await e.getI2CReg(t, 0) == 105;
		} catch {}
		return await e.closeI2C(), n;
	}
	constructor(t, n, r, i) {
		this.com = t, this.i2c = n, this.muxCfgs = r, this.vcoPowerRef = i, this.xtalFreq = e.XTAL_FREQ, this.hasPllLock = !1, this.shadowRegs = new Uint8Array(e.REGISTERS);
	}
	async setFrequency(t) {
		return await this._setMux(t + e.IF_FREQ), await this._setPll(t + e.IF_FREQ) - e.IF_FREQ;
	}
	async open() {
		await this.com.setDemodReg(1, 177, 26, 1), await this.com.setDemodReg(0, 8, 77, 1), await this.com.setDemodReg(1, 21, 1, 1), await this.com.openI2C(), this.shadowRegs = new Uint8Array(e.REGISTERS), await this.com.setI2CRegBuffer(this.i2c, 5, this.shadowRegs), await new Promise((e) => setTimeout(e, 5)), await this._initElectronics(), await this.com.closeI2C();
	}
	async close() {
		await this.com.openI2C(), await this._writeRegMask(6, 177, 255), await this._writeRegMask(5, 179, 255), await this._writeRegMask(7, 58, 255), await this._writeRegMask(8, 64, 255), await this._writeRegMask(9, 192, 255), await this._writeRegMask(10, 58, 255), await this._writeRegMask(12, 53, 255), await this._writeRegMask(15, 104, 255), await this._writeRegMask(17, 3, 255), await this._writeRegMask(23, 244, 255), await this._writeRegMask(25, 12, 255), await this.com.closeI2C();
	}
	async setAutoGain() {
		await this._writeRegMask(5, 0, 16), await this._writeRegMask(7, 16, 16), await this._writeRegMask(12, 11, 159);
	}
	async setManualGain(e) {
		let t = Math.floor(e / 3.5), n = +(e - 3.5 * t >= 2.3);
		t < 0 && (t = 0), t > 15 && (t = 15), t == 15 && (n = 0);
		let r = t + n, i = t;
		await this._writeRegMask(5, 16, 16), await this._writeRegMask(7, 0, 16), await this._writeRegMask(12, 8, 159), await this._writeRegMask(5, r, 15), await this._writeRegMask(7, i, 15);
	}
	setXtalFrequency(e) {
		this.xtalFreq = e;
	}
	getIntermediateFrequency() {
		return e.IF_FREQ;
	}
	getMinimumFrequency() {
		return e.XTAL_FREQ;
	}
	async _calibrateFilter() {
		let e = !0;
		for (;;) {
			if (await this._writeRegMask(11, 96, 96), await this._writeRegMask(15, 4, 4), await this._writeRegMask(16, 0, 3), await this._setPll(56e6), !this.hasPllLock) throw new Z("PLL not locked -- cannot tune to the selected frequency.", Q.TunerError);
			await this._writeRegMask(11, 16, 16), await this._writeRegMask(11, 0, 16), await this._writeRegMask(15, 0, 4);
			let t = await this._readRegBuffer(0, 5), n = new Uint8Array(t)[4] & 15;
			if (n == 15 && (n = 0), n == 0 || !e) return n;
			e = !1;
		}
	}
	async _setMux(e) {
		let t = e / 1e6, n = 0;
		for (; n < this.muxCfgs.length - 1 && !(t < this.muxCfgs[n + 1][0]); ++n);
		let r = this.muxCfgs[n];
		await this._writeRegMask(23, r[1], 8), await this._writeRegMask(26, r[2], 195), await this._writeRegMask(27, r[3], 255), await this._writeRegMask(16, 0, 11), await this._writeRegMask(8, 0, 63), await this._writeRegMask(9, 0, 63);
	}
	async _setPll(e) {
		let t = Math.floor(this.xtalFreq);
		await this._writeRegMask(16, 0, 16), await this._writeRegMask(26, 0, 12), await this._writeRegMask(18, 128, 224);
		let n = Math.max(0, Math.min(6, Math.floor(Math.log(177e7 / e) / Math.LN2))), r = 1 << n + 1, i = await this._readRegBuffer(0, 5), a = (new Uint8Array(i)[4] & 48) >> 4;
		a > this.vcoPowerRef ? n = Math.max(0, n - 1) : a < this.vcoPowerRef && (n = Math.min(6, n + 1));
		let o = e * r, s = Math.floor(o / (2 * t)), c = o % (2 * t);
		if (s > 63) return this.hasPllLock = !1, 0;
		let l = Math.floor((s - 13) / 4), u = (s - 13) % 4, d = Math.min(65535, Math.floor(32768 * c / t));
		return this._setRegMask(16, n << 5, 224), this._setRegMask(18, c == 0 ? 8 : 0, 8), this._setRegMask(20, l + (u << 6), 255), this._setRegMask(21, d & 255, 255), this._setRegMask(22, d >> 8, 255), await this._writeRegs(16, 7), await this._getPllLock(), await this._writeRegMask(26, 8, 8), 2 * t * (s + d / 65536) / r;
	}
	async _getPllLock() {
		let e = !0;
		for (;;) {
			for (let e = 1; e <= 4; ++e) {
				let t = await this._readRegBuffer(0, 3);
				if (new Uint8Array(t)[2] & 64) {
					this.hasPllLock = !0;
					return;
				}
				await new Promise((t) => setTimeout(t, e * 5));
			}
			if (!e) {
				this.hasPllLock = !1;
				return;
			}
			await this._writeRegMask(18, 96, 224), e = !1;
		}
	}
	async _initElectronics() {
		await this._writeRegMask(12, 0, 15), await this._writeRegMask(19, 49, 63), await this._writeRegMask(29, 0, 56);
		let e = await this._calibrateFilter();
		await this._writeRegMask(10, 16 | e, 31), await this._writeRegMask(11, 107, 239), await this._writeRegMask(7, 0, 128), await this._writeRegMask(6, 16, 48), await this._writeRegMask(30, 64, 96), await this._writeRegMask(5, 0, 128), await this._writeRegMask(31, 0, 128), await this._writeRegMask(15, 0, 128), await this._writeRegMask(25, 96, 96), await this._writeRegMask(29, 229, 199), await this._writeRegMask(28, 36, 248), await this._writeRegMask(13, 83, 255), await this._writeRegMask(14, 117, 255), await this._writeRegMask(5, 0, 96), await this._writeRegMask(6, 0, 8), await this._writeRegMask(17, 56, 8), await this._writeRegMask(23, 48, 48), await this._writeRegMask(10, 64, 96), await this._writeRegMask(29, 0, 56), await this._writeRegMask(28, 0, 4), await this._writeRegMask(6, 0, 64), await this._writeRegMask(26, 48, 48), await this._writeRegMask(29, 24, 56), await this._writeRegMask(28, 36, 4), await this._writeRegMask(30, 13, 31), await this._writeRegMask(26, 32, 48);
	}
	async _readRegBuffer(t, n) {
		let r = await this.com.getI2CRegBuffer(this.i2c, t, n), i = new Uint8Array(r);
		for (let t = 0; t < i.length; ++t) {
			let n = i[t];
			i[t] = e.BIT_REVS[n & 15] << 4 | e.BIT_REVS[n >> 4];
		}
		return i.buffer;
	}
	async _writeRegMask(e, t, n) {
		let r = this.shadowRegs[e - 5] & ~n | t & n;
		this.shadowRegs[e - 5] = r, await this.com.setI2CReg(this.i2c, e, r);
	}
	_setRegMask(e, t, n) {
		let r = this.shadowRegs[e - 5];
		this.shadowRegs[e - 5] = r & ~n | t & n;
	}
	async _writeRegs(e, t) {
		let n = e - 5;
		await this.com.setI2CRegBuffer(this.i2c, e, this.shadowRegs.subarray(n, n + t));
	}
}, 
// node_modules/@jtarrio/webrtlsdr/dist/rtlsdr/r820t.js
nf = class e extends tf {
	static async maybeInit(t) {
		if (!await tf.check(t, 52)) return null;
		let n = new e(t);
		return await n.open(), n;
	}
	constructor(e) {
		super(e, 52, ef, 2);
	}
}, 
// node_modules/@jtarrio/webrtlsdr/dist/rtlsdr/r828d.js
rf = class e extends tf {
	isRtlSdrBlogV4;
	input;
	static async maybeInit(t) {
		if (!await tf.check(t, 116)) return null;
		let { manufacturer: n, model: r } = t.getBranding(), i = new e(t, n == "RTLSDRBlog" && r == "Blog V4");
		return await i.open(), i;
	}
	constructor(e, t) {
		super(e, 116, t ? af : ef, 1), this.isRtlSdrBlogV4 = t, this.input = -1;
	}
	async open() {
		await super.open(), this.input = -1;
	}
	async setFrequency(e) {
		let t = 0;
		this.isRtlSdrBlogV4 && e < 288e5 && (t = 288e5);
		let n = await super.setFrequency(e + t);
		if (this.isRtlSdrBlogV4) {
			let t = e < 288e5 ? 2 : +(e < 25e7);
			this.input != t && (this.input = t, t == 0 ? (await this._writeRegMask(6, 0, 8), await this._writeRegMask(5, 0, 96)) : t == 1 ? (await this._writeRegMask(6, 0, 8), await this._writeRegMask(5, 96, 96)) : (await this._writeRegMask(6, 8, 8), await this._writeRegMask(5, 32, 96)), await this.com.setGpioOutput(5), await this.com.setGpioBit(5, t == 2 ? 0 : 1));
		} else {
			let t = e > 345e6 ? 0 : 1;
			this.input != t && (this.input = t, await this._writeRegMask(5, t == 0 ? 0 : 96, 96));
		}
		return n - t;
	}
	getMinimumFrequency() {
		return this.isRtlSdrBlogV4 ? 0 : super.getMinimumFrequency();
	}
}, af = [
	[
		0,
		0,
		2,
		223
	],
	[
		2.2,
		8,
		2,
		223
	],
	[
		50,
		8,
		2,
		190
	],
	[
		55,
		8,
		2,
		139
	],
	[
		60,
		8,
		2,
		123
	],
	[
		65,
		8,
		2,
		105
	],
	[
		70,
		8,
		2,
		88
	],
	[
		75,
		8,
		2,
		68
	],
	[
		85,
		0,
		2,
		68
	],
	[
		90,
		0,
		2,
		52
	],
	[
		110,
		0,
		2,
		36
	],
	[
		112,
		8,
		2,
		36
	],
	[
		140,
		8,
		2,
		20
	],
	[
		172,
		0,
		2,
		20
	],
	[
		180,
		0,
		2,
		19
	],
	[
		242,
		8,
		2,
		19
	],
	[
		250,
		8,
		2,
		17
	],
	[
		280,
		8,
		2,
		0
	],
	[
		310,
		8,
		65,
		0
	],
	[
		588,
		8,
		64,
		0
	]
], 
// node_modules/@jtarrio/webrtlsdr/dist/rtlsdr/rtlcom.js
of = class e {
	constructor(e) {
		this.device = e;
	}
	device;
	static WRITE_FLAG = 16;
	async claimInterface() {
		try {
			await this.device.claimInterface(0);
		} catch (e) {
			throw new Z("Could not connect to the RTL-SDR stick. Are you using it in another application?", Q.UsbTransferError, { cause: e });
		}
	}
	async releaseInterface() {
		await this.device.releaseInterface(0);
	}
	getBranding() {
		return {
			manufacturer: this.device.manufacturerName,
			model: this.device.productName
		};
	}
	async setUsbReg(e, t, n) {
		await this._setReg(256, e, t, n);
	}
	async setSysReg(e, t) {
		await this._setReg(512, e, t, 1);
	}
	async getSysReg(e) {
		return this._getReg(512, e, 1);
	}
	async setDemodReg(e, t, n, r) {
		return await this._setRegBuffer(e, t << 8 | 32, this._numberToBuffer(n, r, !0)), this._getReg(10, 288, 1);
	}
	async getI2CReg(e, t) {
		return await this._setRegBuffer(1536, e, new Uint8Array([t]).buffer), this._getReg(1536, e, 1);
	}
	async setI2CReg(e, t, n) {
		await this._setRegBuffer(1536, e, new Uint8Array([t, n]).buffer);
	}
	async getI2CRegBuffer(e, t, n) {
		return await this._setRegBuffer(1536, e, new Uint8Array([t]).buffer), this._getRegBuffer(1536, e, n);
	}
	async setI2CRegBuffer(e, t, n) {
		let r = /* @__PURE__ */ new Uint8Array(8);
		for (let i = 0; i < n.length; i += 7) {
			let a = n.subarray(i, i + 7);
			r[0] = t + i, r.set(a, 1), await this._setRegBuffer(1536, e, r.subarray(0, a.length + 1).buffer);
		}
	}
	async setGpioOutput(e) {
		e = 1 << e;
		let t = await this.getSysReg(12292);
		await this.setSysReg(12292, t & ~e), t = await this.getSysReg(12291), await this.setSysReg(12291, t | e);
	}
	async setGpioBit(e, t) {
		e = 1 << e;
		let n = await this.getSysReg(12289);
		n = t ? n | e : n & ~e, await this.setSysReg(12289, n);
	}
	async getSamples(e) {
		let t = await this.device.transferIn(1, e);
		if (t.status == "ok") return t.data.buffer;
		if (t.status == "stall") return await this.device.clearHalt("in", 1), new ArrayBuffer(e);
		throw new Z(`USB bulk read failed length 0x${e.toString(16)} status=${t.status}`, Q.UsbTransferError);
	}
	async openI2C() {
		await this.setDemodReg(1, 1, 24, 1);
	}
	async closeI2C() {
		await this.setDemodReg(1, 1, 16, 1);
	}
	async close() {
		await this.device.close();
	}
	async _setReg(t, n, r, i) {
		try {
			await this._writeCtrlMsg(n, t | e.WRITE_FLAG, this._numberToBuffer(r, i));
		} catch (e) {
			throw new Z(`setReg failed block=0x${t.toString(16)} reg=${n.toString(16)} value=${r.toString(16)} length=${i}`, Q.UsbTransferError, { cause: e });
		}
	}
	async _getReg(e, t, n) {
		try {
			return this._bufferToNumber(await this._readCtrlMsg(t, e, n));
		} catch (r) {
			throw new Z(`getReg failed block=0x${e.toString(16)} reg=${t.toString(16)} length=${n}`, Q.UsbTransferError, { cause: r });
		}
	}
	async _setRegBuffer(t, n, r) {
		try {
			await this._writeCtrlMsg(n, t | e.WRITE_FLAG, r);
		} catch (e) {
			throw new Z(`setRegBuffer failed block=0x${t.toString(16)} reg=${n.toString(16)}`, Q.UsbTransferError, { cause: e });
		}
	}
	async _getRegBuffer(e, t, n) {
		try {
			return this._readCtrlMsg(t, e, n);
		} catch (r) {
			throw new Z(`getRegBuffer failed block=0x${e.toString(16)} reg=${t.toString(16)} length=${n}`, Q.UsbTransferError, { cause: r });
		}
	}
	_bufferToNumber(e) {
		let t = e.byteLength, n = new DataView(e);
		if (t == 0) return 0;
		if (t == 1) return n.getUint8(0);
		if (t == 2) return n.getUint16(0, !0);
		if (t == 4) return n.getUint32(0, !0);
		throw new Z(`Cannot parse ${t}-byte number`, Q.UsbTransferError);
	}
	_numberToBuffer(e, t, n) {
		let r = new ArrayBuffer(t), i = new DataView(r);
		if (t == 1) i.setUint8(0, e);
		else if (t == 2) i.setUint16(0, e, !n);
		else if (t == 4) i.setUint32(0, e, !n);
		else throw new Z(`Cannot write ${t}-byte number`, Q.UsbTransferError);
		return r;
	}
	async _readCtrlMsg(e, t, n) {
		let r = {
			requestType: "vendor",
			recipient: "device",
			request: 0,
			value: e,
			index: t
		}, i = await this.device.controlTransferIn(r, Math.max(8, n));
		for (let e = 1; i.status == "stall" && e <= 5; ++e) await new Promise((t) => setTimeout(t, e * 5)), i = await this.device.controlTransferIn(r, Math.max(8, n));
		if (i.status == "ok") {
			let e = i.data;
			return e.buffer.slice(e.byteOffset, e.byteOffset + n);
		}
		throw new Z(`USB read failed value=0x${e.toString(16)} index=0x${t.toString(16)} status=${i.status}`, Q.UsbTransferError);
	}
	async _writeCtrlMsg(e, t, n) {
		let r = {
			requestType: "vendor",
			recipient: "device",
			request: 0,
			value: e,
			index: t
		}, i = await this.device.controlTransferOut(r, n);
		for (let e = 1; i.status == "stall" && e <= 5; ++e) await new Promise((t) => setTimeout(t, e * 5)), i = await this.device.controlTransferOut(r, n);
		if (i.status != "ok") throw new Z(`USB write failed value=0x${e.toString(16)} index=0x${t.toString(16)} status=${i.status}`, Q.UsbTransferError);
	}
}, 
// node_modules/@jtarrio/webrtlsdr/dist/rtlsdr/rtl2832u.js
sf = [{
	vendorId: 3034,
	productId: 10290
}, {
	vendorId: 3034,
	productId: 10296
}], cf = class {
	constructor(e) {
		this.webusb = e?.webusb || navigator.usb, this.device = void 0;
	}
	webusb;
	device;
	async get() {
		return this.device === void 0 && (this.device = await this.getDevice()), await this.device.open(), lf.open(this.device);
	}
	async getDevice() {
		if (this.webusb === void 0) throw new Z("This browser does not support the WebUSB API", Q.NoUsbSupport);
		try {
			return this.webusb.requestDevice({ filters: sf });
		} catch (e) {
			throw new Z("No device was selected", Q.NoDeviceSelected, { cause: e });
		}
	}
}, lf = class e {
	com;
	tuner;
	static XTAL_FREQ = 288e5;
	static BYTES_PER_SAMPLE = 2;
	constructor(e, t) {
		this.com = e, this.tuner = t, this.centerFrequency = 0, this.ppm = 0, this.gain = null, this.directSamplingMethod = X.Off, this.directSampling = X.Off, this.biasTeeEnabled = !1, this.sampleRate = 0;
	}
	centerFrequency;
	ppm;
	gain;
	directSamplingMethod;
	directSampling;
	biasTeeEnabled;
	sampleRate;
	static async open(t) {
		let n = new of(t);
		await n.claimInterface(), await e._init(n);
		let r = await e._findTuner(n), i = new e(n, r);
		return await i.setGain(i.gain), await i.setFrequencyCorrection(i.ppm), i;
	}
	static async _init(e) {
		await e.setUsbReg(8192, 9, 1), await e.setUsbReg(8536, 512, 2), await e.setUsbReg(8520, 528, 2), await e.setSysReg(12299, 34), await e.setSysReg(12288, 232), await e.setDemodReg(1, 1, 20, 1), await e.setDemodReg(1, 1, 16, 1), await e.setDemodReg(1, 21, 0, 1), await e.setDemodReg(1, 22, 0, 1), await e.setDemodReg(1, 23, 0, 1), await e.setDemodReg(1, 24, 0, 1), await e.setDemodReg(1, 25, 0, 1), await e.setDemodReg(1, 26, 0, 1), await e.setDemodReg(1, 27, 0, 1), await e.setDemodReg(1, 28, 202, 1), await e.setDemodReg(1, 29, 220, 1), await e.setDemodReg(1, 30, 215, 1), await e.setDemodReg(1, 31, 216, 1), await e.setDemodReg(1, 32, 224, 1), await e.setDemodReg(1, 33, 242, 1), await e.setDemodReg(1, 34, 14, 1), await e.setDemodReg(1, 35, 53, 1), await e.setDemodReg(1, 36, 6, 1), await e.setDemodReg(1, 37, 80, 1), await e.setDemodReg(1, 38, 156, 1), await e.setDemodReg(1, 39, 13, 1), await e.setDemodReg(1, 40, 113, 1), await e.setDemodReg(1, 41, 17, 1), await e.setDemodReg(1, 42, 20, 1), await e.setDemodReg(1, 43, 113, 1), await e.setDemodReg(1, 44, 116, 1), await e.setDemodReg(1, 45, 25, 1), await e.setDemodReg(1, 46, 65, 1), await e.setDemodReg(1, 47, 165, 1), await e.setDemodReg(0, 25, 5, 1), await e.setDemodReg(1, 147, 240, 1), await e.setDemodReg(1, 148, 15, 1), await e.setDemodReg(1, 17, 0, 1), await e.setDemodReg(1, 4, 0, 1), await e.setDemodReg(0, 97, 96, 1), await e.setDemodReg(0, 6, 128, 1), await e.setDemodReg(1, 177, 27, 1), await e.setDemodReg(0, 13, 131, 1);
	}
	static async _findTuner(e) {
		let t = await nf.maybeInit(e);
		if (t === null && (t = await rf.maybeInit(e)), t === null) throw await e.releaseInterface(), new Z("Sorry, your USB dongle has an unsupported tuner chip.", Q.UnsupportedDevice);
		return t;
	}
	async setSampleRate(e) {
		this.sampleRate = e;
		let t = Math.floor(this._getXtalFrequency() * (1 << 22) / e);
		t &= 0xffffffc;
		let n = Math.floor(this._getXtalFrequency() * (1 << 22) / t);
		return await this.com.setDemodReg(1, 159, t >> 16 & 65535, 2), await this.com.setDemodReg(1, 161, t & 65535, 2), await this._resetDemodulator(), n;
	}
	async setFrequencyCorrection(e) {
		this.ppm = e;
		let t = -1 * Math.floor(this.ppm * (1 << 24) / 1e6);
		await this.com.setDemodReg(1, 62, t >> 8 & 63, 1), await this.com.setDemodReg(1, 63, t & 255, 1);
		let n = this._getXtalFrequency();
		this.tuner.setXtalFrequency(n);
		let r = this.tuner.getIntermediateFrequency();
		r != 0 && await this._setIfFrequency(r), this.centerFrequency != 0 && await this.setCenterFrequency(this.centerFrequency), this.sampleRate != 0 && await this.setSampleRate(this.sampleRate);
	}
	async _setIfFrequency(e) {
		let t = this._getXtalFrequency(), n = -1 * Math.floor(e * (1 << 22) / t);
		return await this.com.setDemodReg(1, 25, n >> 16 & 63, 1), await this.com.setDemodReg(1, 26, n >> 8 & 255, 1), await this.com.setDemodReg(1, 27, n & 255, 1), Math.floor(-1 * n * t / (1 << 22));
	}
	getFrequencyCorrection() {
		return this.ppm;
	}
	async setGain(e) {
		this.gain = e, this.directSampling == X.Off ? (await this.com.openI2C(), this.gain === null ? await this.tuner.setAutoGain() : await this.tuner.setManualGain(this.gain), await this.com.closeI2C()) : await this._enableRtlAgc(e == null);
	}
	getGain() {
		return this.gain;
	}
	async enableBiasTee(e) {
		this.biasTeeEnabled = e, await this.com.setGpioOutput(0), await this.com.setGpioBit(0, +!!e);
	}
	isBiasTeeEnabled() {
		return this.biasTeeEnabled;
	}
	async _enableRtlAgc(e) {
		await this.com.setDemodReg(0, 25, e ? 37 : 5, 1);
	}
	_getXtalFrequency() {
		return Math.floor(e.XTAL_FREQ * (1 + this.ppm / 1e6));
	}
	async _resetDemodulator() {
		await this.com.setDemodReg(1, 1, 20, 1), await this.com.setDemodReg(1, 1, 16, 1);
	}
	async setCenterFrequency(e) {
		await this._maybeSetDirectSampling(e);
		let t;
		return this.directSampling == X.Off ? (await this.com.openI2C(), t = await this.tuner.setFrequency(e), await this.com.closeI2C()) : t = await this._setIfFrequency(e), this.centerFrequency = e, t;
	}
	async setDirectSamplingMethod(e) {
		this.directSamplingMethod != e && (this.directSamplingMethod = e, this.centerFrequency != 0 && await this.setCenterFrequency(this.centerFrequency));
	}
	getDirectSamplingMethod() {
		return this.directSamplingMethod;
	}
	async _maybeSetDirectSampling(e) {
		let t = e < this.tuner.getMinimumFrequency() ? this.directSamplingMethod : X.Off;
		if (this.directSampling == t) return;
		let n = this.directSampling == X.Off, r = t != X.Off;
		if (this.directSampling = t, r) {
			n && await this.tuner.close(), await this.com.setDemodReg(1, 177, 26, 1), await this.com.setDemodReg(1, 21, 0, 1);
			let e = t == X.I ? 128 : 144;
			await this.com.setDemodReg(0, 6, e, 1), await this._enableRtlAgc(this.gain == null);
		} else {
			await this.tuner.open();
			let e = this.tuner.getIntermediateFrequency();
			e != 0 && await this._setIfFrequency(e), await this.com.setDemodReg(1, 21, 1, 1), await this.com.setDemodReg(0, 6, 128, 1), await this._enableRtlAgc(!1), await this.setGain(this.getGain());
		}
	}
	async resetBuffer() {
		await this.com.setUsbReg(8520, 528, 2), await this.com.setUsbReg(8520, 0, 2);
	}
	async readSamples(t) {
		let n = await this.com.getSamples(t * e.BYTES_PER_SAMPLE);
		return {
			frequency: this.centerFrequency,
			directSampling: this.directSampling != X.Off,
			data: n
		};
	}
	async close() {
		await this.tuner.close(), await this.com.releaseInterface(), await this.com.close();
	}
}, 
// node_modules/@jtarrio/signals/dist/dsp/converters.js
uf = class {
	constructor(e) {
		this.pool = new z(4, e);
	}
	pool;
	convert(e) {
		let t = new Uint8Array(e), n = t.length / 2, r = this.pool.get(n), i = r[0], a = r[1];
		for (let e = 0; e < n; ++e) i[e] = t[2 * e] / 128 - .995, a[e] = t[2 * e + 1] / 128 - .995;
		return r;
	}
}, 
// node_modules/@jtarrio/webrtlsdr/dist/radio/source.js
df = class {
	rtl;
	constructor(e) {
		this.rtl = e, this.converter = new uf();
	}
	converter;
	async setSampleRate(e) {
		return await this.rtl.setSampleRate(e), e;
	}
	async setCenterFrequency(e) {
		return await this.rtl.setCenterFrequency(e), e;
	}
	async setParameter(e, t) {
		switch (e) {
			case "bias_tee": return await this.rtl.enableBiasTee(t), t;
			case "direct_sampling_method": return await this.rtl.setDirectSamplingMethod(t), t;
			case "frequency_correction": return await this.rtl.setFrequencyCorrection(t), t;
			case "gain": return await this.rtl.setGain(t), t;
		}
	}
	startReceiving() {
		return this.rtl.resetBuffer();
	}
	async readSamples(e) {
		let t = await this.rtl.readSamples(e), n = this.converter.convert(t.data);
		return {
			I: n[0],
			Q: n[1],
			frequency: t.frequency,
			data: { directSampling: t.directSampling }
		};
	}
	close() {
		return this.rtl.close();
	}
}, ep = class {
	constructor(e) {
		this.provider = e || new cf();
	}
	provider;
	async get() {
		return new df(await this.provider.get());
	}
}, 
// src/tools/radio.ts
tp = 1024e3, $ = 2048, np = [
	[
		"FM radio",
		981e5,
		"WBFM"
	],
	[
		"Air band",
		125e6,
		"AM"
	],
	[
		"Weather",
		16255e4,
		"NBFM"
	],
	[
		"Walkie-talkie",
		462562500,
		"NBFM"
	],
	[
		"Ham 2 m",
		14652e4,
		"NBFM"
	],
	[
		"Shortwave",
		958e4,
		"AM"
	]
], rp = {
	WBFM: 1e5,
	NBFM: 12500,
	AM: 5e3,
	USB: 100,
	LSB: 100,
	CW: 100
}, ip = (e, t = 3) => (e / 1e6).toFixed(t), ap = (e) => ({ get: async () => new dd(e) }), op = {
	id: "radio",
	name: "Radio",
	group: "Signals",
	icon: "<path d=\"M8 8v6M5.7 10.3a3.2 3.2 0 1 1 4.6 0M3.6 12.4a6.2 6.2 0 1 1 8.8 0\"/>",
	open: function(e) {
		let t = "listen", n = "WBFM", r = "usb", i = 981e5, a = i - tp / 4, o = tp, s = null, c = !1, l = null, u = null, d = function() {
			let e;
			return {
				provider: new ep(new cf({ webusb: { requestDevice: async (t) => e = await navigator.usb.requestDevice(t) } })),
				forget: () => e?.forget()
			};
		}(), f = new io(), p = new ad($);
		f.setVolume(.6);
		let h = [], g = new ee(), _ = new ne(o), v = new m(), y = 0, x = {
			setSampleRate(e) {
				f.setSampleRate(e), p.setSampleRate(e), _ = new ne(e), v = new m();
			},
			receiveSamples(e) {
				if (p.receiveSamples(e), t === "listen") f.receiveSamples(e);
				else if (t === "remotes") for (let t of _.receive(e.I, e.Q)) h.unshift({
					n: (h[0]?.n ?? 0) + 1,
					at: /* @__PURE__ */ new Date(),
					burst: t,
					decoded: b(t.pulses),
					freq: a
				}), h.length = Math.min(h.length, 500), ir.set(h);
				else for (let t of v.receive(e.I, e.Q)) y++, g.update(t, Date.now());
				if (u) {
					let t = new Uint8Array(e.I.length * 2);
					for (let n = 0; n < e.I.length; n++) t[n * 2] = Math.max(0, Math.min(255, e.I[n] * 127.5 + 127.5)), t[n * 2 + 1] = Math.max(0, Math.min(255, e.Q[n] * 127.5 + 127.5));
					u.parts.push(t), u.size += t.length, u.size > 256e6 && li();
				}
			}
		}, S = O("Start", () => c ? ci() : si(), "primary"), ie = O("Record", () => u ? li() : (u = {
			parts: [],
			size: 0,
			freq: a,
			rate: o
		}, P(), void 0)), ae = E("p.mt-note", { hidden: !0 }), oe = en([
			["listen", "Listen"],
			["remotes", "Remotes"],
			["planes", "Planes"]
		], t, (e) => {
			ai(e);
		}), se = en([
			["WBFM", "FM"],
			["NBFM", "Narrow FM"],
			["AM", "AM"],
			["USB", "USB"],
			["LSB", "LSB"],
			["CW", "Morse"]
		], n, F), ce = E("select.field", { title: "Where the signal comes from" }, E("option", { value: "usb" }, "USB radio stick"), E("option", { value: "test" }, "Test signals"), E("option", { value: "file" }, "A recording…"));
		ce.onchange = D(e, () => oi(ce.value));
		let C = E("input", {
			type: "range",
			min: "0",
			max: "100",
			value: "60",
			title: "Volume",
			oninput: () => f.setVolume(Number(C.value) / 100)
		}), w = E("select.field", { title: "Gain: how much the stick amplifies" }, E("option", { value: "" }, "Auto gain"), ...[
			0,
			9,
			14,
			20,
			28,
			34,
			40,
			44,
			49
		].map((e) => E("option", { value: String(e) }, `${e} dB`)));
		w.onchange = () => {
			l = w.value ? Number(w.value) : null, s?.setParameter("gain", l);
		};
		let at = Array.from({ length: 10 }, (e, t) => {
			let n = 10 ** (9 - t), r = (e) => I(i + e * n), a = E("span", {
				tabIndex: 0,
				title: "Scroll or use the arrow keys to change"
			});
			return a.onwheel = (e) => {
				e.preventDefault(), r(e.deltaY < 0 ? 1 : -1);
			}, a.onkeydown = (e) => {
				(e.key === "ArrowUp" || e.key === "ArrowDown") && (e.preventDefault(), r(e.key === "ArrowUp" ? 1 : -1));
			}, a;
		}), ot = E("div.mt-dial", null, ...at.slice(0, 4), E("i", null, "."), ...at.slice(4, 7), E("i.gap"), ...at.slice(7), E("b", null, "MHz")), st = E("input.field.mt-short", {
			placeholder: "Go to MHz",
			inputMode: "decimal",
			onkeydown: (e) => {
				let t = parseFloat(st.value) * 1e6;
				e.key === "Enter" && t > 0 && (I(t), st.value = "");
			}
		}), ct = E("div.chips", null, ...np.map(([e, t, n]) => E("button.chip", {
			type: "button",
			onclick: () => {
				se.set(n), F(n), I(t);
			}
		}, e))), lt = E("canvas"), T = E("span.mt-cursor", { hidden: !0 }), k = E("div.panel.mt-scope", null, lt, T), j = E("canvas", {
			width: $,
			height: 400
		}), ln = j.getContext("2d"), un = new Float32Array($), M = new Float32Array($), N = NaN, dn = /* @__PURE__ */ new Uint8ClampedArray(), er = "";
		function tr() {
			ln.clearRect(0, 0, $, j.height), N = NaN, M.fill(0);
		}
		let nr = 0;
		an(e, (e) => {
			if (function() {
				let e = sn();
				if (er === e.bg + e.ink) return;
				er = e.bg + e.ink;
				let t = new OffscreenCanvas(256, 1).getContext("2d"), n = t.createLinearGradient(0, 0, 256, 0);
				[
					[0, e.bg],
					[.35, "#3550b8"],
					[.7, "#a98bff"],
					[1, e.ink]
				].forEach(([e, t]) => n.addColorStop(e, t)), t.fillStyle = n, t.fillRect(0, 0, 256, 1), dn = t.getImageData(0, 0, 256, 1).data, tr();
			}(), c && p.frequency() !== void 0) {
				p.getSpectrum(un);
				let t = $ / 2, n = Float32Array.from(un, (e, n) => Math.max(-200, un[(n + t) % $])), r = Float32Array.from(n).sort()[Math.floor($ * .3)];
				Number.isNaN(N) && (N = r, M.set(n)), N += (r - N) * .05;
				for (let e = 0; e < $; e++) M[e] += (n[e] - M[e]) * (n[e] > M[e] ? .6 : .2);
				if (e - nr > 33) {
					nr = e, ln.globalCompositeOperation = "copy", ln.drawImage(j, 0, 1), ln.globalCompositeOperation = "source-over";
					let t = ln.createImageData($, 1);
					for (let e = 0; e < $; e++) {
						let r = Math.max(0, Math.min(255, Math.round((n[e] - N - 4) / 50 * 255))) * 4;
						t.data.set(dn.subarray(r, r + 4), e * 4);
					}
					ln.putImageData(t, 0, 0);
				}
			}
			{
				let { g: e, w: r, h: s } = on(lt), c = sn(), l = Math.round(s * .36), u = (e) => ((e - a) / o + .5) * r;
				e.imageSmoothingEnabled = !0, e.drawImage(j, 0, 0, $, j.height, 0, l, r, Math.max(s - l, j.height)), e.font = "11px ui-monospace, Menlo, Consolas, monospace", e.textAlign = "center";
				let d = [
					5e4,
					1e5,
					2e5,
					25e4,
					5e5
				].find((e) => e / o * r > 90) ?? 1e6;
				for (let t = Math.ceil((a - o / 2) / d) * d; t < a + o / 2; t += d) e.globalAlpha = .12, e.fillStyle = c.ink, e.fillRect(Math.round(u(t)), 0, 1, l), e.globalAlpha = .55, u(t) > 34 && u(t) < r - 34 && e.fillText(ip(t, 2), u(t), l - 8);
				if (t === "listen") {
					let [t, r] = function() {
						let e = f.getMode(), t = n === "WBFM" ? 15e4 : da(e).getBandwidth();
						return n === "USB" ? [0, t] : n === "LSB" ? [-t, 0] : [-t / 2, t / 2];
					}();
					e.globalAlpha = .12, e.fillRect(u(i + t), 0, Math.max(2, u(i + r) - u(i + t)), s), e.globalAlpha = .9, e.fillRect(Math.round(u(i)), 0, 1, s);
				}
				if (!Number.isNaN(N)) {
					e.globalAlpha = 1, e.beginPath();
					for (let t = 0; t <= r; t++) {
						let n = -1e400, i = Math.min(2047, Math.ceil((t + 1) / r * $));
						for (let e = Math.floor(t / r * $); e < i; e++) n = Math.max(n, M[e]);
						e.lineTo(t, Math.max(4, l - 26 - (n - N) / 60 * (l - 34)));
					}
					e.strokeStyle = c.ink, e.lineWidth = 1.25, e.stroke();
				}
				e.globalAlpha = 1;
			}
		});
		let rr = (e) => {
			let t = lt.getBoundingClientRect();
			return a + ((e.clientX - t.left) / t.width - .5) * o;
		};
		k.onpointermove = (e) => {
			T.hidden = !1, T.textContent = `${ip(rr(e))} MHz`;
			let t = k.getBoundingClientRect();
			T.style.left = `${Math.min(e.clientX - t.left + 12, t.width - 110)}px`, T.style.top = `${Math.max(6, e.clientY - t.top - 30)}px`;
		}, k.onpointerleave = () => {
			T.hidden = !0;
		}, k.onclick = (e) => {
			t === "listen" && I(Math.round(rr(e) / rp[n]) * rp[n], !1);
		}, k.onwheel = (e) => {
			e.preventDefault(), t === "listen" && I(i + (e.deltaY < 0 ? 1 : -1) * rp[n]);
		};
		let ir = new cn([
			{
				label: "#",
				width: 52,
				get: (e) => String(e.n)
			},
			{
				label: "Time",
				width: 92,
				get: (e) => e.at.toLocaleTimeString([], { hour12: !1 })
			},
			{
				label: "Code",
				get: (e) => e.decoded?.hex ?? "Not a simple code",
				mono: !0
			},
			{
				label: "Bits",
				width: 56,
				right: !0,
				get: (e) => String(e.decoded?.bits.length ?? "")
			},
			{
				label: "Repeats",
				width: 78,
				right: !0,
				extra: !0,
				get: (e) => String(e.decoded?.repeats ?? "")
			}
		], {
			key: (e) => e.n,
			empty: "Press Start, then press a button on a remote near the antenna."
		}), ar = E("canvas.mt-pulses"), or = E("div.mt-pad", null, E("p.muted", null, "Pick a signal to see its shape."));
		ir.onselect = (t) => {
			let n = t.decoded;
			or.replaceChildren(E("p.mono.mt-code", null, n ? n.bits : `${t.burst.pulses.length} pulses`), E("p.muted", null, n ? `Short pulse ${n.shortUs} µs, long pulse ${n.longUs} µs, sent ${n.repeats} times.` : "This does not fit the simple long-and-short pattern. It may be a rolling code or another kind of signal."), E("div.chips", null, E("button.chip", {
				type: "button",
				onclick: () => tn(`${rn()}.sub`, function(e) {
					let t = e.burst.pulses.map((e, t) => t % 2 ? -e : e), n = [];
					for (let e = 0; e < t.length; e += 512) n.push(`RAW_Data: ${t.slice(e, e + 512).join(" ")}`);
					return [
						"Filetype: Flipper SubGhz RAW File",
						"Version: 1",
						`Frequency: ${Math.round(e.freq)}`,
						"Preset: FuriHalSubGhzPresetOok650Async",
						"Protocol: RAW",
						...n,
						""
					].join("\n");
				}(t))
			}, "Save as .sub"), E("button.chip", {
				type: "button",
				onclick: () => e.ask("What kind of device might have sent this radio signal?", `On-off keyed burst at ${ip(t.freq)} MHz.
${n ? `Bits: ${n.bits} (hex ${n.hex}), short ${n.shortUs} us, long ${n.longUs} us, repeated ${n.repeats} times.` : ""}
First pulse times in microseconds, starting with on: ${t.burst.pulses.slice(0, 200).join(" ")}`)
			}, "Ask AI"))), function(e) {
				let { g: t, w: n, h: r } = on(ar), i = Math.max(...e.filter((e, t) => t % 2)) * .8, a = 0, o = e.slice(0, e.findIndex((e, t) => t % 2 == 1 && e > i && ++a === 2) + 1 || void 0), s = o.reduce((e, t) => e + t, 0);
				t.fillStyle = sn().ink;
				let c = 0;
				o.forEach((e, i) => {
					let a = e / s * n;
					i % 2 == 0 && t.fillRect(c, 8, Math.max(1, a), r - 16), c += a;
				});
			}(t.burst.pulses);
		};
		let sr = E("div.mt-split", null, ir.el, E("div.panel.mt-stack", null, ar, or)), cr = new cn([
			{
				label: "Flight",
				get: (e) => e.callsign || e.id
			},
			{
				label: "Altitude",
				width: 90,
				right: !0,
				get: (e) => e.altitude === void 0 ? "" : `${e.altitude.toLocaleString()} ft`
			},
			{
				label: "Speed",
				width: 72,
				right: !0,
				get: (e) => e.speed === void 0 ? "" : `${Math.round(e.speed)} kt`
			},
			{
				label: "Heading",
				width: 74,
				right: !0,
				extra: !0,
				get: (e) => e.heading === void 0 ? "" : `${Math.round(e.heading)}°`
			},
			{
				label: "Position",
				width: 150,
				right: !0,
				extra: !0,
				get: (e) => e.lat === void 0 ? "" : `${e.lat.toFixed(3)}, ${e.lon.toFixed(3)}`
			}
		], {
			key: (e) => e.id,
			empty: "Press Start. Planes appear when their signals arrive; an antenna near a window helps a lot."
		}), lr = E("canvas.mt-fill"), ur = E("div.mt-split", null, E("div.panel.mt-scope", null, lr), cr.el);
		A(500, e.signal, () => {
			t === "planes" && (g.prune(Date.now()), cr.set([...g.aircraft.values()]), P());
		}), an(e, () => {
			t === "planes" && function() {
				let { g: e, w: t, h: n } = on(lr), r = sn(), i = [...g.aircraft.values()].filter((e) => e.lat !== void 0), a = i.length ? [i.reduce((e, t) => e + t.lat, 0) / i.length, i.reduce((e, t) => e + t.lon, 0) / i.length] : [0, 0], o = i.map((e) => ({
					a: e,
					east: (e.lon - a[1]) * 60 * Math.cos(a[0] * Math.PI / 180),
					north: (e.lat - a[0]) * 60
				})), s = Math.max(10, ...o.map((e) => Math.hypot(e.east, e.north))), c = [
					5,
					10,
					25,
					50,
					100,
					200
				].find((e) => e * 3 > s) ?? 400, l = (Math.min(t, n) / 2 - 16) / (c * 3);
				e.translate(t / 2, n / 2), e.strokeStyle = e.fillStyle = r.ink, e.font = "11px ui-monospace, Menlo, Consolas, monospace";
				for (let t = 1; t <= 3; t++) e.globalAlpha = .16, e.beginPath(), e.arc(0, 0, c * t * l, 0, 7), e.stroke(), e.globalAlpha = .5, e.fillText(`${c * t} nm`, 4, -c * t * l + 13);
				e.globalAlpha = 1;
				for (let { a: t, east: n, north: r } of o) e.save(), e.translate(n * l, -r * l), e.fillText(t.callsign || t.id, 12, -4), e.globalAlpha = .6, t.altitude !== void 0 && e.fillText(`${t.altitude.toLocaleString()} ft`, 12, 9), e.globalAlpha = 1, e.rotate((t.heading ?? 0) * Math.PI / 180), e.beginPath(), e.moveTo(0, -8), e.lineTo(5.5, 6), e.lineTo(0, 3), e.lineTo(-5.5, 6), e.fill(), e.restore();
			}();
		});
		let dr = E("div.mt-row", null, ot, st, se.el, E("span.spacer"), C), ei = E("span.muted.small"), ti = E("div.mt-body");
		function ni() {
			dr.hidden = ct.hidden = t !== "listen", ti.className = `mt-body swap-in ${t}`, ti.replaceChildren(...t === "listen" ? [
				dr,
				ct,
				k
			] : [k, t === "remotes" ? sr : ur]);
		}
		function P(e) {
			S.textContent = c ? "Stop" : "Start", ie.textContent = u ? "Stop and save" : "Record", ie.disabled = !c, w.disabled = r !== "usb";
			let n = `${ip(t === "listen" ? i : a)} MHz`;
			ei.textContent = e ?? (u ? `Recording, ${(u.size / 1e6).toFixed(0)} MB` : c ? t === "planes" ? `${y.toLocaleString()} messages` : r === "test" ? `Simulated, ${n}` : n : ""), ae.hidden = r !== "test", ae.textContent = "These signals are made up, so you can try the radio with nothing plugged in.";
		}
		function ri() {
			let e = String(Math.round(i)).padStart(10, "0"), t = !1;
			at.forEach((n, r) => {
				t ||= e[r] !== "0" || r > 2, n.textContent = e[r], n.classList.toggle("dim", !t);
			});
		}
		function F(e) {
			n = e, f.setMode(ua(e));
		}
		function I(e, n = !0) {
			e = Math.round(Math.max(5e5, Math.min(1766e6, e))), r === "file" && (e = Math.max(a - o * .48, Math.min(a + o * .48, e))), i = e, r !== "file" && (t !== "listen" || n && Math.abs(e - a) > o * .4) ? ii(t === "listen" ? e - o / 4 : e) : f.setFrequencyOffset(i - a), ri(), P();
		}
		async function ii(e) {
			a = Math.round(e), tr(), c ? f.expectFrequencyAndSetOffset(a, i - a) : f.setFrequencyOffset(i - a), s && (await s.setParameter("direct_sampling_method", a < 24e6 ? X.Q : X.Off), await s.setFrequency(a));
		}
		async function ai(e) {
			if (t = e, ni(), r === "file") {
				P();
				return;
			}
			let n = e === "planes" ? 2e6 : tp, s = c;
			n !== o && s && await ci(), o = n, e === "planes" ? await ii(109e7) : e === "remotes" ? await ii(43392e4) : (a = 0, I(i)), s && !c && await si(), P();
		}
		async function oi(n) {
			let c = null;
			if (n === "file") {
				let t = await nn(".cu8,.bin,.iq,.raw");
				if (!t) {
					ce.value = r === "file" ? "usb" : r, r === "file" && await oi("usb");
					return;
				}
				if (t.size > 1e9) throw Error("That recording is too big to open here. The limit is 1 GB.");
				await ci(), s = null;
				let [n, l] = [/(\d+)\s*hz/i.exec(t.name), /(\d+)\s*sps/i.exec(t.name)];
				r = "file", a = n ? Number(n[1]) : 1e8, o = l ? Number(l[1]) : tp, n && l || e.tachyon.toast("The file name does not give a frequency and rate, so these are guesses."), c = ap(function(e) {
					let t = Math.floor(e.length / 2);
					return (n, r, i, a, o) => {
						for (let r = 0; r < a.length; r++) {
							let i = (n + r) % t * 2;
							a[r] = (e[i] - 127.5) / 127.5, o[r] = (e[i + 1] - 127.5) / 127.5;
						}
					};
				}(new Uint8Array(await t.arrayBuffer()))), i = a, tr(), f.setFrequencyOffset(0), ri();
			} else await ci(), s = null, r = n, o = t === "planes" ? 2e6 : tp, n === "test" && (c = ap(function() {
				let e = /* @__PURE__ */ new Map(), t = it.map((e) => re(e));
				return (n, r, i, a, o) => {
					for (let e = 0; e < a.length; e++) a[e] = (Math.random() - .5) * .03, o[e] = (Math.random() - .5) * .03;
					let s = (e) => Math.abs(e - i) < r * .48, c = (e, t, c) => {
						if (!s(e)) return;
						let l = (e - i) / r;
						for (let e = 0; e < a.length; e++) {
							let i = n + e, s = t(i / r), u = le * (l * i % 1) + c(i / r);
							a[e] += s * Math.cos(u), o[e] += s * Math.sin(u);
						}
					};
					if (c(981e5, () => .25, (e) => de(e, 45e3)), c(979e5, () => .04, (e) => de(e * 1.5, 3e4)), c(462562500, (e) => e % 5 < 3 ? .2 : 0, (e) => de(e, 2500)), c(125e6, (e) => .15 * (1 + .7 * Math.sin(le * ue[Math.floor(e / .3) % ue.length] * e)), () => 0), s(43392e4)) {
						let e = t[Math.floor(n / r / 1.6) % t.length], i = [];
						e.reduce((e, t) => (i.push(e + t), e + t), 0);
						let o = 0;
						for (let e = 0; e < a.length; e++) {
							let t = (n + e) / r % 1.6 * 1e6 - 2e5;
							if (t < 0 || t >= i[i.length - 1]) o = 0;
							else {
								for (; i[o] <= t;) o++;
								o % 2 == 0 && (a[e] += .35);
							}
						}
					}
					if (s(109e7)) {
						let t = Math.round(r / 10);
						for (let r = Math.floor(n / t) - 1; r * t < n + a.length; r++) r < 0 || rt.forEach((i, o) => {
							let s = r * t + Math.round(t * (.1 + o * .3)) - n;
							if (s >= a.length || s < -240) return;
							let c = r * rt.length + o, l = e.get(c);
							if (!l) {
								let t = r / 10 * i.speed / 3600 / 60, n = 40 + i.lat + t * Math.cos(i.heading * Math.PI / 180), a = -30 + i.lon + t * Math.sin(i.heading * Math.PI / 180) / Math.cos(n * Math.PI / 180), s = r % 4;
								l = te(s === 0 ? et(i.id, i.call) : s === 1 ? nt(i.id, i.speed, i.heading) : tt(i.id, n, a, i.alt, s - 2), .5 - o * .12), e.set(c, l), e.size > 60 && e.delete(e.keys().next().value);
							}
							for (let e = 0; e < l.length; e++) s + e >= 0 && s + e < a.length && (a[s + e] += l[e]);
						});
					}
				};
			}())), a = t === "planes" ? 109e7 : t === "remotes" ? 43392e4 : i - o / 4;
			L(c ?? d.provider), await si();
		}
		function L(t) {
			s = new sd(t, x, { buffersPerSecond: 20 }), s.addEventListener("radio", (t) => {
				if (t.detail.type === "error") {
					c = !1;
					let n = t.detail.exception;
					dt(n) || e.tachyon.toast(ut(n)), P();
				} else c = t.detail.type === "started", P();
			});
		}
		async function si() {
			if (r === "usb" && !navigator.usb) return e.tachyon.toast("This browser cannot use USB devices.");
			s || L(d.provider);
			let t = s;
			await t.setSampleRate(o), r === "usb" && (await t.setParameter("gain", l), await t.setParameter("direct_sampling_method", a < 24e6 ? X.Q : X.Off)), await t.setFrequency(a), f.setFrequencyOffset(i - a), tr(), await t.start(), P();
		}
		async function ci() {
			u && li(), await s?.stop(), c = !1, P();
		}
		function li() {
			if (!u) return;
			let e = u;
			u = null, tn(`multitool_${Math.round(e.freq)}Hz_${e.rate}sps.cu8`, new Blob(e.parts)), P();
		}
		e.root.append(E("div.app-top", null, E("h1", null, "Radio"), oe.el, ei, E("span.spacer"), ce, w, ie, S), ae, ti), A(1e3, e.signal, () => {
			u && P();
		}), F(n), ni(), I(i), P(), e.signal.addEventListener("abort", () => {
			u = null, Promise.resolve(s?.stop()).finally(() => d.forget());
		});
	}
}, sp = {
	id: "serial",
	name: "Serial",
	group: "Hardware",
	icon: "<rect x=\"2\" y=\"3\" width=\"12\" height=\"10\" rx=\"2\"/><path d=\"m5 6.5 2 1.5-2 1.5M8.5 10H11\"/>",
	open: function(e) {
		let t = null, n = null, r = null, i = [], a = !1, o = !1, s = E("div.panel.mt-term.mono.mt-scroll"), c = E("select.field", { title: "Speed (baud)" }, ...[
			9600,
			19200,
			38400,
			57600,
			115200,
			230400,
			460800,
			921600
		].map((e) => E("option", {
			value: String(e),
			selected: e === 115200
		}, e.toLocaleString()))), l = E("select.field", { title: "What Enter adds" }, ...[
			["\r\n", "CR LF"],
			["\n", "LF"],
			["\r", "CR"],
			["", "Nothing"]
		].map(([e, t]) => E("option", { value: e }, t))), u = E("input.field", {
			placeholder: "Type and press Enter to send",
			spellcheck: !1,
			disabled: !0
		}), d = [], f = 0;
		u.onkeydown = async (t) => {
			if ((t.key === "ArrowUp" || t.key === "ArrowDown") && (t.preventDefault(), f = Math.max(0, Math.min(d.length, f + (t.key === "ArrowUp" ? 1 : -1))), u.value = d[d.length - f] ?? ""), t.key !== "Enter" || !n) return;
			let r = u.value;
			u.value = "", f = 0, r && d.push(r), await D(e, () => n.write(new TextEncoder().encode(r + l.value)))();
		};
		let p = O("Connect", D(e, async () => {
			if (t) return h();
			if (!navigator.serial) throw Error("This browser cannot use serial ports.");
			let e = await navigator.serial.requestPort();
			await e.open({
				baudRate: Number(c.value),
				bufferSize: 16384
			}), t = e, n = e.writable.getWriter(), g(), u.focus(), m(e);
		}), "primary");
		async function m(n) {
			for (; n.readable && t === n;) {
				r = n.readable.getReader();
				try {
					for (;;) {
						let { value: e, done: t } = await r.read();
						if (t) break;
						for (let t of e) i.push(t);
						i.length > 4e5 && (i = i.slice(-2e5)), o = !0;
					}
				} catch {} finally {
					r.releaseLock();
				}
			}
			t === n && (e.tachyon.toast("The serial device was unplugged."), await h());
		}
		async function h() {
			let e = t;
			e && (t = null, g(), await r?.cancel().catch(() => {}), n?.releaseLock(), n = null, await e.close().catch(() => {}), await e.forget().catch(() => {}));
		}
		function g() {
			p.textContent = t ? "Disconnect" : "Connect", c.disabled = !!t, u.disabled = !t, s.dataset.empty = t ? "Connected. Waiting for data." : "Connect a USB serial device: a console cable, an Arduino, a router, a 3D printer.";
		}
		let _ = en([["text", "Text"], ["hex", "Hex"]], "text", (e) => {
			a = e === "hex", o = !0;
		});
		e.root.append(E("div.app-top", null, E("h1", null, "Serial"), _.el, E("span.spacer"), c, l, O("Clear", () => {
			i = [], o = !0;
		}), O("Save", () => tn(`serial-${rn()}.log`, Uint8Array.from(i))), p), s, u), A(60, e.signal, () => {
			if (!o || !e.visible) return;
			o = !1;
			let t = s.scrollTop + s.clientHeight >= s.scrollHeight - 30, n = Uint8Array.from(i.slice(a ? -8192 : -6e4));
			s.textContent = a ? Array.from({ length: Math.ceil(n.length / 16) }, (e, t) => {
				let r = [...n.subarray(t * 16, t * 16 + 16)];
				return `${r.map((e) => e.toString(16).padStart(2, "0")).join(" ").padEnd(49)}${r.map((e) => e >= 32 && e < 127 ? String.fromCharCode(e) : "·").join("")}`;
			}).join("\n") : new TextDecoder().decode(n).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\r\n?/g, "\n"), t && (s.scrollTop = s.scrollHeight);
		}), e.signal.addEventListener("abort", () => void h()), g();
	}
}, 
// src/tools/setup.ts
cp = {
	ESP32: () => import("./esp32.js"),
	"ESP32-S3": () => import("./esp32s3.js"),
	"ESP32-C3": () => import("./esp32c3.js")
};
async function lp(e) {
	let t = cp[e];
	if (!t) throw Error(`This is an ${e}. The board has to be an ESP32, ESP32-S3 or ESP32-C3.`);
	let n = Uint8Array.from(atob((await t()).default), (e) => e.charCodeAt(0));
	return new Uint8Array(await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
var up = (e) => ({
	id: "board",
	name: "Board",
	group: "Hardware",
	icon: "<rect x=\"4\" y=\"4\" width=\"8\" height=\"8\" rx=\"1.500\"/><path d=\"M6.500 4V2M9.500 4V2M6.500 14v-2M9.500 14v-2M4 6.500H2M4 9.500H2M14 6.500h-2M14 9.500h-2\"/>",
	open(t) {
		let n = E("p"), r = E("p.muted.small"), i = E("i"), a = E("div.mt-meter", { hidden: !0 }, i), o = O("Connect", D(t, () => e.state === "off" ? e.connect() : e.disconnect()), "primary"), s = O("Use a simulated board", D(t, () => e.simulate())), c = O("Set up a board", D(t, async function() {
			if (!navigator.serial) throw Error("This browser cannot use serial ports.");
			await e.disconnect();
			let t = await navigator.serial.requestPort(), { ESPLoader: n, Transport: u } = await import("./lib.js"), d = new u(t);
			o.disabled = s.disabled = c.disabled = !0, a.hidden = !1, r.textContent = "Looking at the board. If this takes long, hold its BOOT button.";
			try {
				let e = new n({
					transport: d,
					baudrate: 460800,
					terminal: {
						clean() {},
						write() {},
						writeLine() {}
					}
				});
				await e.main();
				let t = e.chip.CHIP_NAME, a = await lp(t);
				await e.writeFlash({
					fileArray: [{
						data: a,
						address: 0
					}],
					flashMode: "keep",
					flashFreq: "keep",
					flashSize: "keep",
					eraseAll: !1,
					compress: !0,
					reportProgress: (e, n, a) => {
						i.style.width = `${n / a * 100}%`, r.textContent = `Installing on the ${t}, ${Math.round(n / a * 100)}%`;
					}
				}), await e.after("hard_reset"), r.textContent = `Your ${t} is ready. Press Connect to use it. If it does not answer, unplug it and plug it back in.`;
			} catch (e) {
				throw r.textContent = "", e;
			} finally {
				await d.disconnect().catch(() => {}), await t.forget().catch(() => {}), a.hidden = !0, i.style.width = "0", c.disabled = !1, l();
			}
		}));
		function l() {
			let { state: t } = e;
			n.textContent = t === "on" ? e.simulated ? "Using a simulated board. Its networks and pins are made up." : `${e.chip} connected.` : t === "connecting" ? "Connecting…" : "No board connected.", o.textContent = t === "off" ? "Connect" : "Disconnect", o.disabled = !1, s.disabled = t === "connecting" || t === "on" && e.simulated;
		}
		e.addEventListener("state", l, { signal: t.signal }), t.root.append(E("div.app-top", null, E("h1", null, "Board")), E("div.mt-cards", null, E("div.panel.mt-pad.mt-stack", null, n, E("div.mt-row", null, o, s)), E("div.panel.mt-pad.mt-stack", null, E("b", null, "First time"), E("p.muted", null, "Wi-Fi and Pins use an ESP32 board on a USB cable. Any common ESP32, ESP32-S3 or ESP32-C3 works, and they cost about $5. Setting one up takes about a minute and replaces whatever program is on it now."), E("div.mt-row", null, c), a, r))), l();
	}
}), dp = (e) => (t, n) => E("div.panel.mt-pad.mt-stack.mt-need", null, E("b", null, "This needs a board"), E("p.muted", null, n), E("div.mt-row", null, O("Connect", D(t, () => e.connect()), "primary"), O("Set up a new board", () => t.go("board")), O("Try a simulated one", D(t, () => e.simulate())))), 
// src/tools/usb.ts
em = {
	1: "Audio",
	2: "Serial or modem",
	3: "Keyboard, mouse or controller",
	5: "Physical",
	6: "Camera",
	7: "Printer",
	8: "Storage",
	9: "Hub",
	10: "Serial data",
	11: "Smart card",
	14: "Video",
	224: "Wireless",
	239: "Mixed",
	254: "Firmware update",
	255: "Maker’s own"
}, tm = (e) => e.toString(16).padStart(4, "0"), nm = {
	id: "usb",
	name: "USB",
	group: "Hardware",
	icon: "<path d=\"M8 13V2.5M6 4.5l2-2 2 2M8 10.5 4.5 8.500V6.500M8 9l3.500-2V5\"/><circle cx=\"8\" cy=\"13\" r=\"1.200\"/>",
	open: function(e) {
		let t = E("div.mt-cards.mt-scroll"), n = E("div.panel.mt-pad", null, E("p.muted", null, "Pick a USB device to see what it says about itself: who made it, what it can do, and how it talks. Game controllers, keyboards and other input devices can also show their raw reports live."));
		t.append(n);
		let r = /* @__PURE__ */ new Set(), i = (r, i, a, o, s) => {
			n.remove();
			let c = E("div.panel.mt-pad.mt-stack.swap-in", null, E("div.mt-row", null, E("b", null, r), E("span.muted.mono", null, i), E("span.spacer"), E("button.chip", {
				type: "button",
				onclick: () => e.ask("What is this USB device, and what could I do with it from a browser?", `${r} (${i})
${a.map((e) => e.join(": ")).join("\n")}`)
			}, "Ask AI"), E("button.chip", {
				type: "button",
				onclick: () => {
					s(), c.remove();
				}
			}, "Remove")), E("dl.mt-facts", null, ...a.flatMap(([e, t]) => [E("dt.muted", null, e), E("dd", null, t)])), ...o);
			t.prepend(c);
		}, a = D(e, async () => {
			if (!navigator.usb) throw Error("This browser cannot use USB devices.");
			let e = await navigator.usb.requestDevice({ filters: [] });
			r.add(e);
			let t = [
				["Maker", e.manufacturerName ?? "not given"],
				["Serial number", e.serialNumber ?? "not given"],
				["USB version", `${e.usbVersionMajor}.${e.usbVersionMinor}`],
				["Device version", `${e.deviceVersionMajor}.${e.deviceVersionMinor}`],
				["Kind", em[e.deviceClass] ?? "Set by each part"]
			];
			for (let n of e.configurations) for (let e of n.interfaces) {
				let n = e.alternates[0];
				t.push([`Part ${e.interfaceNumber}`, `${em[n.interfaceClass] ?? `Class ${n.interfaceClass}`}${n.interfaceName ? ` “${n.interfaceName}”` : ""}. ${n.endpoints.map((e) => `${e.type} ${e.direction} ${e.endpointNumber} (${e.packetSize} bytes)`).join(", ") || "No data channels"}`]);
			}
			i(e.productName || "USB device", `${tm(e.vendorId)}:${tm(e.productId)}`, t, [], () => {
				r.delete(e), e.forget();
			});
		}), o = D(e, async () => {
			if (!navigator.hid) throw Error("This browser cannot use input devices this way.");
			let [e] = await navigator.hid.requestDevice({ filters: [] });
			if (!e) return;
			r.add(e), e.opened || await e.open();
			let t = E("div.mono.mt-code", null, "Press something on the device."), n = [];
			e.oninputreport = (e) => {
				let r = [...new Uint8Array(e.data.buffer)];
				t.replaceChildren(`${e.reportId.toString(16).padStart(2, "0")}: `, ...r.flatMap((e, t) => [E("span", { className: e === n[t] ? "" : "on" }, e.toString(16).padStart(2, "0")), " "])), n = r;
			}, i(e.productName || "Input device", `${tm(e.vendorId)}:${tm(e.productId)}`, e.collections.map((e, t) => [`Part ${t}`, `Usage ${tm(e.usagePage ?? 0)}:${tm(e.usage ?? 0)}, ${e.inputReports?.length ?? 0} in, ${e.outputReports?.length ?? 0} out, ${e.featureReports?.length ?? 0} settings`]), [t], () => {
				r.delete(e), e.close().then(() => e.forget());
			});
		});
		e.root.append(E("div.app-top", null, E("h1", null, "USB"), E("span.spacer"), O("Input device", o), O("USB device", a, "primary")), t), e.signal.addEventListener("abort", () => r.forEach((e) => void e.forget()));
	}
}, 
// src/tools/wifi.ts
rm = (e, t, n) => ({
	id: "wifi",
	name: "Wi-Fi",
	group: "Signals",
	icon: "<path d=\"M2 6.2a8.6 8.6 0 0 1 12 0M4.1 8.6a5.6 5.6 0 0 1 7.8 0M6.2 11a2.6 2.6 0 0 1 3.6 0M8 13.2v.1\"/>",
	open(r) {
		let i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Float32Array(14), o = /* @__PURE__ */ new Float32Array(14), s = !1, c = !0, l = !1, u = 1, d = 0, f = 0, p = 0, m = !1, h = new cn([
			{
				label: "Network",
				get: (e) => e.ssid || "Hidden network"
			},
			{
				label: "Signal",
				width: 76,
				get: (e) => function(e) {
					let t = Math.max(1, Math.min(5, Math.round((e + 95) / 11)));
					return E("span.mt-bars", { title: `${e} dBm` }, ...Array.from({ length: 5 }, (e, n) => E("i", { className: n < t ? "on" : "" })));
				}(e.rssi)
			},
			{
				label: "Channel",
				width: 80,
				right: !0,
				get: (e) => String(e.channel ?? "?")
			},
			{
				label: "Security",
				width: 108,
				get: (e) => e.security
			},
			{
				label: "Devices",
				width: 80,
				right: !0,
				extra: !0,
				get: (e) => e.clients.size ? String(e.clients.size) : ""
			},
			{
				label: "Address",
				width: 160,
				mono: !0,
				extra: !0,
				get: (e) => e.bssid
			}
		], {
			key: (e) => e.bssid,
			empty: "Scan for a quick look at what is nearby, or listen to see everything on the air."
		}), g = O("Scan", D(r, async () => {
			i.clear(), re(), await e.send("wifi scan"), l = !0, s = !1, b();
		})), _ = O("Listen", D(r, async () => {
			s || (t.paused = !1), await e.send(s ? "wifi stop" : `wifi start ${c ? 0 : u}`);
		}), "primary"), v = E("select.field", { title: "Channel" }, E("option", { value: "0" }, "All channels"), ...Array.from({ length: 13 }, (e, t) => E("option", { value: String(t + 1) }, `Channel ${t + 1}`)));
		v.onchange = D(r, async () => {
			c = v.value === "0", u = Number(v.value) || 1, s && await e.send(`wifi start ${v.value}`);
		});
		let y = E("span.muted.small"), ee = E("canvas.mt-channels"), te = E("div.mt-body", null, E("div.panel", null, ee), h.el), ne = n(r, "A browser can only see the network it is on. An ESP32 board, which costs about $5, lets it scan and listen to all the Wi-Fi around you.");
		r.root.append(E("div.app-top", null, E("h1", null, "Wi-Fi"), y, E("span.spacer"), v, O("See packets", () => r.go("packets")), g, _), ne, te);
		function b() {
			let t = e.state === "on";
			ne.hidden = t, te.hidden = !t;
			for (let e of [
				g,
				_,
				v
			]) e.disabled = !t || l;
			_.textContent = s ? "Stop" : "Listen", y.textContent = (t && e.simulated ? "Simulated. " : "") + (l ? "Scanning…" : s ? `${d} packets a second${p ? `, ${p.toLocaleString()} missed` : ""}` : i.size ? `${i.size} networks` : "");
		}
		function re() {
			h.set([...i.values()].sort((e, t) => t.rssi - e.rssi || e.bssid.localeCompare(t.bssid)));
		}
		let x = (e) => {
			let t = i.get(e);
			return t || i.set(e, t = {
				bssid: e,
				ssid: "",
				rssi: -100,
				security: "",
				frames: 0,
				clients: /* @__PURE__ */ new Set(),
				last: 0
			}), t;
		};
		e.addEventListener("state", () => {
			e.state !== "on" && (s = l = !1), b();
		}, { signal: r.signal }), e.onMessage((e) => {
			if (e.type === "json") {
				let t = e.json;
				t.network ? (Object.assign(x(t.network.bssid), t.network), m = !0) : t.scanned === void 0 ? t.sniffing === void 0 ? t.dropped === void 0 ? t.error && (l = !1, r.tachyon.toast(t.error), b()) : (p = t.dropped, u = t.channel) : (s = t.sniffing, p = 0, b()) : (l = !1, b());
				return;
			}
			f++, e.channel < 14 && a[e.channel]++, t.add({
				time: Date.now(),
				link: 105,
				data: e.data,
				length: e.length,
				rssi: e.rssi,
				channel: e.channel
			});
			let n = e.data[0] >> 2 & 3;
			if (n === 0) {
				let t = na(e.data);
				if (!t || e.data[0] >> 4 == 4) return;
				let n = x(t.bssid);
				n.ssid = t.ssid || n.ssid, n.channel = t.channel ?? e.channel, n.security = t.security, n.rssi = e.rssi, n.frames++;
			} else if (n === 2 && e.data.length >= 22) {
				let t = (t) => [...e.data.subarray(t, t + 6)].map((e) => e.toString(16).padStart(2, "0")).join(":"), n = e.data[1] & 3;
				if (n !== 1 && n !== 2) return;
				let r = n === 1 ? [4, 10] : [10, 4], a = i.get(t(r[0]));
				a && !(e.data[r[1]] & 1) && a.clients.add(t(r[1]));
			}
			m = !0;
		}, r.signal), A(500, r.signal, () => {
			m && (m = !1, re());
		}), A(1e3, r.signal, () => {
			d = f, f = 0;
			for (let e = 1; e < 14; e++) o[e] = a[e] || o[e] * .85, a[e] = 0;
			s && b();
		});
		let S = /* @__PURE__ */ new Float32Array(14);
		an(r, () => {
			let { g: e, w: t, h: n } = on(ee), r = Math.max(10, ...o), i = t / 13;
			e.fillStyle = sn().ink, e.font = "11px ui-monospace, Menlo, Consolas, monospace", e.textAlign = "center";
			for (let t = 1; t <= 13; t++) {
				S[t] += (o[t] - S[t]) * .12;
				let a = i * (t - 1), c = Math.max(2, S[t] / r * (n - 44)), l = s && t === u;
				e.globalAlpha = l ? 1 : .35, e.beginPath(), e.roundRect(a + i * .18, n - 26 - c, i * .64, c, Math.min(5, c / 2)), e.fill(), e.globalAlpha = l ? 1 : .6, e.fillText(String(t), a + i / 2, n - 9);
			}
			e.globalAlpha = 1;
		}), b();
	}
});
function im(e, t, n = {}) {
	document.querySelector("style[data-multitool]") || document.head.append(E("style", { "data-multitool": !0 }, T));
	let r = new AbortController();
	{
		let e = r.signal;
		navigator.locks?.request("multitool-devices", { ifAvailable: !0 }, async (t) => {
			if (!t) return;
			let n = await Promise.all([
				navigator.usb?.getDevices(),
				navigator.serial?.getPorts(),
				navigator.hid?.getDevices()
			].map((e) => e?.catch(() => []) ?? []));
			await Promise.all(n.flat().map((e) => e.forget().catch(() => {}))), await new Promise((t) => e.aborted ? t() : e.addEventListener("abort", () => t()));
		});
	}
	let s = new ot(), c = new lt(), l = dp(s), u = function() {
		let e = () => {};
		return {
			id: "ai",
			name: "Ask AI",
			group: "Help",
			icon: la.sparkle,
			ask: (t, n) => e(t, n),
			open(t) {
				let { api: n } = t.tachyon, r = [], s = null, c = null, l = E("div.ai-thread"), u = E("div.ai-scroll", null, l), d = E("textarea.ai-input", {
					placeholder: "Ask about radio, networks or hardware",
					rows: 1
				}), f = E("button.ai-send", {
					type: "button",
					title: "Send",
					onclick: () => s ? s.abort() : void h(d.value)
				}, es(la.arrow)), p = E("div.mt-body", null, u, E("div.ai-composer", null, E("div.ai-box", null, d, f)));
				d.oninput = () => {
					d.style.height = "auto", d.style.height = `${d.scrollHeight}px`;
				}, d.onkeydown = (e) => {
					e.key === "Enter" && !e.shiftKey && (e.preventDefault(), s || h(d.value));
				};
				let m = E("div.ai-welcome", null, E("h2", null, "Ask about what you find"), E("p", null, "Radio, Wi-Fi, packets, wiring and code."), E("div.ai-suggest", null, ...un.map((e) => E("button.chip", {
					type: "button",
					onclick: () => void h(e)
				}, e))));
				l.append(m);
				async function h(e, o = "") {
					if (!(e = e.trim())) return;
					s?.abort();
					let c = s = new AbortController();
					d.value = "", d.style.height = "auto", m.remove(), r.push({
						role: "user",
						content: o ? `${e}

${o}` : e
					});
					let p = i("", (e) => t.tachyon.open(e)), h = E("div.ai-msg.assistant.streaming", null, E("div.ai-mark", null, ou(18)), E("div.ai-answer", null, p));
					l.append(E("div.ai-msg.user", null, E("div.ai-user", null, e, o && E("details.mt-about", null, E("summary", null, "What was sent with it"), E("div.mono.small", null, o)))), h), u.scrollTop = u.scrollHeight, f.title = "Stop";
					let g = "";
					try {
						g = await n.stream("chat", r, {
							context: ln,
							signal: c.signal,
							onText: (e) => {
								let t = u.scrollTop + u.clientHeight > u.scrollHeight - 80;
								a(p, g = e), t && (u.scrollTop = u.scrollHeight);
							}
						});
					} catch (e) {
						c.signal.aborted ? g || p.append(E("p.muted", null, "Stopped.")) : p.append(E("p.muted", null, ut(e)));
					}
					g ? r.push({
						role: "assistant",
						content: g
					}) : r.pop(), h.classList.remove("streaming"), s === c && (s = null, f.title = "Send");
				}
				let g = E("div.mt-body");
				t.root.append(E("div.app-top", null, E("h1", null, "Ask AI")), g);
				let _ = () => {
					if (n.signedIn) {
						if (p.isConnected || g.replaceChildren(p), c) {
							let [e, t] = c;
							c = null, h(e, t);
						}
					} else g.replaceChildren(n.ready ? o(n, {
						title: "Ask AI",
						text: "Sign in to Tachyon to use the assistant.",
						toast: t.tachyon.toast
					}) : E("div.panel.mt-pad", null, E("p.muted", null, "Tachyon’s server is not set up here. Add one in Settings, under Connection.")));
				};
				e = (e, t) => {
					n.signedIn ? h(e, t) : c = [e, t];
				}, t.signal.addEventListener("abort", n.onChange(_)), t.signal.addEventListener("abort", () => s?.abort()), _();
			}
		};
	}(), d = [
		op,
		rm(s, c, l),
		nr,
		oa(c),
		P,
		ca(s, l),
		sp,
		nm,
		up(s),
		u
	], f = /* @__PURE__ */ new Map(), p = E("div.main"), m = E("span.mt-dot"), h = /* @__PURE__ */ new Map(), g = E("div.side-list"), _ = "";
	for (let e of d) {
		e.group !== _ && g.append(E("div.side-label", null, _ = e.group));
		let t = E("button.side-item", {
			type: "button",
			onclick: () => y(e.id)
		}, es(e.icon), e.name, e.id === "board" && m);
		h.set(e.id, t), g.append(t);
	}
	e.append(E("div.app.multitool", null, E("aside.side", null, E("div.side-head", null, "Multitool"), g), p));
	let v = "";
	function y(e) {
		let n = d.find((t) => t.id === e) ?? d[0];
		if (v !== n.id) {
			if (v = n.id, h.forEach((e, t) => e.classList.toggle("on", t === n.id)), f.forEach((e, t) => {
				e.hidden = t !== n.id;
			}), !f.has(n.id)) {
				let e = E("div.mt-pane.swap-in");
				f.set(n.id, e), p.append(e);
				let i = {
					tachyon: t,
					root: e,
					signal: r.signal,
					go: y,
					get visible() {
						return v === n.id && t.active && !document.hidden;
					},
					ask: (e, t) => {
						y("ai"), u.ask(e, t);
					}
				};
				try {
					n.open(i);
				} catch (t) {
					console.error(t), e.replaceChildren(E("div.panel.mt-pad", null, ut(t)));
				}
			}
			t.setTitle(`${n.name} · Multitool`), t.setPath(n.id);
		}
	}
	return s.addEventListener("state", () => {
		m.className = `mt-dot ${s.state}`, m.title = s.simulated ? "Simulated board" : s.chip;
	}, { signal: r.signal }), y(n.path?.[0] || "radio"), {
		navigate: (e) => y(e.path?.[0] || v),
		destroy() {
			r.abort(), s.disconnect();
		}
	};
}
export { im as mount };
