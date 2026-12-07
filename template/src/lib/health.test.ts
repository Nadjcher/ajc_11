import { expect, test } from "vitest";
import { health } from "./health";

test("health renvoie ok", () => {
  expect(health()).toEqual({ status: "ok" });
});
