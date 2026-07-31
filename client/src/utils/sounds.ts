export type SoundName = 'turnStart' | 'cardFlip' | 'accusation' | 'roleReveal' | 'timerWarning';

/**
 * Sound effects aren't wired to real audio yet. Every key-action call site in the app
 * already calls playSound(...) at the right moment — drop in real playback here
 * (e.g. new Audio('/sounds/turn-start.mp3').play()) once asset files are added.
 */
export function playSound(_name: SoundName): void {}
