// The bar, the smooth scroll and the copy buttons. The page is complete
// without this script.
(() => {
  const bar = document.querySelector(".bar");

  // The browser restores the place in the page around the load event.
  addEventListener("load", () => {
    setTimeout(() => document.documentElement.classList.add("loaded"), 300);
  });

  // The bar turns to glass at the first scroll.
  const glaze = () => bar.classList.toggle("clear", scrollY < 12);
  addEventListener("scroll", glaze, { passive: true });
  glaze();

  // It shows the name only while the large wordmark is out of view.
  new IntersectionObserver(
    (entries) => bar.classList.toggle("at-top", entries.at(-1).isIntersecting),
    { rootMargin: "-60px 0px 0px" },
  ).observe(document.querySelector(".word"));

  for (const button of document.querySelectorAll("[data-copy]")) {
    if (!navigator.clipboard) {
      button.hidden = true;
      continue;
    }
    const text = document.getElementById(button.dataset.copy);
    const status = button.nextElementSibling;
    let reset;
    button.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(text.textContent);
        button.classList.add("done");
        status.textContent = "Copied";
      } catch {
        // Selected, the text can still be copied by hand.
        getSelection().selectAllChildren(text);
        status.textContent = "Not copied: the text is selected instead";
      }
      reset = setTimeout(() => {
        button.classList.remove("done");
        status.textContent = "";
      }, 1600);
    });
  }
})();
