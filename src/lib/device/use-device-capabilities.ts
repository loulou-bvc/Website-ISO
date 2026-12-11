"use client";

import { useEffect, useState } from "react";
import type { DeviceCapabilities } from "./should-use-3d";

type NavigatorExtras = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function useDeviceCapabilities(): DeviceCapabilities | null {
  const [caps, setCaps] = useState<DeviceCapabilities | null>(null);
  useEffect(() => {
    const nav = navigator as NavigatorExtras;
    setCaps({
      webgl: detectWebGL(),
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      deviceMemory: nav.deviceMemory,
      saveData: nav.connection?.saveData,
    });
  }, []);
  return caps;
}
