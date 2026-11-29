import "@testing-library/jest-dom/vitest";

function blockedRequest() {
  return new Error("Unmocked HTTP request blocked in frontend test. Mock the request first.");
}

globalThis.fetch = async () => {
  throw blockedRequest();
};
globalThis.XMLHttpRequest = class {
  constructor() {
    throw blockedRequest();
  }
};

window.fetch = globalThis.fetch;
window.XMLHttpRequest = globalThis.XMLHttpRequest;
