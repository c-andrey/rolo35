import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, isoWeek, levelFor, missionsForWeek } from "./game";

test("níveis: limites e progresso", () => {
  assert.equal(levelFor(0).level, 1);
  assert.equal(levelFor(59).title, "Figurante");
  assert.equal(levelFor(60).title, "Plateia");
  const l = levelFor(400);
  assert.equal(l.title, "Pipoqueiro");
  assert.equal(l.next, 500);
  assert.equal(l.progress, 0.5);
  const top = LEVELS[LEVELS.length - 1].min;
  assert.equal(levelFor(top).title, "Lenda do escurinho");
  assert.equal(levelFor(top + 2500).level, LEVELS.length + 2);
  assert.match(levelFor(top + 2500).title, /★★$/);
});

test("semana ISO (segunda a domingo, virada de ano)", () => {
  assert.equal(isoWeek("2026-12-07"), "2026-W50"); // segunda
  assert.equal(isoWeek("2026-12-13"), "2026-W50"); // domingo
  assert.equal(isoWeek("2026-12-14"), "2026-W51");
  assert.equal(isoWeek("2027-01-01"), "2026-W53"); // sexta: ainda é a última semana de 2026
  assert.equal(isoWeek("2025-12-29"), "2026-W01");
});

test("missões: 3 distintas, iguais para a mesma semana e variando entre semanas", () => {
  const a = missionsForWeek("2026-W50").map((m) => m.key);
  assert.equal(new Set(a).size, 3);
  assert.deepEqual(missionsForWeek("2026-W50").map((m) => m.key), a);
  const weeks = Array.from({ length: 8 }, (_, i) => missionsForWeek(`2027-W${String(i + 1).padStart(2, "0")}`).map((m) => m.key).join());
  assert.ok(new Set(weeks).size >= 6);
});
