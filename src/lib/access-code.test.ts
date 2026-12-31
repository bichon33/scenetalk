import { afterEach, describe, expect, it, vi } from "vitest";
import { isAccessCodeEnabled, verifyAccessCode } from "./access-code";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isAccessCodeEnabled", () => {
  it("is false when APP_ACCESS_CODE is unset", () => {
    vi.stubEnv("APP_ACCESS_CODE", "");
    expect(isAccessCodeEnabled()).toBe(false);
  });

  it("is true when APP_ACCESS_CODE is set", () => {
    vi.stubEnv("APP_ACCESS_CODE", "secret123");
    expect(isAccessCodeEnabled()).toBe(true);
  });
});

describe("verifyAccessCode", () => {
  it("always passes when the feature is off", () => {
    vi.stubEnv("APP_ACCESS_CODE", "");
    expect(verifyAccessCode(undefined)).toBe(true);
    expect(verifyAccessCode("anything")).toBe(true);
  });

  it("accepts the correct code", () => {
    vi.stubEnv("APP_ACCESS_CODE", "secret123");
    expect(verifyAccessCode("secret123")).toBe(true);
  });

  it("rejects a wrong code of the same length", () => {
    vi.stubEnv("APP_ACCESS_CODE", "secret123");
    expect(verifyAccessCode("secret124")).toBe(false);
  });

  it("rejects a wrong code of a different length", () => {
    vi.stubEnv("APP_ACCESS_CODE", "secret123");
    expect(verifyAccessCode("short")).toBe(false);
    expect(verifyAccessCode("a-much-longer-wrong-code")).toBe(false);
  });

  it("rejects missing/empty input", () => {
    vi.stubEnv("APP_ACCESS_CODE", "secret123");
    expect(verifyAccessCode(undefined)).toBe(false);
    expect(verifyAccessCode(null)).toBe(false);
    expect(verifyAccessCode("")).toBe(false);
  });
});
