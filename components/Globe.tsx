'use client';

import { useEffect, useRef, useState } from 'react';
import { isUnifiedPlace, type Place } from '@/lib/data';
import { loadThree, TEXTURE_CDN } from '@/lib/three-loader';

type Props = {
  places: Place[];
  selectedId: string | null;
  paused: boolean;
  onSelect: (id: string) => void;
};

const R = 1;

export default function Globe({ places, selectedId, paused, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hover, setHover] = useState<{ x: number; y: number; label: string } | null>(null);
  const api = useRef<{ focus: (id: string | null) => void; setPaused: (p: boolean) => void } | null>(null);
  const cb = useRef({ onSelect, places });
  cb.current = { onSelect, places };

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    const el = host.current!;

    loadThree()
      .then(({ THREE, OrbitControls }) => {
        if (disposed) return;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);
        camera.position.set(0, 0.6, 3.2);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        el.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.minDistance = 1.35;
        controls.maxDistance = 6;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.4;

        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin('anonymous');
        const earthTex = loader.load(`${TEXTURE_CDN}/earth-blue-marble.jpg`, () => setStatus('ready'), undefined, () => setStatus('ready'));
        earthTex.colorSpace = THREE.SRGBColorSpace;
        const bump = loader.load(`${TEXTURE_CDN}/earth-topology.png`);

        const globe = new THREE.Mesh(
          new THREE.SphereGeometry(R, 96, 64),
          new THREE.MeshPhongMaterial({ map: earthTex, bumpMap: bump, bumpScale: 0.015, color: 0x8899aa, shininess: 6 }),
        );
        scene.add(globe);

        const atmosphere = new THREE.Mesh(
          new THREE.SphereGeometry(R * 1.12, 64, 48),
          new THREE.ShaderMaterial({
            transparent: true,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
            fragmentShader: 'varying vec3 n; void main(){ float i = pow(0.62 - dot(n, vec3(0.,0.,1.)), 3.0); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*i; }',
          }),
        );
        scene.add(atmosphere);

        scene.add(new THREE.AmbientLight(0xffffff, 1.8));
        const sun = new THREE.DirectionalLight(0xffffff, 1.6);
        sun.position.set(5, 2, 5);
        scene.add(sun);

        const starGeo = new THREE.BufferGeometry();
        const sp = new Float32Array(1500 * 3);
        for (let i = 0; i < 1500; i++) {
          const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20);
          sp.set([v.x, v.y, v.z], i * 3);
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
        scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, sizeAttenuation: true })));

        const toVec = (lat: number, lon: number, r = R) => {
          const phi = ((90 - lat) * Math.PI) / 180;
          const theta = ((lon + 180) * Math.PI) / 180;
          return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
        };

        const pinGroup = new THREE.Group();
        globe.add(pinGroup);
        const pins: { mesh: InstanceType<typeof THREE.Mesh>; ring: InstanceType<typeof THREE.Mesh>; place: Place }[] = [];
        const pinGeo = new THREE.SphereGeometry(0.009, 12, 8);
        const ringGeo = new THREE.RingGeometry(0.013, 0.017, 32);
        for (const place of cb.current.places) {
          const n = place.entries.length + place.remixes.length;
          const unified = isUnifiedPlace(place.id);
          const color = unified ? 0x38bdf8 : place.original ? 0xffc83d : 0xff4d6d;
          const s = (unified ? 1.55 : 1) + Math.min(n, 8) * 0.12;
          const mesh = new THREE.Mesh(pinGeo, new THREE.MeshBasicMaterial({ color }));
          mesh.position.copy(toVec(place.lat, place.lon, R + (unified ? 0.008 : 0.005)));
          mesh.scale.setScalar(s);
          mesh.userData.id = place.id;
          const ring = new THREE.Mesh(
            ringGeo,
            new THREE.MeshBasicMaterial({
              color: unified ? 0x7dd3fc : color,
              transparent: true,
              opacity: unified ? 0.92 : 0.65,
              side: THREE.DoubleSide,
            }),
          );
          ring.position.copy(mesh.position);
          ring.lookAt(mesh.position.clone().multiplyScalar(2));
          ring.scale.setScalar(s);
          ring.userData.id = place.id;
          pinGroup.add(mesh, ring);
          pins.push({ mesh, ring, place });
        }
        const hitMeshes = pins.map((p) => p.mesh);

        // Camera fly-to animation
        let fly: { from: InstanceType<typeof THREE.Vector3>; to: InstanceType<typeof THREE.Vector3>; t: number } | null = null;
        const focus = (id: string | null) => {
          if (!id) {
            fly = { from: camera.position.clone(), to: camera.position.clone().setLength(3.2), t: 0 };
            return;
          }
          const p = cb.current.places.find((x) => x.id === id);
          if (!p) return;
          const dir = toVec(p.lat, p.lon).applyQuaternion(globe.quaternion).normalize();
          fly = { from: camera.position.clone(), to: dir.multiplyScalar(2.3), t: 0 };
        };
        api.current = {
          focus,
          setPaused: (pz) => {
            controls.autoRotate = !pz;
          },
        };

        const ray = new THREE.Raycaster();
        ray.params.Points = { threshold: 0.03 };
        const mouse = new THREE.Vector2();
        const pick = (e: PointerEvent) => {
          const r = renderer.domElement.getBoundingClientRect();
          mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
          ray.setFromCamera(mouse, camera);
          const hits = ray.intersectObjects([globe, ...hitMeshes], false);
          // Ignore pins hidden behind the globe.
          const first = hits[0];
          return first && first.object !== globe ? (first.object.userData.id as string) : null;
        };
        const onMove = (e: PointerEvent) => {
          if (e.buttons) return setHover(null);
          const id = pick(e);
          renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
          const place = id ? cb.current.places.find((p) => p.id === id) : null;
          setHover(
            place
              ? {
                  x: e.clientX,
                  y: e.clientY,
                  label: `${place.city}, ${place.country}${isUnifiedPlace(place.id) ? ' · ⚡ Unified r188' : ''}`,
                }
              : null,
          );
        };
        let down: { x: number; y: number } | null = null;
        const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
        const onUp = (e: PointerEvent) => {
          if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
          const id = pick(e);
          if (id) cb.current.onSelect(id);
        };
        const c = renderer.domElement;
        c.addEventListener('pointermove', onMove);
        c.addEventListener('pointerdown', onDown);
        c.addEventListener('pointerup', onUp);

        const resize = () => {
          const w = el.clientWidth, h = el.clientHeight;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(el);
        resize();

        let raf = 0;
        const clock = new THREE.Clock();
        const loop = () => {
          raf = requestAnimationFrame(loop);
          const t = clock.getElapsedTime();
          if (fly) {
            fly.t = Math.min(1, fly.t + 0.025);
            const k = 1 - Math.pow(1 - fly.t, 3);
            camera.position.lerpVectors(fly.from, fly.to, k);
            if (fly.t >= 1) fly = null;
          }
          pins.forEach((p, i) => {
            const k = 1 + 0.25 * Math.sin(t * 2 + i);
            p.ring.scale.setScalar(k * (1 + Math.min(p.place.entries.length + p.place.remixes.length, 8) * 0.12));
          });
          controls.update();
          renderer.render(scene, camera);
        };
        loop();
        api.current?.setPaused(false);

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          c.removeEventListener('pointermove', onMove);
          c.removeEventListener('pointerdown', onDown);
          c.removeEventListener('pointerup', onUp);
          controls.dispose();
          scene.traverse((o) => {
            const m = o as InstanceType<typeof THREE.Mesh>;
            m.geometry?.dispose?.();
            const mat = m.material as { dispose?: () => void } | undefined;
            mat?.dispose?.();
          });
          earthTex.dispose();
          bump.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      })
      .catch(() => !disposed && setStatus('error'));

    return () => {
      disposed = true;
      api.current = null;
      cleanup();
    };
  }, []);

  useEffect(() => api.current?.focus(selectedId), [selectedId, status]);
  useEffect(() => api.current?.setPaused(paused || !!selectedId), [paused, selectedId, status]);

  return (
    <div className="globe" ref={host}>
      {status === 'loading' && <div className="globe-msg">Downloading three.js &amp; Earth textures…</div>}
      {status === 'error' && <div className="globe-msg">Couldn’t load the 3D globe. Use the city list instead.</div>}
      {hover && (
        <div className="tooltip" style={{ left: hover.x + 12, top: hover.y + 12 }}>
          {hover.label}
        </div>
      )}
    </div>
  );
}
