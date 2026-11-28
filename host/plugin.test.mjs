import assert from "node:assert/strict";
import test from "node:test";
import plugin from "./plugin.js";

/** A data.win of the given chunks, read by range as a host offers it. */
function dataWin(chunks) {
  const parts = chunks.map(([name, size]) => {
    const chunk = new Uint8Array(8 + size);
    chunk.set(new TextEncoder().encode(name));
    new DataView(chunk.buffer).setUint32(4, size, true);
    return chunk;
  });
  const bytes = new Uint8Array(8 + parts.reduce((n, p) => n + p.length, 0));
  bytes.set(new TextEncoder().encode("FORM"));
  new DataView(bytes.buffer).setUint32(4, bytes.length - 8, true);
  parts.reduce((at, p) => (bytes.set(p, at), at + p.length), 8);
  const file = { path: "data.win", size: bytes.length, read: async () => bytes, readRange: async (a, b) => bytes.subarray(a, b) };
  return { files: [file] };
}

test("takes a data.win with code, declines a YYC one, whose CODE chunk is empty", async () => {
  assert.equal((await plugin.accepts(dataWin([["GEN8", 16], ["CODE", 4]])))?.confidence, "exact");
  assert.equal(await plugin.accepts(dataWin([["GEN8", 16], ["CODE", 0]])), null);
});
