// The dark color scheme for the text fields of the extension frames on macOS, under a dark or high contrast dark theme
// (rscode#1273). WebKit passes an author's opaque `::selection` background through
// `RenderThemeMac::transformSelectionBackgroundColor`: with a dark appearance it keeps the color at 80% alpha, close to
// Chromium, which draws it as given; otherwise `blendWithWhite` turns it into the translucent color that looks the same
// over white, a dark navy over a dark field. `Document::useDarkAppearance` gives an element the dark appearance only
// when its `color-scheme` holds dark. index.html sets no `color-scheme`, and Chromium does not need one, so the fields
// get it here, at specificity 0, so that an extension's own `color-scheme` wins. index.html's theme classes on the
// content body switch it with the theme. Runs in the top frame before index.html's script and puts the rule at the
// head of each document `toContentHtml` parses, as edit_context.js puts its script there.
(() => {
  const rule = ':where(body.vscode-dark, body.vscode-high-contrast:not(.vscode-high-contrast-light)) :where(input, textarea, [contenteditable]:not([contenteditable="false"])) { color-scheme: dark; }';
  const parseFromString = DOMParser.prototype.parseFromString;
  DOMParser.prototype.parseFromString = function (text, type) {
    const parsed = parseFromString.call(this, text, type);
    if (type === 'text/html') {
      const style = parsed.createElement('style');
      style.textContent = rule;
      parsed.head.prepend(style);
    }
    return parsed;
  };
})();
