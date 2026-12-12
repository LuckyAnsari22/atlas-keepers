'use strict';
// Thin wrapper over Forge KVS so logic can be tested with an in-memory fake.
function createStore(kvs) {
  return { get: (k) => kvs.get(k), set: (k, v) => kvs.set(k, v), delete: (k) => kvs.delete(k) };
}
function memoryStore() {
  const m = new Map();
  return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); } };
}
module.exports = { createStore, memoryStore };
