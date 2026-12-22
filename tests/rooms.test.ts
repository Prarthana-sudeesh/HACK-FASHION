import { describe, expect, it } from "vitest";
import { roomForPath } from "@/lib/rooms";

describe("roomForPath", () => {
  it("maps pages to their studio room", () => {
    expect(roomForPath("/closet")?.id).toBe("wardrobe");
    expect(roomForPath("/closet/buy")?.id).toBe("styling");
    expect(roomForPath("/inspire")?.id).toBe("styling");
    expect(roomForPath("/colour/consultation")?.id).toBe("colour");
    expect(roomForPath("/trends")?.id).toBe("trends");
    expect(roomForPath("/thrift")?.id).toBe("thrift");
    expect(roomForPath("/")).toBeNull();
  });
});
