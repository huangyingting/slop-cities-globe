'use client';

import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { City } from '@/lib/data';

const TEXTURES = 'https://cdn.jsdelivr.net/npm/three-globe@2.31.0/example/img';
const TEXTURE_URLS = [`${TEXTURES}/earth-blue-marble.jpg`, `${TEXTURES}/earth-water.png`, `${TEXTURES}/earth-topology.png`];
const NEAR = 2.35;
const YELLOW = '#ffc81e';

type Hover = { x: number; y: number; name: string } | null;

function toVector(lat: number, lon: number, r = 1) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

// A toy globe: the satellite picture's land, brightened, in a flat sea, always lit from over the viewer's shoulder
const earthShader = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vView = normalize(-p.xyz);
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D day;
    uniform sampler2D water;
    uniform sampler2D relief;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vec3 land = texture2D(day, vUv).rgb;
      float sea = smoothstep(0.3, 0.7, texture2D(water, vUv).r);
      vec2 texel = vec2(1.0 / 2048.0, 1.0 / 1024.0);
      float height = texture2D(relief, vUv).r;
      float slope = height - texture2D(relief, vUv + texel * vec2(1.5, -1.5)).r;
      float bright = dot(land, vec3(0.3, 0.59, 0.11));
      vec3 meadow = vec3(0.23, 0.56, 0.24), sand = vec3(0.90, 0.74, 0.44), snow = vec3(0.97, 0.98, 1.0);
      float dry = smoothstep(0.02, 0.16, land.r - land.b) * smoothstep(0.1, 0.36, bright);
      vec3 ground = mix(meadow, sand, dry);
      ground = mix(ground, snow, smoothstep(0.42, 0.7, bright) * (1.0 - smoothstep(0.02, 0.12, land.r - land.b)));
      ground *= 0.92 + slope * 3.2;
      float shallow = smoothstep(0.02, 0.16, bright);
      vec3 ocean = mix(vec3(0.03, 0.22, 0.56), vec3(0.09, 0.42, 0.76), shallow);
      vec3 color = mix(ground, ocean, sea);
      vec3 n = normalize(vNormal);
      float light = 0.62 + 0.5 * max(dot(n, normalize(vec3(-0.45, 0.6, 0.75))), 0.0);
      float glint = pow(max(dot(reflect(-normalize(vec3(-0.45, 0.6, 0.75)), n), vView), 0.0), 40.0) * sea * 0.22;
      float rim = pow(1.0 - max(dot(n, vView), 0.0), 3.0);
      color = color * light + glint;
      color = mix(color, vec3(0.72, 0.90, 1.0), rim * 0.75);
      gl_FragColor = vec4(color, 1.0);
    }`,
};
const airShader = {
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vView = normalize(-p.xyz);
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float edge = max(dot(normalize(vNormal), -vView), 0.0);
      gl_FragColor = vec4(0.86, 0.95, 1.0, pow(edge, 2.2) * 1.5);
    }`,
};

function Earth() {
  const [day, water, relief] = useLoader(THREE.TextureLoader, TEXTURE_URLS, (loader) => loader.setCrossOrigin('anonymous'));
  const uniforms = useMemo(() => {
    for (const map of [day, water, relief]) map.anisotropy = 8;
    return { day: { value: day }, water: { value: water }, relief: { value: relief } };
  }, [day, water, relief]);
  return (
    <mesh>
      <sphereGeometry args={[1, 128, 96]} />
      <shaderMaterial args={[{ ...earthShader, uniforms }]} />
    </mesh>
  );
}

const pinGeometry = new THREE.SphereGeometry(1, 20, 14);
const ringGeometry = new THREE.RingGeometry(1.75, 2.25, 40);
const hitGeometry = new THREE.SphereGeometry(1, 8, 6);
const Z = new THREE.Vector3(0, 0, 1);

type PinsProps = { cities: City[]; selectedId: string; onSelect: (id: string) => void; onHover: (hover: Hover) => void };

// Spread Pearl River Delta markers without changing the cities' camera or weather coordinates.
const pinOffsets: Record<string, [number, number]> = {
  guangzhou: [0.9, -1.1], shenzhen: [1.35, 0.95], macau: [-0.95, -1.3], 'hong-kong': [-1.15, 0.95]
};

