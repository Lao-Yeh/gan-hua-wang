import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CARD_DECK } from "@shared/cards";

const candidateText = readFileSync(new URL("../candidate_100.md", import.meta.url), "utf8");
const rows = [...candidateText.matchAll(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm)].map(([, number, category, term]) => ({
  number: Number(number), category: category.trim(), term: term.trim(),
}));

describe("candidate 100 archive", () => {
  it("保存 100 題且題號、詞語與原始 100 題不重複", () => {
    expect(rows).toHaveLength(100);
    expect(rows.map(row => row.number)).toEqual(Array.from({ length: 100 }, (_, index) => index + 1));
    expect(new Set(rows.map(row => row.term)).size).toBe(100);
    expect(new Set(CARD_DECK.slice(0, 100).map(card => card.term))).not.toEqual(new Set(rows.map(row => row.term)));
    expect(rows.every(row => !CARD_DECK.slice(0, 100).some(card => card.term === row.term))).toBe(true);
  });

  it("分類涵蓋職業、工藝、飲食、藝術、民俗、歷史與語言文化", () => {
    const categories = new Set(rows.map(row => row.category));
    const groups = [
      ["木工", "印刷", "裝幀", "書籍修復", "紡織", "刺繡", "染織", "法律", "醫療", "軟體"],
      ["建築", "台灣工藝", "日本工藝", "版畫", "西洋繪畫", "裝飾藝術", "服飾史"],
      ["咖啡", "葡萄酒", "烘焙", "烹飪", "台灣飲食", "飲食文化"],
      ["劇場", "電影", "台灣戲曲", "台灣音樂", "日本戲劇", "日本傳統藝術", "音樂史"],
      ["台灣民俗", "台灣陣頭", "民俗學", "民間信仰"],
      ["世界遺產", "日本文學", "書籍文化", "中世紀音樂", "中亞音樂", "印度音樂"],
    ];
    expect(groups.every(group => group.some(category => categories.has(category)))).toBe(true);
    expect(categories.size).toBeGreaterThanOrEqual(20);
  });
});
