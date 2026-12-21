export function bindScreen(button: HTMLButtonElement | null) {
  if (!button) return;
  const field = button.closest<HTMLElement>("[data-pond]")!;
  const inert: HTMLElement[] = [];
  const events = new AbortController();
  const options = { signal: events.signal };
  function setMode(on: boolean) {
    if (events.signal.aborted) return;
    if (on === field.hasAttribute("data-expanded")) return;
    field.toggleAttribute("data-expanded", on);
    document.documentElement.toggleAttribute("data-pond-open", on);
    const label = on ? "Exit full screen" : "Full screen";
    button!.setAttribute("aria-label", label);
    button!.title = label;
    if (on) {
      for (
        let node: HTMLElement | null = field;
        node && node !== document.body;
        node = node.parentElement
      ) {
        for (const sibling of node.parentElement!.children) {
          if (
            sibling !== node &&
            sibling instanceof HTMLElement &&
            !sibling.inert
          ) {
            sibling.inert = true;
            inert.push(sibling);
          }
        }
      }
    } else {
      for (const node of inert.splice(0)) node.inert = false;
    }
    button!.focus({ preventScroll: true });
  }
  async function exit() {
    if (document.fullscreenElement === field)
      await document.exitFullscreen().catch(() => {});
    if (document.fullscreenElement !== field) setMode(false);
  }
  button.addEventListener(
    "click",
    async () => {
      if (field.hasAttribute("data-expanded")) return exit();
      if (document.fullscreenEnabled && field.requestFullscreen) {
        try {
          await field.requestFullscreen();
          setMode(document.fullscreenElement === field);
          return;
        } catch {
          /* The in-page view also works when embedding policies prevent full screen. */
        }
      }
      setMode(true);
    },
    options,
  );
  document.addEventListener(
    "fullscreenchange",
    () => setMode(document.fullscreenElement === field),
    options,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && field.hasAttribute("data-expanded")) {
        e.preventDefault();
        void exit();
      }
    },
    options,
  );
  return () => {
    setMode(false);
    events.abort();
    if (document.fullscreenElement === field)
      void document.exitFullscreen().catch(() => {});
  };
}
