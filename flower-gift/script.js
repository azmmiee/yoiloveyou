/*
  Add your links here. Keep the quotation marks.
  Example:
  article: "https://your-article-link.com"
  playlist: "https://open.spotify.com/playlist/..."
*/
const GIFT_LINKS = {
  article: "https://azmeee.substack.com/p/bc8df3f8-448b-40e6-9423-2d6719e2303c",
  article2: "https://azmeee.substack.com/p/60b0cb99-544d-4b1a-992d-a1c412a8db1c",
  playlist: "https://open.spotify.com/playlist/51RL72KdLoViFK3wEh8ey3?si=87c2bcbff7c14107&pt=b6219faee56d8c474c2b3a9e6208f2dc"
};

function configureExternalLink(id, url, label) {
  const element = document.getElementById(id);
  if (!element) return;

  if (url && url.trim() !== "") {
    element.href = url;
    element.classList.remove("is-unset");
    element.removeAttribute("aria-disabled");
  } else {
    element.href = "#";
    element.classList.add("is-unset");
    element.setAttribute("aria-disabled", "true");
    element.addEventListener("click", (event) => {
      event.preventDefault();
      alert(`The ${label} link has not been added yet.`);
    });
  }
}

configureExternalLink("articleLink", GIFT_LINKS.article, "first article");
configureExternalLink("articleLink2", GIFT_LINKS.article2, "second article");
configureExternalLink("playlistLink", GIFT_LINKS.playlist, "playlist");

/* ===== Animasi muncul saat di-scroll ===== */
(function () {
  const items = document.querySelectorAll("[data-reveal]");
  if (!items.length) return;

  // kalau browser lama / tidak ada IntersectionObserver, tampilkan semuanya saja
  if (!("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("js");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });

  items.forEach((el) => observer.observe(el));
})();
