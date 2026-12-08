import { test } from "node:test";
import assert from "node:assert/strict";
import { applyElo, expected, kFactor, seedElo } from "./duels";
import { ELO_START, continentOf, flagEmoji, formatRuntime, starsText } from "@claquete/shared";

test("expectativa Elo é simétrica e 0.5 no empate", () => {
  assert.equal(expected(1500, 1500), 0.5);
  assert.ok(Math.abs(expected(1600, 1400) + expected(1400, 1600) - 1) < 1e-12);
});

test("vencedor ganha e perdedor perde a mesma quantidade com K igual", () => {
  const r = applyElo({ elo: 1500, matches: 10 }, { elo: 1500, matches: 10 });
  assert.equal(r.winner - 1500, 1500 - r.loser);
  assert.ok(r.winner > 1500);
});

test("zebra rende mais pontos que favorito", () => {
  const zebra = applyElo({ elo: 1400, matches: 20 }, { elo: 1600, matches: 20 });
  const fav = applyElo({ elo: 1600, matches: 20 }, { elo: 1400, matches: 20 });
  assert.ok(zebra.winner - 1400 > fav.winner - 1600);
});

test("K diminui com experiência", () => {
  assert.ok(kFactor(0) > kFactor(10));
  assert.ok(kFactor(10) > kFactor(50));
});

test("nota inicial puxa o Elo de partida", () => {
  assert.equal(seedElo(null), ELO_START);
  assert.ok(seedElo(10) > seedElo(1));
});

test("helpers compartilhados", () => {
  assert.equal(starsText(7), "★★★½");
  assert.equal(starsText(10), "★★★★★");
  assert.equal(starsText(null), "");
  assert.equal(formatRuntime(130), "2h10");
  assert.equal(formatRuntime(45), "45min");
  assert.equal(formatRuntime(120), "2h");
  assert.equal(flagEmoji("BR"), "🇧🇷");
  assert.equal(flagEmoji("SU"), "🏳️");
  assert.equal(continentOf("BR"), "América do Sul");
  assert.equal(continentOf("JP"), "Ásia");
  assert.equal(continentOf("ZZ"), "Outros");
});
