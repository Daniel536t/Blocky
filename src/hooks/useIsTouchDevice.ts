import { useEffect, useState } from 'react';

const TOUCH_QUERY = '(hover: none) and (pointer: coarse)';

/** True when the device has no fine pointer (phones and tablets). */
export function useIsTouchDevice() {
  const [isTouch, setIsTouch] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(TOUCH_QUERY).matches;
  });

  useEffect(() => {
    const media = window.matchMedia(TOUCH_QUERY);
    const onChange = () => setIsTouch(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return isTouch;
}
