import * as THREE from 'three/webgpu';
import { PLAYER_START } from './active-city.js';
import { PersonCrowd, PersonRig } from './pedestrians.js';
import { createCarPaintMaterial, createContactShadowMaterial } from './tsl-materials.js';

// A folding electric kick scooter with its rider standing on the deck, for the cities that have them (CITY.scooters)

// Cities cap e-scooters at 25 km/h: the hub motor pulls hard from a standstill and fades towards it.
const SCOOTER_DRIVE = {
  speed: 6.95, reverseSpeed: 1.6, acceleration: 3.2,
  powerSpeed: 4.5,
  rolling: 0.12, drag: 0.006, coast: 0.35, brake: 5.5
};

function createScooter(scene) {
  const root = new THREE.Group();
  root.name = 'PlayerScooter';

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const bodyMat = createCarPaintMaterial(0x2b2f36);
  const accentMat = new THREE.MeshStandardNodeMaterial({ color: 0x1fb85a, roughness: 0.4, metalness: 0.2 });
  const tireMat = new THREE.MeshStandardNodeMaterial({ color: 0x15171a, roughness: 0.62 });
  const alloyMat = new THREE.MeshStandardNodeMaterial({ color: 0xb8c0c8, roughness: 0.22, metalness: 0.8 });
  const gripMat = new THREE.MeshStandardNodeMaterial({ color: 0x0e0f11, roughness: 0.8 });
  const helmetMat = new THREE.MeshStandardNodeMaterial({
    color: 0x1fb85a,
    emissive: 0x06140b,
    roughness: 0.3,
    metalness: 0.15
  });

  // Solid 10" tyres on alloy hubs (the rear one holds the motor)
  const wheelRadius = 0.125;
  const tireGeo = new THREE.TorusGeometry(0.1, 0.028, 10, 22);
  tireGeo.rotateY(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16);
  hubGeo.rotateZ(Math.PI * 0.5);
  const motorGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.07, 18);
  motorGeo.rotateZ(Math.PI * 0.5);
  const frontWheel = new THREE.Mesh(tireGeo, tireMat);
  frontWheel.add(new THREE.Mesh(hubGeo, alloyMat));
  frontWheel.position.set(0, wheelRadius, 0.5);
  leanPivot.add(frontWheel);
  const rearWheel = new THREE.Mesh(tireGeo, tireMat);
  rearWheel.add(new THREE.Mesh(motorGeo, alloyMat));
  rearWheel.position.set(0, wheelRadius, -0.46);
  leanPivot.add(rearWheel);

  // Deck with the battery underneath and a grip-tape top, kicked up into the neck at the front
  const deckTop = 0.17;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.72), bodyMat);
  deck.position.set(0, deckTop - 0.025, -0.02);
  leanPivot.add(deck);
  const gripTape = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.004, 0.62), gripMat);
  gripTape.position.set(0, deckTop + 0.002, -0.04);
  leanPivot.add(gripTape);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.2), bodyMat);
  neck.rotation.x = -0.5;
  neck.position.set(0, deckTop + 0.01, 0.38);
  leanPivot.add(neck);
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.6), accentMat);
    stripe.position.set(side * 0.081, deckTop - 0.03, -0.02);
    leanPivot.add(stripe);
  }

  // Rear fender over the motor wheel, with the brake light
  const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 14, 1, true, Math.PI * 1.05, Math.PI * 0.75), bodyMat);
  fender.rotation.z = Math.PI * 0.5;
  fender.position.copy(rearWheel.position);
  leanPivot.add(fender);
  const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.012), new THREE.MeshBasicNodeMaterial({ color: 0xff1e26 }));
  tailLed.position.set(0, deckTop + 0.02, -0.6);
  leanPivot.add(tailLed);

  // Fork & stem raked back slightly, the T-bar with its grips, thumb throttle & little display
  const stemBase = new THREE.Vector3(0, 0.2, 0.5);
  const bars = new THREE.Vector3(0, 1.06, 0.4);
  const stemLength = stemBase.distanceTo(bars);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, stemLength, 12), bodyMat);
  stem.position.addVectors(stemBase, bars).multiplyScalar(0.5);
  stem.rotation.x = Math.atan2(bars.z - stemBase.z, bars.y - stemBase.y);
  leanPivot.add(stem);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.03), alloyMat);
  fork.position.set(0, wheelRadius + 0.05, 0.5);
  leanPivot.add(fork);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 10), alloyMat);
  handlebar.rotation.z = Math.PI * 0.5;
  handlebar.position.copy(bars);
  leanPivot.add(handlebar);
  for (const side of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.11, 10), gripMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.set(side * 0.19, bars.y, bars.z);
    leanPivot.add(grip);
  }
  const display = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.06), gripMat);
  display.position.set(0, bars.y + 0.02, bars.z + 0.005);
  leanPivot.add(display);
  const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), new THREE.MeshBasicNodeMaterial({ color: 0xf6f8ff }));
  headLamp.rotation.x = Math.PI * 0.5;
  headLamp.position.set(0, bars.y - 0.06, bars.z + 0.03);
  leanPivot.add(headLamp);

  // Skinned rider standing on the deck (see pedestrians.js ride), hands on the grips; the helmet rides on its head
  const scooterFrame = { bars, gripHalf: 0.19, deck: new THREE.Vector3(0, deckTop, -0.04) };
  const riderCrowd = new PersonCrowd(1, { farDistance: Infinity, riding: true });
  riderCrowd.meshes.forEach((m) => scene.add(m));
  const riderRig = new PersonRig({ seed: 27.3, scale: 0.98, girth: 1.0, hair: 0.3 });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), helmetMat);
  helmet.scale.set(0.98, 0.8, 1.12);
  scene.add(helmet);

  const scooterShadowGeo = new THREE.PlaneGeometry(0.6, 1.45);
  scooterShadowGeo.rotateX(-Math.PI * 0.5);
  const scooterShadow = new THREE.Mesh(scooterShadowGeo, createContactShadowMaterial());
  scooterShadow.position.set(0, 0.02, 0.0);
  scooterShadow.renderOrder = 998;
  root.add(scooterShadow);

  const headLight = new THREE.SpotLight(0xf2f7ff, 0, 18, 0.36, 0.78, 1.25);
  headLight.position.copy(headLamp.position);
  headLight.target.position.set(0, 0.0, 6.8);
  leanPivot.add(headLight, headLight.target);

  scene.add(root);

  return {
    type: 'scooter',
    label: 'E-scooter',
    mesh: root,
    leanPivot,
    frontWheel,
    rearWheel,
    wheelRadius,
    scooterFrame,
    riderCrowd,
    riderRig,
    helmet,
    headLight,
    position: new THREE.Vector3(PLAYER_START.x + 6.4, 0.0, PLAYER_START.z - 4),
    heading: 0,
    speed: 0,
    leanAngle: 0,
    cameraTargetOffset: new THREE.Vector3(0, 1.45, 0),
    chaseDistance: 5,
    chaseHeight: 2.1
  };
}

