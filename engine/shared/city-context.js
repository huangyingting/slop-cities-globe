// Runtime registry decoupling shared engine modules (audio-sources, gamepad-controls)
// from any specific city's city-config.js.

let activeConfig = {
  signalPhase: () => 'green',
  walkSignal: () => 'walk',
  isTypingInField: (e) => {
    const tag = e?.target?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!e?.target?.isContentEditable;
  },
};

export function registerCityContext(cfg) {
  activeConfig = { ...activeConfig, ...cfg };
}

export function signalPhase(elapsed, isAvenue) {
  return activeConfig.signalPhase(elapsed, isAvenue);
}

export function walkSignal(elapsed, isAvenue) {
  return activeConfig.walkSignal(elapsed, isAvenue);
}

export function isTypingInField(e) {
  return activeConfig.isTypingInField(e);
}
