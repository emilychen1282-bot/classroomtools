import confetti from 'canvas-confetti';

/**
 * Fires celebration confetti for picked students or group generation.
 */
export function fireWinnerConfetti() {
  try {
    // School celebration colors
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

    // Left cannon
    confetti({
      particleCount: 60,
      angle: 60,
      spread: 65,
      origin: { x: 0.1, y: 0.7 },
      colors,
    });

    // Right cannon
    confetti({
      particleCount: 60,
      angle: 120,
      spread: 65,
      origin: { x: 0.9, y: 0.7 },
      colors,
    });

    // Center starburst
    setTimeout(() => {
      confetti({
        particleCount: 50,
        spread: 100,
        origin: { x: 0.5, y: 0.5 },
        colors,
      });
    }, 200);
  } catch {
    // Graceful fallback if canvas is restricted
  }
}

export function fireGroupingConfetti() {
  try {
    confetti({
      particleCount: 45,
      spread: 70,
      origin: { x: 0.5, y: 0.6 },
      colors: ['#6366f1', '#14b8a6', '#f97316', '#e11d48'],
    });
  } catch {
    // Fallback
  }
}
