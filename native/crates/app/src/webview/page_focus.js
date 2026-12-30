// Tells the app when an extension's page moves the focus into itself on macOS (rscode#2099). In Electron the page is a
// frame of the workbench's document, so an `element.focus()` or `window.focus()` in it takes the focus from the editor,
// as Claude Code's chat does for a mention added from there. WebKit asks the window for the keyboard on an
// `element.focus()` only, and GPUI's window refuses it (native_views.rs `may_take_input`): `document.hasFocus()` stays
// false, so index.html's `trackFocus` reports nothing. Runs in the top frame before
// index.html's script and puts its script at the head of each document `toContentHtml` parses, as edit_context.js does.
(() => {
  const native = window.webkit.messageHandlers.vscodeWebviewHost;
  // The app takes messages of the top frame only, so the content frame posts through this.
  globalThis.__vscodeRequestFocus = () => native.postMessage(JSON.stringify({ channel: 'request-focus', data: null }));
  const install = () => {
    const request = () => {
      const frame = window.frameElement;
      // index.html sets the content's `window.parent` to the content itself.
      const host = frame?.ownerDocument.defaultView;
      // `pending-frame` is still hidden and takes no focus in Electron. index.html itself focuses the content as it
      // handles these messages of the app, which has given the view the keyboard already. The extension's own messages
      // reach the page inside index.html's handler too, on the channel `message`.
      const channel = host?.event?.data?.channel;
      if (frame?.id === 'active-frame' && !document.hasFocus() && channel !== 'focus' && channel !== 'execCommand') {
        host.__vscodeRequestFocus();
      }
    };
    const focusElement = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function focus(...args) {
      focusElement.apply(this, args);
      const active = this.getRootNode().activeElement;
      // `delegatesFocus` focuses an element in this one's shadow root, which its own root reports as this one.
      if (active && active === this) {
        request();
      }
    };
    const focusWindow = window.focus;
    window.focus = function focus() {
      focusWindow.call(window);
      request();
    };
  };
  const parseFromString = DOMParser.prototype.parseFromString;
  DOMParser.prototype.parseFromString = function (text, type) {
    const parsed = parseFromString.call(this, text, type);
    if (type === 'text/html') {
      const script = parsed.createElement('script');
      script.textContent = `(${install})();`;
      parsed.head.prepend(script);
    }
    return parsed;
  };
})();
