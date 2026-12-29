'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { isUnifiedPlace, type Place } from '@/lib/data';

const TEXTURE_CDN = 'https://cdn.jsdelivr.net/npm/three-globe@2.31.0/example/img';
const R = 1;

type Props = {
  places: Place[];
  selectedId: string | null;
  paused: boolean;
  onSelect: (id: string) => void;
};

type HoverTip = { x: number; y: number; label: string } | null;

function latLonToVec3(lat: number, lon: number, r = R): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

function EarthMesh({ onLoaded }: { onLoaded: () => void }) {
  const { earthTex, bumpTex } = useMemo(() => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const eTex = loader.load(`${TEXTURE_CDN}/earth-blue-marble.jpg`, onLoaded, undefined, onLoaded);
    eTex.colorSpace = THREE.SRGBColorSpace;
    const bTex = loader.load(`${TEXTURE_CDN}/earth-topology.png`);
    return { earthTex: eTex, bumpTex: bTex };
  }, [onLoaded]);

  useEffect(() => {
    return () => {
      earthTex.dispose();
      bumpTex.dispose();
    };
  }, [earthTex, bumpTex]);

  return (
    <mesh>
      <sphereGeometry args={[R, 96, 64]} />
      <meshPhongMaterial
        map={earthTex}
        bumpMap={bumpTex}
        bumpScale={0.015}
        color={0x8899aa}
        shininess={6}
      />
    </mesh>
  );
}

function AtmosphereHalo() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader:
          'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader:
          'varying vec3 n; void main(){ float i = pow(0.62 - dot(n, vec3(0.,0.,1.)), 3.0); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*i; }',
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material}>
      <sphereGeometry args={[R * 1.12, 64, 48]} />
    </mesh>
  );
}

function StarField() {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const sp = new Float32Array(1500 * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < 1500; i++) {
      v.randomDirection().multiplyScalar(30 + Math.random() * 20);
      sp.set([v.x, v.y, v.z], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial color={0xffffff} size={0.12} sizeAttenuation />
    </points>
  );
}

function CityPins({
  places,
  onSelect,
  onHover,
}: {
  places: Place[];
  onSelect: (id: string) => void;
  onHover: (tip: HoverTip) => void;
}) {
  const { camera, gl } = useThree();
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const downPos = useRef<{ x: number; y: number } | null>(null);

  const pinGeo = useMemo(() => new THREE.SphereGeometry(0.009, 12, 8), []);
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.013, 0.017, 32), []);

  useEffect(() => {
    return () => {
      pinGeo.dispose();
      ringGeo.dispose();
    };
  }, [pinGeo, ringGeo]);

  const items = useMemo(
    () =>
      places.map((place) => {
        const n = place.entries.length + place.remixes.length;
        const unified = isUnifiedPlace(place.id);
        const color = unified ? 0x38bdf8 : place.original ? 0xffc83d : 0xff4d6d;
        const ringColor = unified ? 0x7dd3fc : color;
        const baseScale = (unified ? 1.55 : 1) + Math.min(n, 8) * 0.12;
        const pos = latLonToVec3(place.lat, place.lon, R + (unified ? 0.008 : 0.005));
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          pos.clone().normalize(),
        );
        return { place, unified, color, ringColor, baseScale, pos, quat };
      }),
    [places],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < items.length; i++) {
      const ring = ringRefs.current[i];
      if (!ring) continue;
      const pulse = 1 + 0.25 * Math.sin(t * 2 + i);
      ring.scale.setScalar(pulse * items[i].baseScale);
    }
  });

  const isFacingCamera = (pos: THREE.Vector3) => pos.dot(camera.position) > 0;

  return (
    <group>
      {items.map((item, idx) => (
        <group key={item.place.id} position={item.pos}>
          <mesh
            geometry={pinGeo}
            scale={item.baseScale}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (e.buttons || !isFacingCamera(item.pos)) return;
              e.stopPropagation();
              gl.domElement.style.cursor = 'pointer';
              onHover({
                x: e.clientX,
                y: e.clientY,
                label: `${item.place.city}, ${item.place.country}${item.unified ? ' · ⚡ Unified r188' : ''}`,
              });
            }}
            onPointerMove={(e: ThreeEvent<PointerEvent>) => {
              if (e.buttons || !isFacingCamera(item.pos)) return;
              e.stopPropagation();
              onHover({
                x: e.clientX,
                y: e.clientY,
                label: `${item.place.city}, ${item.place.country}${item.unified ? ' · ⚡ Unified r188' : ''}`,
              });
            }}
            onPointerOut={() => {
              gl.domElement.style.cursor = 'grab';
              onHover(null);
            }}
            onPointerDown={(e: ThreeEvent<PointerEvent>) => {
              downPos.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!isFacingCamera(item.pos)) return;
              if (
                downPos.current &&
                Math.hypot(e.clientX - downPos.current.x, e.clientY - downPos.current.y) > 6
              ) {
                return;
              }
              e.stopPropagation();
              onSelect(item.place.id);
            }}
          >
            <meshBasicMaterial color={item.color} />
          </mesh>
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            geometry={ringGeo}
            quaternion={item.quat}
            scale={item.baseScale}
          >
            <meshBasicMaterial
              color={item.ringColor}
              transparent
              opacity={item.unified ? 0.92 : 0.65}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GlobeCameraRig({
  places,
  selectedId,
  paused,
}: {
  places: Place[];
  selectedId: string | null;
  paused: boolean;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const flyRef = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 1.35;
    controls.maxDistance = 6;
    controls.autoRotate = !paused && !selectedId;
    controls.autoRotateSpeed = 0.4;
    gl.domElement.style.cursor = 'grab';
    controlsRef.current = controls;
    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = !paused && !selectedId;
    }
  }, [paused, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      flyRef.current = {
        from: camera.position.clone(),
        to: camera.position.clone().setLength(3.2),
        t: 0,
      };
      return;
    }
    const p = places.find((x) => x.id === selectedId);
    if (!p) return;
    const targetDir = latLonToVec3(p.lat, p.lon).normalize();
    flyRef.current = {
      from: camera.position.clone(),
      to: targetDir.multiplyScalar(2.3),
      t: 0,
    };
  }, [selectedId, places, camera]);

  useFrame(() => {
    const fly = flyRef.current;
    if (fly) {
      fly.t = Math.min(1, fly.t + 0.025);
      const k = 1 - Math.pow(1 - fly.t, 3);
      camera.position.lerpVectors(fly.from, fly.to, k);
      if (fly.t >= 1) flyRef.current = null;
    }
    controlsRef.current?.update();
  });

  return null;
}

export default function Globe({ places, selectedId, paused, onSelect }: Props) {
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [hover, setHover] = useState<HoverTip>(null);

  return (
    <div className="globe">
      <Canvas
        camera={{ position: [0, 0.6, 3.2], fov: 45, near: 0.01, far: 100 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        onPointerMissed={() => setHover(null)}
      >
        <ambientLight color={0xffffff} intensity={1.8} />
        <directionalLight color={0xffffff} intensity={1.6} position={[5, 2, 5]} />
        <StarField />
        <EarthMesh onLoaded={() => setStatus('ready')} />
        <AtmosphereHalo />
        <CityPins places={places} onSelect={onSelect} onHover={setHover} />
        <GlobeCameraRig places={places} selectedId={selectedId} paused={paused} />
      </Canvas>
      {status === 'loading' && <div className="globe-msg">Loading Earth textures…</div>}
      {hover && (
        <div className="tooltip" style={{ left: hover.x + 12, top: hover.y + 12 }}>
          {hover.label}
        </div>
      )}
    </div>
  );
}
