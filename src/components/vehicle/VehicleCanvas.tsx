"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Hotspot, Vehicle } from "@/lib/vehicles/types";
import { settleAngle } from "@/lib/device/settle-angle";

export type CameraView = "face" | "profil" | "trois-quarts" | "interieur";

const VIEWS: Record<CameraView, { label: string; short: string; position: [number, number, number]; target: [number, number, number] }> = {
  face: { label: "Vue de face", short: "Face", position: [0, 1.2, -6.5], target: [0, 0.6, 0] },
  profil: { label: "Vue de profil", short: "Profil", position: [6.5, 1.1, 0], target: [0, 0.6, 0] },
  "trois-quarts": { label: "Vue trois-quarts", short: "3/4", position: [4.6, 1.8, 4.6], target: [0, 0.6, 0] },
  interieur: { label: "Vue intérieure", short: "Intérieur", position: [0.35, 1.05, 0.4], target: [0, 0.95, -1.2] },
};

const TARGET_LENGTH = 4.5;
const DRACO_PATH = "/draco/";

type ViewRequest = { view: CameraView; n: number } | null;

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

// Plateau tournant piloté par le temps (indépendant des images par seconde). À l'arrêt, la voiture revient
// en douceur à son orientation d'origine, pour que les angles de vue visent toujours la bonne partie.
function Turntable({ spinning, children }: { spinning: boolean; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    if (spinning) g.rotation.y += delta * 0.25;
    else g.rotation.y = THREE.MathUtils.damp(g.rotation.y, settleAngle(g.rotation.y), 4, delta);
  });
  return <group ref={group}>{children}</group>;
}

// Sur un écran en portrait, la caméra recule pour que la voiture tienne en entier dans le cadre.
function useDistanceFactor() {
  const aspect = useThree((s) => s.size.width / s.size.height);
  return aspect >= 1.2 ? 1 : Math.min(2.4, 1.2 / aspect);
}

function viewPosition(v: CameraView, k: number) {
  const [x, y, z] = VIEWS[v].position;
  return v === "interieur" ? new THREE.Vector3(x, y, z) : new THREE.Vector3(x * k, y + (k - 1) * 0.4, z * k);
}

function InitialFraming({ controls }: { controls: React.RefObject<OrbitControlsImpl | null> }) {
  const k = useDistanceFactor();
  const { camera } = useThree();
  useEffect(() => {
    camera.position.copy(viewPosition("trois-quarts", k));
    controls.current?.update();
  }, [camera, controls, k]);
  return null;
}

