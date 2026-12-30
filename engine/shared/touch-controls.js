// On-screen controls for fingers: steering under the left thumb, pedals or lift under the right. They show while the
// city is played by touch, and make way for the keyboard and mouse as soon as those are used. Touch input stays separate
// from the keyboard's, so releasing a finger never releases a held key.
const DEAD_ZONE = 0.15;
const TAP_SETTLE = 350; // ms a tap on a button gets to land before the interface changes under it

// The right thumb's buttons by mode, each with its action's name; `steer`: the left thumb only turns
const LAYOUTS = {
  person: { up: 'Jump' },
  car: { steer: true, backward: 'Brake', forward: 'Gas', up: 'Drift' },
  cyclist: { steer: true, backward: 'Brake', forward: 'Pedal' },
  scooter: { steer: true, backward: 'Brake', forward: 'Go' },
  helicopter: { down: 'Down', up: 'Up' }
};

class TouchControls {
  constructor(controllerManager) {
    this.controller = controllerManager;
    this.root = document.getElementById('touch-controls');
    this.stick = document.getElementById('touch-stick');
    this.knob = document.getElementById('touch-stick-knob');
    this.buttons = [...this.root.querySelectorAll('[data-touch-action]')];
    this.held = new Map(); // pointer -> the button it holds
    this.stickPointer = null;
    this.steer = false;
    this.onAvailabilityChange = null;
    // Phones and tablets start with them; a laptop with a touchscreen only once it is touched
    this.available = window.matchMedia('(pointer: coarse)').matches;

    this.stick.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || this.stickPointer !== null) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = this.stick.getBoundingClientRect();
      this.stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      this.stickReach = (rect.width - this.knob.offsetWidth) / 2;
      this.stickPointer = event.pointerId;
      this.stick.setPointerCapture(event.pointerId);
      this.stick.classList.add('is-pressed');
      this.moveStick(event);
    });
    this.stick.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.stickPointer) return;
      event.preventDefault();
      event.stopPropagation();
      this.moveStick(event);
    });
    for (const button of this.buttons) {
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || this.held.has(event.pointerId)) return;
        event.preventDefault();
        event.stopPropagation();
        this.held.set(event.pointerId, button);
        button.setPointerCapture(event.pointerId);
        this.updateButton(button);
      });
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.stick.addEventListener(type, (event) => event.pointerId === this.stickPointer && this.releaseStick());
      for (const button of this.buttons) button.addEventListener(type, (event) => this.releaseButton(event.pointerId));
    }

    document.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || this.available) return;
      const onControl = event.target.closest?.('button, input, [role]');
      setTimeout(() => this.setAvailable(true), onControl ? TAP_SETTLE : 0);
    }, { capture: true, passive: true });
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) this.setAvailable(false);
    }, { passive: true });
    window.addEventListener('keydown', (event) => {
      // (not for the on-screen keyboard of a tablet)
      if (event.target.tagName !== 'INPUT') this.setAvailable(false);
    });
    window.addEventListener('blur', () => this.reset());
    window.addEventListener('resize', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });

    this.setMode(controllerManager.activeMode);
    this.root.hidden = !this.available;
  }

  setAvailable(available) {
    if (available === this.available) return;
    this.reset();
    this.available = available;
    this.root.hidden = !available;
    this.onAvailabilityChange?.(available);
  }

  setMode(mode) {
    const layout = LAYOUTS[mode];
    this.reset();
    this.steer = Boolean(layout.steer);
    this.root.dataset.steer = String(this.steer);
    this.stick.setAttribute('aria-label', this.steer ? 'Drag to steer' : 'Drag to move and turn');
    for (const button of this.buttons) {
      const label = layout[button.dataset.touchAction];
      button.hidden = !label;
      button.textContent = label ?? '';
    }
  }

  moveStick(event) {
    const dx = event.clientX - this.stickCenter.x;
    const dy = this.steer ? 0 : event.clientY - this.stickCenter.y;
    const distance = Math.hypot(dx, dy);
    const reach = Math.min(distance / this.stickReach, 1);
    const strength = Math.max(0, (reach - DEAD_ZONE) / (1 - DEAD_ZONE));
    const x = distance ? dx / distance : 0;
    const y = distance ? dy / distance : 0;
    this.knob.style.setProperty('--stick-x', `${x * reach * this.stickReach}px`);
    this.knob.style.setProperty('--stick-y', `${y * reach * this.stickReach}px`);
    this.controller.setTouchInput('left', Math.max(0, -x * strength));
    this.controller.setTouchInput('right', Math.max(0, x * strength));
    if (this.steer) return; // the pedals have the rest
    this.controller.setTouchInput('forward', Math.max(0, -y * strength));
    this.controller.setTouchInput('backward', Math.max(0, y * strength));
  }

  releaseStick() {
    if (this.stickPointer === null) return;
    this.stickPointer = null;
    this.stick.classList.remove('is-pressed');
    this.knob.style.setProperty('--stick-x', '0px');
    this.knob.style.setProperty('--stick-y', '0px');
    for (const action of this.steer ? ['left', 'right'] : ['left', 'right', 'forward', 'backward']) this.controller.setTouchInput(action, 0);
  }

  updateButton(button) {
    const pressed = [...this.held.values()].includes(button);
    button.classList.toggle('is-pressed', pressed);
    button.setAttribute('aria-pressed', String(pressed));
    this.controller.setTouchInput(button.dataset.touchAction, pressed ? 1 : 0);
  }

  releaseButton(pointerId) {
    const button = this.held.get(pointerId);
    if (!button) return;
    this.held.delete(pointerId);
    this.updateButton(button);
  }

  reset() {
    this.releaseStick();
    for (const pointerId of [...this.held.keys()]) this.releaseButton(pointerId);
    this.controller.clearTouchInput();
  }
}

export { TouchControls };
