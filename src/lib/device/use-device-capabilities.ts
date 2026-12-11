"use client";

import { useSyncExternalStore } from "react";
import type { DeviceCapabilities } from "./should-use-3d";

type NavigatorExtras = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

let cached: DeviceCapabilities | null = null;

function getSnapshot(): DeviceCapabilities {
  if (!cached) {
    const nav = navigator as NavigatorExtras;
    cached = {
      webgl: detectWebGL(),
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      deviceMemory: nav.deviceMemory,
      saveData: nav.connection?.saveData,
    };
  }
  return cached;
}

const subscribe = () => () => {};

/** null côté serveur et au premier rendu d'hydratation, puis les capacités réelles de l'appareil. */
export function useDeviceCapabilities(): DeviceCapabilities | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
