import { useEffect, useRef } from 'react';

function useDragToScroll(ref, options = {}) {
  const {
    axis = 'x',
    enabled = true,
    threshold = 6
  } = options;
  const dragStateRef = useRef({
    isPointerDown: false,
    isDragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    startScrollTop: 0,
    suppressClick: false,
    originalUserSelect: ''
  });

  useEffect(() => {
    const element = ref?.current;

    if (!enabled || !element) {
      return undefined;
    }

    const dragState = dragStateRef.current;

    function setDraggingStyles(isDragging) {
      if (isDragging) {
        dragState.originalUserSelect = element.style.userSelect;
        element.style.userSelect = 'none';
      } else {
        element.style.userSelect = dragState.originalUserSelect;
      }
    }

    function resetPointerState() {
      dragState.isPointerDown = false;
      dragState.isDragging = false;
      dragState.pointerId = null;
      setDraggingStyles(false);
      element.classList.remove('is-drag-scrolling');
    }

    function handlePointerDown(event) {
      if (event.button !== 0 || event.pointerType === 'touch') {
        return;
      }

      dragState.isPointerDown = true;
      dragState.isDragging = false;
      dragState.suppressClick = false;
      dragState.pointerId = event.pointerId;
      dragState.startX = event.clientX;
      dragState.startY = event.clientY;
      dragState.startScrollLeft = element.scrollLeft;
      dragState.startScrollTop = element.scrollTop;

      if (typeof element.setPointerCapture === 'function') {
        element.setPointerCapture(event.pointerId);
      }
    }

    function handlePointerMove(event) {
      if (!dragState.isPointerDown || event.pointerId !== dragState.pointerId) {
        return;
      }

      const deltaX = event.clientX - dragState.startX;
      const deltaY = event.clientY - dragState.startY;
      const travel = Math.hypot(deltaX, deltaY);

      if (!dragState.isDragging && travel < threshold) {
        return;
      }

      if (!dragState.isDragging) {
        dragState.isDragging = true;
        element.classList.add('is-drag-scrolling');
        setDraggingStyles(true);
      }

      if (axis === 'x' || axis === 'both') {
        element.scrollLeft = dragState.startScrollLeft - deltaX;
      }

      if (axis === 'y' || axis === 'both') {
        element.scrollTop = dragState.startScrollTop - deltaY;
      }

      event.preventDefault();
    }

    function handlePointerEnd(event) {
      if (!dragState.isPointerDown || event.pointerId !== dragState.pointerId) {
        return;
      }

      const wasDragging = dragState.isDragging;

      if (typeof element.releasePointerCapture === 'function') {
        try {
          element.releasePointerCapture(event.pointerId);
        } catch {
          // Pointer capture can already be released when the pointer leaves.
        }
      }

      resetPointerState();
      dragState.suppressClick = wasDragging;
    }

    function handleClickCapture(event) {
      if (!dragState.suppressClick) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      dragState.suppressClick = false;
    }

    element.addEventListener('pointerdown', handlePointerDown);
    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerup', handlePointerEnd);
    element.addEventListener('pointercancel', handlePointerEnd);
    element.addEventListener('click', handleClickCapture, true);

    return () => {
      element.removeEventListener('pointerdown', handlePointerDown);
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerup', handlePointerEnd);
      element.removeEventListener('pointercancel', handlePointerEnd);
      element.removeEventListener('click', handleClickCapture, true);
      resetPointerState();
    };
  }, [axis, enabled, ref, threshold]);
}

export default useDragToScroll;
