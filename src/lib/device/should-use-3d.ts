export type DeviceCapabilities = {
  webgl: boolean;
  reducedMotion: boolean;
  deviceMemory?: number;
  saveData?: boolean;
};

// La réduction des animations ne coupe pas la 3D : elle supprime seulement la rotation automatique (voir VehicleCanvas).
export function shouldUse3D(c: DeviceCapabilities): boolean {
  if (!c.webgl || c.saveData) return false;
  return c.deviceMemory === undefined || c.deviceMemory >= 4;
}
