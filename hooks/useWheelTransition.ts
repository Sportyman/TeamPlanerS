import { useEffect, useState } from 'react';
import { StationSwitchDirection } from './useMarinaWeather';

interface WheelTransitionState<T> {
  active: T;
  prev: T | null;
  dir: StationSwitchDirection;
  seq: number;
}

export const useWheelTransition = <T,>(
  value: T,
  direction: StationSwitchDirection,
  durationMs = 440
) => {
  const [roll, setRoll] = useState<WheelTransitionState<T>>({
    active: value,
    prev: null,
    dir: null,
    seq: 0,
  });

  if (value !== roll.active) {
    setRoll({
      active: value,
      prev: roll.active,
      dir: direction,
      seq: roll.seq + 1,
    });
  }

  useEffect(() => {
    if (roll.prev === null) return;
    const timer = window.setTimeout(() => {
      setRoll((s) => (s.seq === roll.seq ? { ...s, prev: null } : s));
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [roll.seq, roll.prev, durationMs]);

  return {
    activeValue: roll.active,
    previousValue: roll.prev,
    rollDirection: roll.dir,
    transitionKey: roll.seq,
  };
};