function Pins({ cities, selectedId, onSelect, onHover }: PinsProps) {
  const camera = useThree((state) => state.camera);
  const ring = useRef<THREE.Mesh>(null);
  const pins = useMemo(() => cities.map((city) => {
    const [lat, lon] = pinOffsets[city.id] ?? [0, 0];
    const position = toVector(city.lat + lat, city.lon + lon, 1.004);
    return { city, position, facing: new THREE.Quaternion().setFromUnitVectors(Z, position.clone().normalize()) };
  }), [cities]);
  const isVisible = (p: THREE.Vector3) => p.dot(camera.position) > 1; // not beyond the horizon

  useFrame(({ clock }) => {
    if (!ring.current) return;
    const wave = (clock.elapsedTime * 0.7) % 1;
    ring.current.scale.setScalar(1 + wave * 1.6);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 1 - wave;
  });

  return pins.map(({ city, position, facing }) => {
    const chosen = city.id === selectedId;
    const size = chosen ? 0.0165 : city.soon ? 0.0085 : 0.013;
    const hover = (e: ThreeEvent<PointerEvent>) => {
      if (e.buttons || !isVisible(position)) return;
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
      onHover({ x: e.clientX, y: e.clientY, name: city.name });
    };
    return (
      <group key={city.id} position={position} quaternion={facing} scale={size}>
        <mesh geometry={pinGeometry} renderOrder={1}>
          <meshBasicMaterial color={!city.soon || chosen ? YELLOW : '#ffffff'} toneMapped={false} />
        </mesh>
        <mesh geometry={pinGeometry} scale={1.32} >
          <meshBasicMaterial color="#12161c" side={THREE.BackSide} toneMapped={false} />
        </mesh>
        {chosen && (
          <mesh ref={ring} geometry={ringGeometry}>
            <meshBasicMaterial color={YELLOW} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        )}
        <mesh
          geometry={hitGeometry}
          scale={0.026 / size}
          onPointerOver={hover}
          onPointerMove={hover}
          onPointerOut={() => {
            document.body.style.cursor = '';
            onHover(null);
          }}
          onClick={(e) => {
            if (e.delta > 6 || !isVisible(position)) return;
            e.stopPropagation();
            onSelect(city.id);
          }}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    );
  });
}

function CameraRig({ target }: { target: City | undefined }) {
  const { camera, gl, size } = useThree();
  const controls = useRef<OrbitControls>(null);
  const flight = useRef<{ from: THREE.Vector3; to: THREE.Vector3; angle: number; axis: THREE.Vector3; t: number; seconds: number } | null>(null);
  const arrived = useRef(false);
  const reducedMotion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  // The globe leaves room for the city's name on the left, or above the cards on a phone
  useEffect(() => {
    const { width, height } = size;
    const wide = width > 820;
    (camera as THREE.PerspectiveCamera).setViewOffset(width, height, wide ? -width * 0.21 : 0, wide ? height * 0.1 : height * 0.2, width, height);
    return () => (camera as THREE.PerspectiveCamera).clearViewOffset();
  }, [camera, size]);

  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.enablePan = false;
    orbit.enableDamping = true;
    orbit.minDistance = 1.5;
    orbit.maxDistance = 5;
    orbit.rotateSpeed = 0.5;
    orbit.addEventListener('start', () => { flight.current = null; });
    controls.current = orbit;
    return () => orbit.dispose();
  }, [camera, gl]);

  useEffect(() => {
    if (!target) return;
    const to = toVector(target.lat, target.lon).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.12).setLength(NEAR);
    if (!arrived.current) { // opens over the selected city, also on the way back from it
      arrived.current = true;
      camera.position.copy(to).setLength(NEAR * 1.25);
    }
    const from = camera.position.clone();
    const angle = from.angleTo(to);
    const axis = from.clone().cross(to).normalize();
    if (axis.lengthSq() < 0.5) axis.set(0, 1, 0);
    flight.current = { from, to, angle, axis, t: 0, seconds: reducedMotion ? 0 : 0.7 + angle * 0.5 };
  }, [target, camera, reducedMotion]);

  // Around the globe, never through it, a little further out on the way
  useFrame((_, delta) => {
    const f = flight.current;
    if (f) {
      f.t = f.seconds ? Math.min(1, f.t + Math.min(delta, 0.05) / f.seconds) : 1;
      const k = f.t * f.t * (3 - 2 * f.t);
      const distance = THREE.MathUtils.lerp(f.from.length(), f.to.length(), k) + Math.sin(Math.PI * k) * f.angle * 0.22;
      camera.position.copy(f.from).applyAxisAngle(f.axis, f.angle * k).setLength(distance);
      if (f.t >= 1) flight.current = null;
    }
    controls.current?.update();
  });
  return null;
}

type Props = { cities: City[]; selectedId: string; onSelect: (id: string) => void };

export default function Globe({ cities, selectedId, onSelect }: Props) {
  const [hover, setHover] = useState<Hover>(null);
  const select = useCallback((id: string) => {
    setHover(null);
    onSelect(id);
  }, [onSelect]);
  useEffect(() => () => { document.body.style.cursor = ''; }, []);

  return (
    <div className="globe">
      <Canvas flat camera={{ position: [0.2, 1.2, 3.1], fov: 45, near: 0.05, far: 20 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
        <Suspense fallback={null}><Earth /></Suspense>
        <mesh>
          <sphereGeometry args={[1.13, 64, 48]} />
          <shaderMaterial args={[{ ...airShader, side: THREE.BackSide, transparent: true, depthWrite: false }]} />
        </mesh>
        <Pins cities={cities} selectedId={selectedId} onSelect={select} onHover={setHover} />
        <CameraRig target={cities.find((c) => c.id === selectedId)} />
      </Canvas>
      {hover && <div className="tip tip-follow" style={{ left: hover.x, top: hover.y }}>{hover.name}</div>}
    </div>
  );
}
