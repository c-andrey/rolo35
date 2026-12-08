import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv, readImport } from "./csv";

test("CSV com aspas, vírgulas e quebra de linha dentro do campo", () => {
  const rows = parseCsv('a,b\n"x, y","linha 1\nlinha 2"\n"com ""aspas""",z\n');
  assert.deepEqual(rows, [["a", "b"], ["x, y", "linha 1\nlinha 2"], ['com "aspas"', "z"]]);
});

test("diary.csv do Letterboxd", () => {
  const csv = "\uFEFFDate,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2024-01-02,Parasite,2019,https://x,4.5,Yes,,2024-01-01\n2024-02-02,Her,2013,https://y,,,,2024-02-01\n";
  const r = readImport(parseCsv(csv));
  assert.equal(r.kind, "diary");
  assert.deepEqual(r.items[0], { title: "Parasite", year: 2019, rating: 9, date: "2024-01-01", rewatch: true, review: null });
  assert.equal(r.items[1].rating, null);
});

test("watchlist.csv do Letterboxd e planilha com ponto e vírgula", () => {
  assert.equal(readImport(parseCsv("Date,Name,Year,Letterboxd URI\n2024-01-01,Alien,1979,https://z\n")).kind, "watchlist");
  const r = readImport(parseCsv("Título;Ano;Nota;Data\nCidade de Deus;2002;10;05/03/2020\n"));
  assert.deepEqual(r.items[0], { title: "Cidade de Deus", year: 2002, rating: 10, date: "2020-03-05", rewatch: false, review: null });
});
