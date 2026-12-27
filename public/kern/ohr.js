// How the AI hears: the sound of the computer (where the conversation with Claude runs) moves its mouth, the microphone shows that the visitor speaks.
// Only loudness is measured, here in the room; nothing is recorded, stored or sent anywhere.
export function baueOhr(funken) {
  const o = { rede: 0, hoert: 0, gekoppelt: false, mikro: false, meldung: '' };
  let ac = null,
    ton = null,
    mik = null,
    dauer = 0,
    redeZeit = 0;
  const zMik = [0, 0.01];
  const messer = (strom) => {
    ac ??= new AudioContext();
    const q = ac.createMediaStreamSource(strom),
      hoch = ac.createBiquadFilter(),
      tief = ac.createBiquadFilter(),
      a = ac.createAnalyser();
    hoch.type = 'highpass';
    hoch.frequency.value = 180;
    tief.type = 'lowpass';
    tief.frequency.value = 3400;
    a.fftSize = 1024;
    q.connect(hoch).connect(tief).connect(a);
    const d = new Float32Array(1024);
    return () => {
      a.getFloatTimeDomainData(d);
      let s = 0;
      for (const x of d) s += x * x;
      return Math.sqrt(s / 1024);
    };
  };
  return Object.assign(o, {
    // `restrictOwnAudio` keeps the room's own music out of the measurement where the browser knows it
    async koppleTon() {
      try {
        const s = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 1, width: 320 },
          audio: {
            suppressLocalAudioPlayback: false,
            restrictOwnAudio: true,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          systemAudio: 'include',
          selfBrowserSurface: 'exclude',
          monitorTypeSurfaces: 'include',
        });
        if (!s.getAudioTracks().length) {
          s.getTracks().forEach((t) => t.stop());
          o.meldung = 'Ohne Ton geteilt. Bitte noch einmal und den Schalter für den Systemton anmachen.';
          return false;
        }
        const spur = s.getAudioTracks()[0];
        ton = messer(new MediaStream([spur]));
        o.gekoppelt = true;
        o.eigenRaus = spur.getSettings?.().restrictOwnAudio === true;
        o.meldung = '';
        spur.addEventListener('ended', () => {
          ton = null;
          o.gekoppelt = false;
        });
        return true;
      } catch (e) {
        o.meldung = e.name === 'NotAllowedError' ? 'Teilen abgebrochen.' : 'Der Ton ließ sich nicht verbinden.';
        return false;
      }
    },
    async koppleMikro() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        mik = messer(s);
        o.mikro = true;
        return true;
      } catch {
        return false;
      }
    },
    probe(f) {
      ton = f;
      o.gekoppelt = !!f;
    }, // for tests: any function that returns a loudness
    bild(dt) {
      const laut = ton ? ton() : 0;
      o.rede = funken.atem(laut, dt);
      if (o.rede > 0.12) {
        redeZeit = 0.8;
        dauer += dt;
      } else {
        redeZeit -= dt;
        if (redeZeit < -4) dauer = 0;
      }
      o.eifer = Math.min(1, 0.3 + dauer * 0.05 + o.rede * 0.3);
      let h = 0;
      if (mik) {
        const m = mik();
        zMik[1] += (m - zMik[1]) * Math.min(1, dt * (m < zMik[1] ? 1.5 : 0.08));
        o.laut = m > zMik[1] * 2.2 + 0.008 && redeZeit < 0;
        if (o.laut) zMik[0] = 1.1;
      }
      zMik[0] -= dt;
      h = zMik[0] > 0 ? 1 : 0;
      o.hoert += (h - o.hoert) * (1 - Math.exp(-dt * (h ? 5 : 1.6)));
    },
  });
}
