// Roda uma vez quando o servidor sobe: liga a varredura da fila de análise de spoiler (src/server/spoilers.ts).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startSpoilerWorker } = await import("./server/spoilers");
    startSpoilerWorker();
  }
}
