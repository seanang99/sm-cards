import { useEffect } from "react";

/**
 * On-screen keyboards cover the page without resizing it. Publishes the
 * covered height as --keyboard-inset, so styles can stay clear of it.
 */
const useKeyboardInset = () => {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) {
      return;
    }
    const root = document.documentElement;
    const update = () => {
      const hidden = root.clientHeight - viewport.height - viewport.offsetTop;
      // Pinch-zoom also shrinks the visual viewport; that is not a keyboard.
      const inset = viewport.scale > 1.01 ? 0 : Math.max(0, hidden);
      root.style.setProperty("--keyboard-inset", `${inset}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--keyboard-inset");
    };
  }, []);
};

export default useKeyboardInset;
