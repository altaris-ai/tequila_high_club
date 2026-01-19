export type HapticStyle = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

const vibrationPatterns: Record<HapticStyle, number | number[]> = {
  light: 10,
  medium: 20,
  heavy: 30,
  success: [10, 50, 20],
  warning: [20, 30, 20],
  error: [30, 50, 30, 50, 30],
};

export function hapticFeedback(style: HapticStyle = 'light'): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(vibrationPatterns[style]);
    } catch (e) {
      // Silently fail if vibration not supported
    }
  }
}

export function hapticImpact(): void {
  hapticFeedback('medium');
}

export function hapticSuccess(): void {
  hapticFeedback('success');
}

export function hapticError(): void {
  hapticFeedback('error');
}
