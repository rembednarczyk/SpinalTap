/** What a browser tells of itself; `userAgentData` only in Chrome and its kin. */
export interface BrowserSelf {
  readonly userAgent: string;
  readonly userAgentData?: { readonly brands: readonly { readonly brand: string; readonly version: string }[] };
}

/** By the mark in `userAgent`, those that also carry Chrome's or Safari's first. */
const MARKS: readonly (readonly [RegExp, string])[] = [
  [/SamsungBrowser\/(\d+)/, "Samsung Internet"],
  [/Edg(?:A|iOS)?\/(\d+)/, "Edge"],
  [/OPR\/(\d+)/, "Opera"],
  [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
  [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
  [/Version\/(\d+)[^ ]* (?:Mobile\/\w+ )?Safari/, "Safari"],
];
const WEBVIEW = "WebView";

/**
 * "Chrome 143", "Chrome 143 WebView", "?" of one it does not know: only for the header of `?koszt=`, to compare runs of the
 * same one. The name a browser gives itself (Brave) goes before the marks, which say Chrome of every kin of it.
 */
export const browserName = ({ userAgent, userAgentData }: BrowserSelf): string => {
  const brands = userAgentData?.brands ?? [];
  const view = userAgent.includes("; wv)") || brands.some(({ brand }) => brand.includes(WEBVIEW));
  // The list also holds the engine and an invented name ("Not_A Brand"), there so that no page counts on the list.
  const own = brands.find(({ brand }) => !/^Chromium$|Not.*Brand/.test(brand) && !brand.includes(WEBVIEW));
  const mark = MARKS.flatMap(([at, name]) => {
    const version = at.exec(userAgent)?.[1];
    return version ? [`${name} ${version}`] : [];
  })[0];
  const name = own ? `${own.brand.replace("Google ", "").replace("Microsoft ", "")} ${own.version}` : (mark ?? "?");
  return view ? `${name} ${WEBVIEW}` : name;
};
