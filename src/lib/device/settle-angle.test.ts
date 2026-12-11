import { settleAngle } from "./settle-angle";

test("revient au tour complet le plus proche", () => {
  expect(settleAngle(0.3)).toBe(0);
  expect(settleAngle(2 * Math.PI - 0.2)).toBeCloseTo(2 * Math.PI);
  expect(settleAngle(-0.4)).toBeCloseTo(0);
  expect(settleAngle(5 * Math.PI + 0.1)).toBeCloseTo(6 * Math.PI);
});
