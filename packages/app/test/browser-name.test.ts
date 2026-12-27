import { describe, expect, it } from "vitest";
import { browserName } from "../src/browser-name";

/** The browser in the header of `?koszt=`: its name, its main version and whether it is a WebView. */

const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
const brands = (...names: readonly string[]) => ({ brands: names.map((brand) => ({ brand, version: brand.startsWith("Not") ? "24" : "143" })) });

describe("the browser's name", () => {
  it.each([
    [`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, "Chrome 143"],
    [`${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, "Samsung Internet 29"],
    [`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/142.0.0.0`, "Edge 142"],
    [`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36 OPR/92.0.0.0`, "Opera 92"],
    ["Mozilla/5.0 (Android 15; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0", "Firefox 145"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1", "Safari 18"],
    ["Mozilla/5.0 (Linux; Android 16; X Build/Y; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.34 Mobile Safari/537.36", "Chrome 143 WebView"],
    ["something else", "?"],
  ])("of %s", (userAgent, name) => {
    expect(browserName({ userAgent })).toBe(name);
  });

  it("is the one it gives itself where its marks say Chrome, wherever it stands in the list", () => {
    const userAgent = `${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`;
    const of = (...names: readonly string[]) => browserName({ userAgent, userAgentData: brands(...names) });
    expect([of("Not_A Brand", "Chromium", "Brave"), of("Google Chrome", "Not;A=Brand", "Chromium"), of("Chromium", "Microsoft Edge", "Not/A)Brand"), of("Chromium", "Not A(Brand")]).toEqual(["Brave 143", "Chrome 143", "Edge 143", "Chrome 143"]);
    expect(of("Android WebView", "Chromium", "Not A(Brand")).toBe("Chrome 143 WebView");
  });

  it("tells no device, system or full version", () => {
    expect(browserName({ userAgent: "Mozilla/5.0 (Linux; Android 16; SM-S931B Build/BP2A; wv) Chrome/143.0.7499.34 Mobile" })).toBe("Chrome 143 WebView");
  });
});
