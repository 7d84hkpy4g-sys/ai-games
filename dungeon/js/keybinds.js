// Customizable Keybinding Manager (supports keyboard & mouse buttons, persisted in localStorage)
window.Keybinds = (function () {
  const STORAGE_KEY = 'dragon_dungeon_keybinds_v1';

  const ACTIONS = [
    { id: 'up', label: '向上移動', defaultCode: 'KeyW' },
    { id: 'down', label: '向下移動', defaultCode: 'KeyS' },
    { id: 'left', label: '向左移動', defaultCode: 'KeyA' },
    { id: 'right', label: '向右移動', defaultCode: 'KeyD' },
    { id: 'run', label: '疾風奔跑', defaultCode: 'ShiftLeft' },
    { id: 'tail', label: '紫焰尾鞭（近戰）', defaultCode: 'KeyJ' },
    { id: 'dash', label: '衝刺撞擊（位移）', defaultCode: 'Space' },
    { id: 'fire', label: '龍息噴火（範圍）', defaultCode: 'KeyK' }
  ];

  const bindings = {};
  const pressed = new Set();
  const justPressed = new Set();
  let listeningAction = null;
  let onChangeCallbacks = [];

  function load() {
    ACTIONS.forEach(a => { bindings[a.id] = a.defaultCode; });
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        ACTIONS.forEach(a => {
          if (saved[a.id] && typeof saved[a.id] === 'string') {
            bindings[a.id] = saved[a.id];
          }
        });
      }
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings));
    } catch (e) {}
    onChangeCallbacks.forEach(fn => fn());
  }

  function resetDefaults() {
    ACTIONS.forEach(a => { bindings[a.id] = a.defaultCode; });
    save();
  }

  function formatCode(code) {
    if (!code) return '未設定';
    if (code === 'Space') return 'Space';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
    if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
    if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
    if (code === 'ArrowUp') return '↑';
    if (code === 'ArrowDown') return '↓';
    if (code === 'ArrowLeft') return '←';
    if (code === 'ArrowRight') return '→';
    if (code === 'Mouse0') return '滑鼠左鍵';
    if (code === 'Mouse2') return '滑鼠右鍵';
    if (code === 'Mouse1') return '滑鼠中鍵';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'Num' + code.slice(6);
    return code;
  }

  function setBinding(actionId, newCode) {
    const prevCode = bindings[actionId];
    let swappedLabel = null;
    // If another action already uses newCode, swap them cleanly
    for (const a of ACTIONS) {
      if (a.id !== actionId && bindings[a.id] === newCode) {
        bindings[a.id] = prevCode;
        swappedLabel = a.label;
      }
    }
    bindings[actionId] = newCode;
    save();
    return swappedLabel;
  }

  function isDown(actionId) {
    const code = bindings[actionId];
    if (pressed.has(code)) return true;
    // Convenience: Right Shift also triggers ShiftLeft run binding
    if (code === 'ShiftLeft' && pressed.has('ShiftRight')) return true;
    if (code === 'ShiftRight' && pressed.has('ShiftLeft')) return true;
    // Convenience: Arrow keys always work as secondary movement unless explicitly bound to another action
    const arrowMap = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    if (arrowMap[actionId]) {
      const arrowCode = arrowMap[actionId];
      const arrowBoundElsewhere = Object.values(bindings).includes(arrowCode);
      if (!arrowBoundElsewhere && pressed.has(arrowCode)) return true;
    }
    return false;
  }

  function consumeJustPressed(actionId) {
    const code = bindings[actionId];
    if (justPressed.has(code)) {
      justPressed.delete(code);
      return true;
    }
    return false;
  }

  function clearFrameJustPressed() {
    justPressed.clear();
  }

  function clearAllInputs() {
    pressed.clear();
    justPressed.clear();
  }

  function handleKeyDown(e) {
    if (listeningAction) {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        const cb = listeningAction.onCancel;
        listeningAction = null;
        if (cb) cb();
        return true;
      }
      const act = listeningAction;
      listeningAction = null;
      const swapped = setBinding(act.id, e.code);
      if (act.onDone) act.onDone(e.code, swapped);
      return true;
    }
    if (!e.repeat) {
      justPressed.add(e.code);
    }
    pressed.add(e.code);
    // Prevent page scrolling on Space/Arrows
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    return false;
  }

  function handleKeyUp(e) {
    pressed.delete(e.code);
  }

  function handleMouseDown(e, isOnCanvas) {
    const code = 'Mouse' + e.button;
    if (listeningAction) {
      // Allow binding Mouse0 or Mouse2 when listening inside keybind modal (if clicking outside buttons or right-clicking)
      if (e.button === 2 || (e.button === 0 && e.target.classList.contains('keybind-btn'))) {
        // If user clicks the listening button itself with left click, bind Mouse0!
      }
      e.preventDefault();
      e.stopPropagation();
      const act = listeningAction;
      listeningAction = null;
      const swapped = setBinding(act.id, code);
      if (act.onDone) act.onDone(code, swapped);
      return true;
    }
    if (isOnCanvas) {
      pressed.add(code);
      justPressed.add(code);
    }
    return false;
  }

  function handleMouseUp(e) {
    pressed.delete('Mouse' + e.button);
  }

  function startListening(actionId, onDone, onCancel) {
    listeningAction = { id: actionId, onDone, onCancel };
  }

  function cancelListening() {
    listeningAction = null;
  }

  function isListening() {
    return !!listeningAction;
  }

  function onChange(fn) {
    onChangeCallbacks.push(fn);
  }

  load();

  return {
    ACTIONS,
    bindings,
    formatCode,
    setBinding,
    resetDefaults,
    isDown,
    consumeJustPressed,
    clearFrameJustPressed,
    clearAllInputs,
    handleKeyDown,
    handleKeyUp,
    handleMouseDown,
    handleMouseUp,
    startListening,
    cancelListening,
    isListening,
    onChange
  };
})();
