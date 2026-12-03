import { useState, useEffect, useRef } from 'react';

export default function useCountdown(expiresAt, onExpire) {
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;
  const expiredTriggeredRef = useRef(false);

  const calculateRemaining = () => {
    if (!expiresAt) return 0;
    const diff = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  };

  const [secondsLeft, setSecondsLeft] = useState(calculateRemaining);

  useEffect(() => {
    expiredTriggeredRef.current = false;
    setSecondsLeft(calculateRemaining());

    if (!expiresAt) return;

    const timer = setInterval(() => {
      const remaining = calculateRemaining();
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
        if (!expiredTriggeredRef.current) {
          expiredTriggeredRef.current = true;
          onExpireRef.current?.();
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [expiresAt]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return {
    secondsLeft,
    formatted,
    isUrgent: secondsLeft > 0 && secondsLeft <= 60, // Cảnh báo dưới 1 phút
    isExpired: Boolean(expiresAt) && secondsLeft <= 0,
  };
}