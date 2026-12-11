import { shouldUse3D } from "./should-use-3d";

const ok = { webgl: true, reducedMotion: false, deviceMemory: 8, saveData: false };
test("appareil capable", () => expect(shouldUse3D(ok)).toBe(true));
test("sans WebGL", () => expect(shouldUse3D({ ...ok, webgl: false })).toBe(false));
test("la réduction des animations garde la 3D (sans rotation automatique)", () => expect(shouldUse3D({ ...ok, reducedMotion: true })).toBe(true));
test("moins de 4 Go de mémoire", () => expect(shouldUse3D({ ...ok, deviceMemory: 2 })).toBe(false));
test("mode économie de données", () => expect(shouldUse3D({ ...ok, saveData: true })).toBe(false));
test("mémoire inconnue (Safari) reste en 3D", () => expect(shouldUse3D({ ...ok, deviceMemory: undefined })).toBe(true));
