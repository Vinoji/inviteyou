/** Pauses the music while the visitor is in another app or tab, and picks it
 * up again when they come back. Returns the clean-up. */
export function pauseInBackground(music: () => HTMLAudioElement | null): () => void {
  let wasPlaying = false;
  const onVisibility = () => {
    const audio = music();
    if (!audio) return;
    if (document.hidden) {
      wasPlaying = !audio.paused;
      audio.pause();
    } else if (wasPlaying) {
      audio.play().catch(() => {});
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  return () => document.removeEventListener("visibilitychange", onVisibility);
}
