import { useEffect } from 'react';
import {
  shouldBlockNumberInputStepKey,
  shouldBlurFocusedNumberInputOnWheel
} from '../utils/numberInputGuard';

function useNumberInputGuard() {
  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }

    function handleWheel(event) {
      if (
        shouldBlurFocusedNumberInputOnWheel({
          target: event.target,
          activeElement: document.activeElement
        })
      ) {
        event.target.blur?.();
      }
    }

    function handleKeyDown(event) {
      if (
        shouldBlockNumberInputStepKey({
          key: event.key,
          target: event.target
        })
      ) {
        event.preventDefault();
      }
    }

    document.addEventListener('wheel', handleWheel, {
      capture: true,
      passive: true
    });
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('wheel', handleWheel, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);
}

export default useNumberInputGuard;
