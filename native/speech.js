// native/speech.js — iPhone/iPad app only (added to the page by scripts/build-www.mjs).
// Apps can't use the browser's speech recognition, so this gives Story Maker's 🎤 Talk
// button the same window.SpeechRecognition it uses on the web, backed by Apple's speech
// recognition through @capacitor-community/speech-recognition.
(function () {
  if (window.SpeechRecognition || window.webkitSpeechRecognition) return;
  const plugin = () => {
    for (const k of Object.keys(window)) {
      if (/^capacitor/i.test(k) && window[k] && window[k].SpeechRecognition) return window[k].SpeechRecognition;
    }
    return null;
  };
  if (!plugin()) return;

  const QUIET_MS = 1600; // stop after this long with no new words, like the browser does
  const MAX_MS = 15000;

  class NativeSpeech {
    constructor() { this.lang = 'en-US'; this.interimResults = true; this.continuous = false; this.maxAlternatives = 1; this._live = false; }
    _emit(name, data) { const f = this['on' + name]; if (typeof f === 'function') { try { f(data || {}); } catch (e) { console.error(e); } } }
    _results(text, isFinal) {
      const alt = { transcript: text, confidence: 1 };
      const result = Object.assign([alt], { isFinal });
      return { resultIndex: 0, results: [result] };
    }
    async start() {
      const SR = plugin();
      this._live = true; this._text = '';
      try {
        const ok = await SR.available();
        if (!ok || ok.available === false) throw new Error('service-not-allowed');
        let perm = await SR.checkPermissions();
        if (perm.speechRecognition !== 'granted') perm = await SR.requestPermissions();
        if (perm.speechRecognition !== 'granted') throw new Error('not-allowed');
        this._sub = await SR.addListener('partialResults', d => {
          const t = (d.matches && d.matches[0]) || '';
          if (!this._live || !t) return;
          this._text = t;
          this._emit('result', this._results(t, false));
          this._arm();
        });
        this._arm(4000); // a little longer to start talking
        this._max = setTimeout(() => this.stop(), MAX_MS);
        await SR.start({ language: this.lang, maxResults: 1, partialResults: true, popup: false });
      } catch (e) {
        const msg = String(e && (e.message || e));
        this._emit('error', { error: /not-allowed|denied|permission/i.test(msg) ? 'not-allowed' : /service/i.test(msg) ? 'service-not-allowed' : 'network' });
        this._finish(false);
      }
    }
    _arm(ms) { clearTimeout(this._quiet); this._quiet = setTimeout(() => this.stop(), ms || QUIET_MS); }
    stop() { this._finish(true); }
    abort() { this._finish(false); }
    async _finish(keep) {
      if (!this._live) return;
      this._live = false;
      clearTimeout(this._quiet); clearTimeout(this._max);
      const SR = plugin();
      try { await SR.stop(); } catch (e) { /* already stopped */ }
      try { if (this._sub) await this._sub.remove(); } catch (e) { /* ignore */ }
      if (keep && this._text) this._emit('result', this._results(this._text, true));
      else if (keep && !this._text) this._emit('error', { error: 'no-speech' });
      this._emit('end');
    }
  }
  window.SpeechRecognition = NativeSpeech;
})();
