/**
 * Unified keyboard and mouse/pointer controls with UI button hit-testing and drag steering fallback.
 */
export function createInput(canvas, onUiClick) {
  const keys = new Set();
  let useItemQueued = false;
  let pauseQueued = false;
  let confirmQueued = false;
  let muteQueued = false;
  let restartQueued = false;
  let selectKartQueued = -1;
  let pointerDown = false;
  let pointerSteer = 0;
  let pointerThrottle = 0;

  function onKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    const fresh = !keys.has(code);
    keys.add(code);
    if (!fresh) return;
    if (code === 'Space' || code === 'KeyX' || code === 'KeyE') {
      useItemQueued = true;
      confirmQueued = true;
    } else if (code === 'Enter') {
      confirmQueued = true;
    } else if (code === 'KeyP' || code === 'Escape') {
      pauseQueued = true;
    } else if (code === 'KeyM') {
      muteQueued = true;
    } else if (code === 'KeyR') {
      restartQueued = true;
    } else if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= 7) selectKartQueued = n - 1;
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function pointerToCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height };
  }

  function onPointerDown(e) {
    const pt = pointerToCanvas(e);
    if (onUiClick && onUiClick(pt.x, pt.y)) return;
    pointerDown = true;
    updatePointerSteer(pt);
  }

  function onPointerMove(e) {
    if (!pointerDown) return;
    updatePointerSteer(pointerToCanvas(e));
  }

  function onPointerUp() {
    pointerDown = false;
    pointerSteer = 0;
    pointerThrottle = 0;
  }

  function updatePointerSteer(pt) {
    const nx = (pt.x / Math.max(1, pt.w)) * 2 - 1;
    pointerSteer = Math.abs(nx) < 0.08 ? 0 : Math.max(-1, Math.min(1, nx * 1.45));
    pointerThrottle = pt.y > pt.h * 0.82 ? -0.6 : 1;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { keys.clear(); pointerDown = false; pointerSteer = 0; pointerThrottle = 0; });
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    readDriveInput() {
      let steer = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) steer -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) steer += 1;
      if (steer === 0 && pointerDown) steer = pointerSteer;

      let throttle = 0;
      if (keys.has('ArrowUp') || keys.has('KeyW')) throttle += 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) throttle -= 0.85;
      if (throttle === 0 && pointerDown) throttle = pointerThrottle;

      const drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyZ');
      const useItem = useItemQueued;
      useItemQueued = false;
      return { steer, throttle, drift, useItem };
    },
    consumeActions() {
      const out = {
        pause: pauseQueued,
        confirm: confirmQueued,
        mute: muteQueued,
        restart: restartQueued,
        selectKart: selectKartQueued,
      };
      pauseQueued = false;
      confirmQueued = false;
      muteQueued = false;
      restartQueued = false;
      selectKartQueued = -1;
      return out;
    },
  };
}