/** `driveSpeed`: controllers.js's */
function updateScooter(manager, sc, dt, driveSpeed) {
  const { keys } = manager;

  let throttle = 0;
  if (keys.forward) throttle = keys.forward;
  else if (keys.backward) throttle = -keys.backward;

  sc.speed = driveSpeed(sc.speed, throttle, dt, SCOOTER_DRIVE);

  let turnInput = 0;
  if (keys.left) turnInput = keys.left;
  if (keys.right) turnInput = -keys.right;

  // Small wheels and a short wheelbase turn tighter than the bike
  const previousHeading = sc.heading;
  if (Math.abs(sc.speed) > 0.1) {
    const dirSign = sc.speed >= 0 ? 1 : -1;
    sc.heading += turnInput * 2.4 * dirSign * dt;
  }

  manager.moveOnGround(sc, 0.5, sc.position.x + Math.sin(sc.heading) * sc.speed * dt,
    sc.position.z + Math.cos(sc.heading) * sc.speed * dt, previousHeading);
  // Hop up and down the curb in a few frames instead of snapping
  const groundY = manager.getGroundHeight(sc.position.x, sc.position.z, 'scooter');
  sc.position.y += (groundY - sc.position.y) * Math.min(1, dt * 20);

  const targetLean = -turnInput * Math.min(1.0, Math.abs(sc.speed) / 5.0) * 0.26;
  sc.leanAngle += (targetLean - sc.leanAngle) * Math.min(1, dt * 8);
  sc.leanPivot.rotation.z = sc.leanAngle;

  const wheelDelta = (sc.speed / sc.wheelRadius) * dt;
  sc.frontWheel.rotation.x += wheelDelta;
  sc.rearWheel.rotation.x += wheelDelta;
}

function poseScooterRider(sc) {
  sc.riderRig.ride(sc.leanPivot, 0, sc.scooterFrame);
  sc.riderCrowd.begin();
  sc.riderCrowd.add(sc.riderRig, 0);
  sc.riderCrowd.end();
  sc.helmet.quaternion.copy(sc.riderRig.headQuaternion);
  sc.helmet.position.set(0, 0.17, -0.01).applyQuaternion(sc.helmet.quaternion).add(sc.riderRig.headPosition);
}

export { createScooter, updateScooter, poseScooterRider };
