"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Hotspot, Vehicle } from "@/lib/vehicles/types";

export type CameraView = "face" | "profil" | "trois-quarts" | "interieur";

const VIEWS: Record<CameraView, { position: [number, number, number]; target: [number, number, number] }> = {
  face: { position: [0, 1.2, -6.5], target: [0, 0.6, 0] },
  profil: { position: [6.5, 1.1, 0], target: [0, 0.6, 0] },
  "trois-quarts": { position: [4.6, 1.8, 4.6], target: [0, 0.6, 0] },
  interieur: { position: [0.35, 1.05, 0.4], target: [0, 0.95, -1.2] },
};

const TARGET_LENGTH = 4.5;
const DRACO_PATH = "/draco/";

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url, DRACO_PATH);
  const normalized = useMemo(() => {
    const root = scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = TARGET_LENGTH / Math.max(size.x, size.z);
    const center = box.getCenter(new THREE.Vector3());
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    root.scale.setScalar(scale);
    const group = new THREE.Group();
    group.add(root);
    return group;
  }, [scene]);
  return <primitive object={normalized} />;
}

function CameraRig({ view, controls }: { view: CameraView | null; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const goal = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(() => {
    if (!view) return;
    goal.current = { position: new THREE.Vector3(...VIEWS[view].position), target: new THREE.Vector3(...VIEWS[view].target) };
  }, [view]);
  useFrame((_, delta) => {
    const g = goal.current;
    const c = controls.current;
    if (!g || !c) return;
    const t = 1 - Math.pow(0.0015, delta);
    camera.position.lerp(g.position, t);
    c.target.lerp(g.target, t);
    c.update();
    if (camera.position.distanceTo(g.position) < 0.01) goal.current = null;
  });
  return null;
}

// Plateau tournant piloté par le temps (indépendant du nombre d'images par seconde) : s'arrête net.
function Turntable({ spinning, children }: { spinning: boolean; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (spinning && group.current) group.current.rotation.y += delta * 0.25;
  });
  return <group ref={group}>{children}</group>;
}

function HotspotMarker({ hotspot, active, onSelect }: { hotspot: Hotspot; active: boolean; onSelect: (h: Hotspot) => void }) {
  return (
    <Html position={hotspot.position} center zIndexRange={[20, 0]}>
      <button
        type="button"
        data-testid="hotspot"
        aria-label={hotspot.label}
        onClick={() => onSelect(hotspot)}
        className={`group relative flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur transition ${
          active ? "border-champagne bg-champagne/30" : "border-white/50 bg-black/40 hover:border-champagne"
        }`}
      >
        <span className="absolute inset-0 animate-ping rounded-full border border-champagne/40 motion-reduce:hidden" />
        <span className="h-2 w-2 rounded-full bg-champagne" />
      </button>
    </Html>
  );
}

function LoadedSignal({ onLoaded }: { onLoaded: () => void }) {
  useEffect(onLoaded, [onLoaded]);
  return null;
}

export function VehicleCanvas({ vehicle, poster }: { vehicle: Vehicle; poster: React.ReactNode }) {
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [view, setView] = useState<CameraView | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const { progress } = useProgress();

  // Un tour de présentation lent, puis la voiture s'immobilise pour que les points restent faciles à toucher.
  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => setAutoRotate(false), 8000);
    return () => clearTimeout(id);
  }, [loaded]);

  const selectView = (v: CameraView) => {
    setAutoRotate(false);
    setView(v);
  };

  return (
    <div data-testid="viewer-3d" className="relative h-full w-full">
      <Canvas dpr={[1, 2]} camera={{ position: VIEWS["trois-quarts"].position, fov: 32 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <color attach="background" args={["#0a0a0b"]} />
        <fog attach="fog" args={["#0a0a0b", 12, 26]} />
        <Suspense fallback={null}>
          <Turntable spinning={autoRotate}>
            <Model url={vehicle.modelUrl!} />
            {vehicle.hotspots.map((h) => (
              <HotspotMarker key={h.id} hotspot={h} active={selected?.id === h.id} onSelect={(h) => { setAutoRotate(false); setSelected(h); }} />
            ))}
          </Turntable>
          <LoadedSignal onLoaded={() => setLoaded(true)} />
        </Suspense>
        <ContactShadows position={[0, 0.001, 0]} opacity={0.75} scale={14} blur={2.4} far={3} />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
          <Lightformer form="rect" intensity={1.6} position={[-6, 2, 1]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
          <Lightformer form="rect" intensity={1.6} position={[6, 2, -1]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
          <Lightformer form="ring" color="#c9a96e" intensity={2} position={[0, 3, -8]} scale={4} />
        </Environment>
        <OrbitControls
          ref={controls}
          makeDefault
          enablePan={false}
          minDistance={0.3}
          maxDistance={10}
          maxPolarAngle={Math.PI / 2.05}
          target={[0, 0.6, 0]}
          onStart={() => setAutoRotate(false)}
        />
        <CameraRig view={view} controls={controls} />
      </Canvas>

      {!loaded ? (
        <div className="pointer-events-none absolute inset-0">
          {poster}
          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
            <div className="h-full bg-champagne transition-[width] duration-300" style={{ width: `${Math.max(progress, 4)}%` }} />
          </div>
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-6 flex justify-center gap-2 px-4">
        {(Object.keys(VIEWS) as CameraView[]).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => selectView(v)}
            className={`rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.2em] backdrop-blur transition ${
              view === v ? "border-champagne bg-champagne text-ink" : "border-white/20 bg-black/40 text-ivory hover:border-champagne"
            }`}
          >
            {v === "interieur" ? "Intérieur" : v === "trois-quarts" ? "3/4" : v === "face" ? "Face" : "Profil"}
          </button>
        ))}
      </div>

      {selected ? (
        <div data-testid="hotspot-detail" role="dialog" aria-label={selected.label} className="absolute left-4 top-20 max-w-xs rounded-sm border border-champagne/30 bg-ink/85 p-5 backdrop-blur md:left-8">
          <button type="button" onClick={() => setSelected(null)} aria-label="Fermer" className="absolute right-3 top-2 text-mist hover:text-ivory">×</button>
          <p className="font-display text-2xl text-ivory">{selected.label}</p>
          <p className="mt-2 text-sm font-light text-mist">{selected.description}</p>
        </div>
      ) : null}
    </div>
  );
}
