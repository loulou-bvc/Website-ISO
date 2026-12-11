export type DeviceCapabilities = {
  webgl: boolean;
  reducedMotion: boolean;
  deviceMemory?: number;
  saveData?: boolean;
};

export function shouldUse3D(c: DeviceCapabilities): boolean {
  if (!c.webgl || c.reducedMotion || c.saveData) return false;
  return c.deviceMemory === undefined || c.deviceMemory >= 4;
}