function CameraRig({ request, controls }: { request: ViewRequest; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const k = useDistanceFactor();
  const goal = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(() => {
    goal.current = request ? { position: viewPosition(request.view, k), target: new THREE.Vector3(...VIEWS[request.view].target) } : null;
  }, [request, k]);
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

function HotspotMarker({ hotspot, active, onSelect }: { hotspot: Hotspot; active: boolean; onSelect: (h: Hotspot) => void }) {
  return (
    <Html position={hotspot.position} center zIndexRange={[20, 0]}>
      <button
        type="button"
        data-testid="hotspot"
        aria-label={hotspot.label}
        onClick={() => onSelect(hotspot)}
        className={`group relative flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur transition ${
          active ? "border-champagne bg-champagne/30" : "border-white/50 bg-black/40 hover:border-champagne"
        }`}
      >
        <span className="absolute inset-1 animate-ping rounded-full border border-champagne/40 motion-reduce:hidden" />
        <span className="h-2 w-2 rounded-full bg-champagne" />
      </button>
    </Html>
  );
}

function LoadedSignal({ onLoaded }: { onLoaded: () => void }) {
  useEffect(onLoaded, [onLoaded]);
  return null;
}

function useCoarsePointer() {
  const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  return coarse;
}

function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

export function VehicleCanvas({ vehicle, poster, reducedMotion }: { vehicle: Vehicle; poster: React.ReactNode; reducedMotion: boolean }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [request, setRequest] = useState<ViewRequest>(null);
  const [spinning, setSpinning] = useState(!reducedMotion);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<Hotspot | null>(null);
  const { progress } = useProgress();
  const inView = useInView(wrapper);
  const onLoaded = useCallback(() => setLoaded(true), []);
  const coarse = useCoarsePointer();

  // Un tour de présentation lent, puis la voiture s'immobilise pour que les points restent faciles à toucher.
  useEffect(() => {
    if (!loaded || !spinning) return;
    const id = setTimeout(() => setSpinning(false), 8000);
    return () => clearTimeout(id);
  }, [loaded, spinning]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const selectView = (v: CameraView) => {
    setSpinning(false);
    setRequest((r) => ({ view: v, n: (r?.n ?? 0) + 1 }));
  };

  return (
    <div ref={wrapper} data-testid="viewer-3d" data-spinning={spinning} className="viewer-touch relative isolate h-full w-full">
      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 1.5]}
        camera={{ position: VIEWS["trois-quarts"].position, fov: 32 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={["#0a0a0b"]} />
        <fog attach="fog" args={["#0a0a0b", 12, 30]} />
        <Suspense fallback={null}>
          <Turntable spinning={spinning}>
            <Model url={vehicle.modelUrl!} />
            {vehicle.hotspots.map((h) => (
              <HotspotMarker
                key={h.id}
                hotspot={h}
                active={selected?.id === h.id}
                onSelect={(hs) => {
                  setSpinning(false);
                  setSelected(hs);
                }}
              />
            ))}
          </Turntable>
          <LoadedSignal onLoaded={onLoaded} />
        </Suspense>
        <ContactShadows position={[0, 0.001, 0]} opacity={0.75} scale={14} blur={2.4} far={3} frames={spinning ? Infinity : 60} />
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
          enableZoom={false}
          minDistance={0.3}
          maxDistance={16}
          maxPolarAngle={Math.PI / 2.05}
          minPolarAngle={coarse ? Math.PI / 2.6 : 0}
          target={[0, 0.6, 0]}
          onStart={() => {
            setSpinning(false);
            setRequest(null);
          }}
        />
        <InitialFraming controls={controls} />
        <CameraRig request={request} controls={controls} />
      </Canvas>

      {!loaded ? (
        <div className="pointer-events-none absolute inset-0">
          {poster}
          <div className="absolute inset-x-0 top-0 h-0.5 bg-white/10">
            <div className="h-full bg-champagne transition-[width] duration-300" style={{ width: `${Math.max(progress, 4)}%` }} />
          </div>
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-44 z-30 flex justify-center gap-2 px-4 md:bottom-28" role="group" aria-label="Angles de vue">
        {(Object.keys(VIEWS) as CameraView[]).map((v) => (
          <button
            key={v}
            type="button"
            aria-label={VIEWS[v].label}
            aria-pressed={request?.view === v}
            onClick={() => selectView(v)}
            className={`min-h-11 rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.2em] backdrop-blur transition ${
              request?.view === v ? "border-champagne bg-champagne text-ink" : "border-white/20 bg-black/40 text-ivory hover:border-champagne"
            }`}
          >
            {VIEWS[v].short}
          </button>
        ))}
      </div>

      {selected ? (
        <div data-testid="hotspot-detail" role="dialog" aria-label={selected.label} className="absolute bottom-60 left-4 right-4 z-40 max-w-sm rounded-sm border border-champagne/30 bg-ink/90 p-5 pr-14 backdrop-blur md:bottom-44 md:left-10 md:right-auto">
          <button type="button" autoFocus onClick={() => setSelected(null)} aria-label="Fermer" className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-xl text-mist hover:text-ivory">×</button>
          <p className="font-display text-2xl text-ivory">{selected.label}</p>
          <p className="mt-2 text-sm font-light text-mist">{selected.description}</p>
        </div>
      ) : null}
    </div>
  );
}
