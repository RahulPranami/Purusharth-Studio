/// <reference types="jest" />
import { isDistinctSelfie, type FaceMatchDecision } from "@purusharth/shared";

describe("Mobile Slice 6 face matching & distinct family face", () => {
  it("filters out reported incorrect matches while retaining suggested and confirmed matches", () => {
    const decisions: Record<string, FaceMatchDecision> = {
      p1: "confirmed",
      p2: "reported",
    };
    const photos = [{ id: "p1" }, { id: "p2" }, { id: "p3" }];
    const visible = photos.filter((p) => decisions[p.id] !== "reported");
    expect(visible.map((p) => p.id)).toEqual(["p1", "p3"]);
  });

  it("rejects duplicate family face selfie signatures", () => {
    expect(isDistinctSelfie("sig-1", ["sig-1", "sig-2"])).toBe(false);
    expect(isDistinctSelfie("sig-3", ["sig-1", "sig-2"])).toBe(true);
  });
});
