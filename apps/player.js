// Tachyon's own YouTube player: a <video> fed by the streams the app server finds, fetched through the
// relay. None of YouTube's player or page scripts run.

import { el } from '../ui.js';
import { empty, spinner, swap } from './common.js';

let library = null;
const loadHls = () =>
  (library ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('../vendor/hls.min.js', import.meta.url).href;
    s.onload = () => resolve(window.Hls);
    s.onerror = () => ((library = null), reject(new Error('Could not load the player')));
    document.head.append(s);
  }));

/** Put a stream on a media element. Returns { hls, destroy }. */
export async function attachStream(media, ctx, playlist) {
  const Hls = await loadHls();
  const native = (u) => ctx.proxy.decode(u) || u;
  const hls = new Hls({
    // Every playlist and segment goes through the relay.
    xhrSetup: (xhr, url) => xhr.open('GET', ctx.proxy.encode(native(url)), true),
    capLevelToPlayerSize: true,
    maxBufferLength: 30,
    backBufferLength: 60,
  });
  // H.264 plays in hardware on nearly everything (school laptops included); the rest often doesn't.
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    if (!hls.levels.some((l) => l.videoCodec?.startsWith('avc'))) return;
    for (let i = hls.levels.length - 1; i >= 0; i--) if (!hls.levels[i].videoCodec?.startsWith('avc')) hls.removeLevel(i);
  });
  let recovered = 0;
  hls.on(Hls.Events.ERROR, (_, e) => {
    if (!e.fatal) return;
    if (recovered++ < 4) {
      if (e.type === Hls.ErrorTypes.NETWORK_ERROR) return hls.startLoad();
      if (e.type === Hls.ErrorTypes.MEDIA_ERROR) return hls.recoverMediaError();
    }
    media.dispatchEvent(new CustomEvent('streamfail', { detail: e.details }));
  });
  hls.loadSource(playlist);
  hls.attachMedia(media);
  return { hls, Hls, destroy: () => hls.destroy() };
}

/** The player for one video, in `stage`. `short` loops and fills a tall frame. */
export function createPlayer(stage, ctx, id, { short = false, autoplay = true, onMeta } = {}) {
  const video = el('video', { class: 'yt-video', playsinline: true });
  video.controls = true;
  video.loop = short;
  video.volume = +(localStorage.getItem('tachyon:volume') ?? 1);
  video.addEventListener('volumechange', () => localStorage.setItem('tachyon:volume', video.volume));
  let stream = null;
  let gone = false;
  const abort = new AbortController();
  swap(stage, el('div', { class: 'app-loading' }, spinner()));

  const play = () => autoplay && video.play().catch(() => {});
  const fail = (message) => {
    stream?.destroy();
    stream = null;
    swap(stage, empty('This video did not load', message), el('button', { class: 'button yt-retry', onclick: () => start() }, 'Try again'));
  };

  async function start() {
    swap(stage, el('div', { class: 'app-loading' }, spinner()));
    try {
      const v = await ctx.api.get(`/api/yt/play/${id}`, { signal: abort.signal });
      if (gone) return;
      onMeta?.(v);
      const bar = el('div', { class: 'yt-bar' });
      swap(stage, video, bar);
      video.replaceChildren(
        ...v.captions.map((c) => el('track', { kind: 'subtitles', label: c.name, srclang: c.lang, src: ctx.proxy.encode(c.url) })),
      );
      if (v.hls) {
        stream = await attachStream(video, ctx, v.hls);
        if (gone) return stream.destroy();
        const { hls, Hls } = stream;
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          const quality = el('select', { title: 'Quality', onchange: () => (hls.currentLevel = +quality.value) }, el('option', { value: -1 }, 'Auto'), // One entry per name: where two levels share it, the better one.
            ...[...new Map(hls.levels.map((l, i) => [`${l.height}p${l.frameRate > 35 ? Math.round(l.frameRate) : ''}`, i]))].reverse().map(([name, i]) => el('option', { value: i }, name)));
          bar.append(quality);
          if (v.live) bar.prepend(el('button', { class: 'yt-golive', title: 'Skip to live', onclick: () => ((video.currentTime = hls.liveSyncPosition ?? video.currentTime), play()) }, 'LIVE'));
          play();
        });
        // One file at one quality, if the playlist stops working.
        video.addEventListener('streamfail', (e) => (v.file ? (stream.destroy(), (stream = null), (video.src = ctx.proxy.encode(v.file)), bar.replaceChildren(), play()) : fail(e.detail)));
      } else if (v.file) {
        video.src = ctx.proxy.encode(v.file);
        play();
      } else fail('No playable stream was found.');
    } catch (e) {
      if (e.name !== 'AbortError' && !gone) fail(e.message);
    }
  }
  start();

  return {
    video,
    destroy() {
      gone = true;
      abort.abort();
      stream?.destroy();
      video.pause();
      video.removeAttribute('src');
      video.load();
    },
  };
}
