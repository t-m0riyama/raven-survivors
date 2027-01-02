// Sound effects, music and their volume.
// Decode once after a user gesture. Keep effects on a separate, limited bus.
const samples = {},
  voices = new Set(),
  recent = new Map();
let bus, effectsGain; // audio itself is declared beside save in game.html
function unlockSound() {
  if (!save.sound || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    bus = audio.createDynamicsCompressor();
    bus.threshold.value = -14;
    bus.ratio.value = 5;
    effectsGain = audio.createGain();
    bus.connect(effectsGain).connect(audio.destination);
    applyVolume();
    for (const [key, url] of Object.entries("SOUND_DATA")) {
      const raw = atob(url.split(",")[1]);
      const bytes = Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
      audio
        .decodeAudioData(bytes.buffer)
        .then((buf) => (samples[key] = buf))
        .catch(console.warn);
    }
  }
  wakeAudio();
}
// iOS reports "interrupted" after a call, besides the usual "suspended".
function wakeAudio() {
  if (audio && audio.state !== "running") audio.resume().catch(() => {});
}
function applyVolume() {
  // Keep the music out of the AudioContext: routed through it, iOS Safari
  // never restarts the music after the app has been in the background.
  music.volume = 0.32 * volumeSteps[save.settings.bgm];
  if (audio) effectsGain.gain.value = volumeSteps[save.settings.sfx];
}
document.addEventListener("pointerdown", unlockSound, { passive: true });
function cue(
  key,
  volume = 0.3,
  rate = 1,
  delay = 0,
  group = key,
  gap = 0.11,
) {
  if (!save.sound || !samples[key] || voices.size >= 16) return;
  const now = audio.currentTime;
  if (now - (recent.get(group) ?? -1) < gap) return;
  recent.set(group, now);
  const src = audio.createBufferSource(),
    gain = audio.createGain();
  src.buffer = samples[key];
  src.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
  gain.gain.value = volume;
  src.connect(gain).connect(bus);
  voices.add(src);
  src.onended = () => voices.delete(src);
  src.start(now + delay);
}
function silence() {
  for (const src of voices) src.stop();
  voices.clear();
  recent.clear();
}
function weaponSound() {
  if (id === HERO.RAVEN) {
    cue("tide", 0.34, awake ? 1.02 : 1.65);
    cue("steel", 0.115, 1.14, 0.055);
  } else if (id === HERO.WOLF) {
    cue("steel", 0.16, 1.54);
    cue("tide", 0.15, 2.15);
    if (awake) cue("thunder", 0.23, 1.36, 0.035, "bolt", 0.65);
  } else {
    cue("tide", 0.32, 0.72);
    cue("thunder", 0.28, 0.82, 0.07, "flame", 0.6);
  }
}
const music = new Audio("BATTLE_MUSIC");
music.loop = true;
music.volume = 0.32;
function syncMusic() {
  const playing = mode === "run" && save.sound;
  if (playing) wakeAudio();
  if (playing && save.settings.bgm) music.play().catch(() => {});
  else music.pause();
}
function syncSoundButton() {
  const button = $("#sound");
  button.textContent = save.sound ? "音ON" : "音OFF";
  button.setAttribute("aria-pressed", String(save.sound));
}
