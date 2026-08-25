import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const homeSource = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
const routerSource = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");

const removedSoloTerms = ["createSoloTestRoom", "testBotGuess", "testMode", "testRole", "soloRole", "單人測試模式"];

describe("正式多人部署契約", () => {
  it("首頁保留建立與加入房間流程，且不公開單人測試入口", () => {
    expect(homeSource).toContain("trpc.game.createRoom.useMutation");
    expect(homeSource).toContain("trpc.game.joinRoom.useMutation");
    for (const term of removedSoloTerms) expect(homeSource).not.toContain(term);
  });

  it("後端只提供正式多人建立房間流程", () => {
    expect(routerSource).toContain("createRoom:");
    expect(routerSource).toContain("joinRoom:");
    for (const term of removedSoloTerms.slice(0, 5)) expect(routerSource).not.toContain(term);
  });
});
