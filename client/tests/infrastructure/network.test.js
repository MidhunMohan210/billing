import { expect, it } from "vitest";
import { api } from "@/api/api";

it("blocks unmocked fetch and Axios requests", async () => {
  await expect(fetch("/api/unmocked")).rejects.toThrow("Unmocked HTTP request blocked in frontend test");
  await expect(api.get("/api/unmocked")).rejects.toThrow("Unmocked HTTP request blocked in frontend test");
});
