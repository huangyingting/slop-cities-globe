import { createNavigation } from './navigation.js';
import { createTaxiFares } from './taxi-fares.js';
import { createRides } from './rides.js';

// What there is to do in every city: drive passengers around, or be driven around. Behind the wheel the action key is
// about fares, on foot about buses, trams and cable cars.

/** Notes one after the other, through the city's own sound */
function createChime(audioSystem) {
  return (notes) => {
    const { context, master } = audioSystem;
    if (!context || !master || !audioSystem.enabled || context.state !== 'running') return;
    notes.forEach((frequency, i) => {
      const start = context.currentTime + i * 0.11;
      const tone = context.createOscillator(), level = context.createGain();
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(0.16, start + 0.01);
      level.gain.exponentialRampToValueAtTime(0.0005, start + 0.32);
      tone.connect(level).connect(master);
      tone.start(start);
      tone.stop(start + 0.34);
    });
  };
}

export function createPlay(scene, { city, trafficSystem, controllerManager, mapSystem, audioSystem }) {
  const { network } = trafficSystem;
  const navigation = createNavigation(scene, { network, controllerManager, mapSystem });
  const fares = createTaxiFares(scene, { city, network, navigation, controllerManager, chime: createChime(audioSystem) });
  const rides = createRides({ trafficSystem, controllerManager, getLabel: city.getLocationLabel });
  const driving = () => controllerManager.activeMode === 'car';

  return {
    get aboard() { return rides.aboard !== null; },
    act() {
      if (driving()) fares.toggle();
      else rides.act();
    },
    card: () => (driving() ? fares.card() : rides.card()),
    /** After the traffic has moved */
    update(dt, elapsed) {
      if (!driving()) fares.end();
      rides.update(dt);
      fares.update(dt, elapsed);
      navigation.update(dt);
    }
  };
}
