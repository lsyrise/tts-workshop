/*
 * 安卓原生 TTS 垫片
 * 目的：不改游戏逻辑，在 Android WebView 里把 window.speechSynthesis
 * 接到 @capacitor-community/text-to-speech 上。
 *
 * 桌面浏览器：完全不介入，继续使用系统 speechSynthesis。
 * 安卓 APK：speechSynthesis / SpeechSynthesisUtterance 由本文件提供。
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

function installAndroidTTS() {
  const nativeVoices = [];
  let seq = 0;
  let voicesReady = false;

  window.SpeechSynthesisUtterance = class SpeechSynthesisUtterance {
    constructor(text = '') {
      this.text = text;
      this.lang = 'en-US';
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    }
  };

  function waitForTTS(ms = 4000) {
    const start = Date.now();
    return new Promise((resolve, reject) => {
      const tick = async () => {
        try {
          const { voices } = await TextToSpeech.getSupportedVoices();
          if (voices && voices.length) {
            resolve(voices);
            return;
          }
        } catch (e) {
          // 还在初始化，继续等
        }
        if (Date.now() - start > ms) {
          reject(new Error('TTS not ready'));
          return;
        }
        setTimeout(tick, 120);
      };
      tick();
    });
  }

  async function loadVoices() {
    try {
      const list = await waitForTTS();
      nativeVoices.length = 0;
      list.forEach((v, i) => {
        nativeVoices.push({
          name: v.name || ('Voice ' + i),
          lang: v.lang || 'en-US',
          voiceURI: v.voiceURI || v.name || String(i),
          localService: v.localService !== false,
          default: !!v.default,
          _index: i
        });
      });
      voicesReady = true;
      if (typeof window.speechSynthesis.onvoiceschanged === 'function') {
        window.speechSynthesis.onvoiceschanged();
      }
    } catch (e) {
      // 设备还没装英语 TTS 语音包时，保持空列表，游戏会自动降级
    }
  }

  window.speechSynthesis = {
    onvoiceschanged: null,
    getVoices() {
      return nativeVoices.slice();
    },
    cancel() {
      seq++;
      TextToSpeech.stop().catch(() => {});
    },
    speak(utterance) {
      const mySeq = ++seq;
      const finish = (fn) => {
        if (mySeq === seq && typeof fn === 'function') {
          try { fn(); } catch (e) {}
        }
      };

      const voiceIndex = utterance.voice && utterance.voice._index != null
        ? utterance.voice._index
        : -1;
      const lang = utterance.lang || (utterance.voice && utterance.voice.lang) || 'en-US';
      const options = {
        text: utterance.text,
        lang,
        rate: utterance.rate == null ? 1 : utterance.rate,
        pitch: utterance.pitch == null ? 1 : utterance.pitch,
        volume: utterance.volume == null ? 1 : utterance.volume,
        voice: voiceIndex,
        queueStrategy: 0
      };

      finish(utterance.onstart);
      TextToSpeech.speak(options)
        .then(() => finish(utterance.onend))
        .catch(() => finish(utterance.onerror));
    },
    pending: false,
    speaking: false
  };

  loadVoices();
  // 语音包可能在用户打开系统 TTS 设置后才装好，定时补刷一次
  if (!voicesReady) setTimeout(loadVoices, 2500);
}

if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
  installAndroidTTS();
}
