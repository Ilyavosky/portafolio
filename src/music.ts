import theme from "./media/theme.mp3";
import { $$ } from "./util";

const LOOP_START = 0.5;
const LOOP_LENGTH = 3603064 / 44100;
const VOLUME = 0.22;
const FADE = 0.6;

export function initMusic() {
  const toggles = $$<HTMLButtonElement>("[data-music]");
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  let loading: Promise<void> | undefined;
  let wanted = false;

  const show = () => toggles.forEach((toggle) => toggle.setAttribute("aria-pressed", String(wanted)));

  const load = async (audio: AudioContext, gain: GainNode) => {
    const response = await fetch(theme);
    if (!response.ok) throw new Error(`theme ${response.status}`);
    const source = audio.createBufferSource();
    source.buffer = await audio.decodeAudioData(await response.arrayBuffer());
    source.loop = true;
    source.loopStart = LOOP_START;
    source.loopEnd = LOOP_START + LOOP_LENGTH;
    source.connect(gain);
    source.start();
  };

  const fade = (level: number) => {
    if (!context || !output) return;
    output.gain.cancelScheduledValues(context.currentTime);
    output.gain.setTargetAtTime(level, context.currentTime, FADE / 3);
  };

  const start = async () => {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = 0;
      output.connect(context.destination);
    }
    void context.resume();
    try {
      loading ??= load(context, output!);
      await loading;
      if (wanted) fade(VOLUME);
    } catch {
      loading = undefined;
      wanted = false;
      show();
    }
  };

  const stop = () => {
    fade(0);
    setTimeout(() => {
      if (!wanted) void context?.suspend();
    }, FADE * 1500);
  };

  toggles.forEach((toggle) =>
    toggle.addEventListener("click", () => {
      wanted = !wanted;
      show();
      if (wanted) void start();
      else stop();
    }),
  );

  document.addEventListener("visibilitychange", () => {
    if (!context || !wanted) return;
    if (document.hidden) void context.suspend();
    else void context.resume();
  });
}
