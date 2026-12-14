(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.querySelector(".site-header");

  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  let revealObserver = null;

  const observeReveal = (node) => {
    if (reduced || !("IntersectionObserver" in window)) {
      node.classList.add("is-visible");
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
      );
    }

    revealObserver.observe(node);
  };

  document.querySelectorAll(".reveal").forEach(observeReveal);

  const stage = document.querySelector("[data-tilt]");
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  if (stage && !reduced && finePointer) {
    const reset = () => {
      stage.style.setProperty("--tilt-x", "0deg");
      stage.style.setProperty("--tilt-y", "0deg");
    };

    stage.addEventListener("pointermove", (event) => {
      const rect = stage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      stage.style.setProperty("--tilt-y", `${(x * 8).toFixed(2)}deg`);
      stage.style.setProperty("--tilt-x", `${(-y * 6).toFixed(2)}deg`);
    });

    stage.addEventListener("pointerleave", reset);
    stage.addEventListener("pointercancel", reset);
  }

  const maybach = document.querySelector("[data-maybach]");
  const maybachFloat = maybach?.querySelector("[data-maybach-float]");
  const maybachHours = maybach?.querySelector("[data-maybach-hours]");
  const maybachMinutes = maybach?.querySelector("[data-maybach-minutes]");

  if (maybach) {
    const updateMaybachClock = () => {
      const now = new Date();
      if (maybachHours) {
        maybachHours.textContent = String(now.getHours()).padStart(2, "0");
      }
      if (maybachMinutes) {
        maybachMinutes.textContent = String(now.getMinutes()).padStart(2, "0");
      }
    };

    updateMaybachClock();
    window.setInterval(updateMaybachClock, 1000);

    const header = document.querySelector(".site-header");
    const margin = 18;
    let x = 0;
    let y = 0;
    let vx = -42;
    let vy = 28;
    let lastFrame = 0;

    const bounds = () => {
      const top = (header?.getBoundingClientRect().bottom || 0) + 8;
      return {
        minX: margin,
        maxX: Math.max(margin, window.innerWidth - maybach.offsetWidth - margin),
        minY: Math.max(margin, top),
        maxY: Math.max(top, window.innerHeight - maybach.offsetHeight - margin),
      };
    };

    const place = () => {
      const tilt = Math.max(-1.2, Math.min(1.2, vx / 38));
      maybach.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
    };

    const park = () => {
      const area = bounds();
      x = area.maxX;
      y = area.maxY;
      place();
      maybach.classList.add("is-ready");
    };

    if (reduced) {
      park();
      window.addEventListener("resize", park);
    } else {
      const area = bounds();
      x = area.maxX - 34;
      y = area.minY + 24;

      window.addEventListener("resize", () => {
        const next = bounds();
        x = Math.min(Math.max(x, next.minX), next.maxX);
        y = Math.min(Math.max(y, next.minY), next.maxY);
        place();
      });

      const step = (time) => {
        if (!lastFrame) lastFrame = time;
        const delta = Math.min((time - lastFrame) / 1000, 0.05);
        lastFrame = time;

        x += vx * delta;
        y += vy * delta;

        const next = bounds();
        let bounced = false;

        if (x <= next.minX) {
          x = next.minX;
          vx = Math.abs(vx);
          bounced = true;
        } else if (x >= next.maxX) {
          x = next.maxX;
          vx = -Math.abs(vx);
          bounced = true;
        }

        if (y <= next.minY) {
          y = next.minY;
          vy = Math.abs(vy);
          bounced = true;
        } else if (y >= next.maxY) {
          y = next.maxY;
          vy = -Math.abs(vy);
          bounced = true;
        }

        if (bounced && maybachFloat) {
          maybachFloat.classList.remove("is-boing");
          void maybachFloat.offsetWidth;
          maybachFloat.classList.add("is-boing");
        }

        place();
        requestAnimationFrame(step);
      };

      place();
      maybach.classList.add("is-ready");
      requestAnimationFrame(step);
    }
  }

  const HOME_BASE = "https://vvproxyfan.github.io/axxlauncher-homes/";
  const homesGrid = document.getElementById("homes-grid");
  const homesCount = document.querySelector("[data-homes-count]");

  const fallbackHomes = [
    {
      slug: "ledger",
      title: "Ledger",
      author: "Axx",
      description:
        "A tactile hardware-wallet home screen with an OLED app grid, a swinging cover, and six apps that feel like physical keys.",
      tags: ["Device", "Monochrome", "Tactile"],
      preview: "homes/ledger/preview.png",
    },
    {
      slug: "starter",
      title: "Axx Starter",
      author: "Axx",
      description:
        "The quiet default: oversized type, four apps, a transparent wallpaper, and gestures that stay out of the way.",
      tags: ["Minimal", "Type", "Starter"],
      preview: "homes/starter/preview.png",
    },
  ];

  const assetUrl = (path) =>
    /^https?:\/\//i.test(path) ? path : HOME_BASE + path.replace(/^\/+/, "");

  const makeHomeCard = (home) => {
    const slug = encodeURIComponent(home.slug);
    const href = `${HOME_BASE}#${slug}`;

    const card = document.createElement("article");
    card.className = "home-card reveal";

    const preview = document.createElement("a");
    preview.className = "home-preview";
    preview.href = href;
    preview.target = "_blank";
    preview.rel = "noreferrer";
    preview.setAttribute("aria-label", `Open ${home.title} in Axx Homes`);

    const image = document.createElement("img");
    image.src = assetUrl(home.preview);
    image.alt = `${home.title} coded home screen`;
    image.loading = "lazy";
    image.decoding = "async";
    preview.appendChild(image);

    const info = document.createElement("div");
    info.className = "home-info";

    const topline = document.createElement("div");
    topline.className = "home-topline";

    const title = document.createElement("h3");
    title.textContent = home.title;

    const author = document.createElement("span");
    author.className = "home-author";
    author.textContent = `by ${home.author}`;
    topline.append(title, author);

    const description = document.createElement("p");
    description.className = "home-description";
    description.textContent = home.description;

    const tags = document.createElement("ul");
    tags.className = "home-tags";
    home.tags.forEach((tag) => {
      const item = document.createElement("li");
      item.textContent = tag;
      tags.appendChild(item);
    });

    const link = document.createElement("a");
    link.className = "home-link";
    link.href = href;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "View home ↗";

    info.append(topline, description, tags, link);
    card.append(preview, info);
    return card;
  };

  const renderHomes = (homes) => {
    if (!homesGrid) return;
    const cards = homes.map(makeHomeCard);
    homesGrid.replaceChildren(...cards);
    cards.forEach(observeReveal);
    if (homesCount) {
      homesCount.textContent = `${homes.length} ${homes.length === 1 ? "home" : "homes"} on the shelf`;
    }
  };

  if (homesGrid) {
    const source = homesGrid.dataset.homesSource;
    fetch(source, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        const homes = Array.isArray(data.homes) ? data.homes : [];
        if (!homes.length) throw new Error("No homes found");
        renderHomes(homes);
      })
      .catch(() => renderHomes(fallbackHomes));
  }

  const setText = (selector, value) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = value;
  };

  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatSize = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB APK`;

  fetch("https://api.github.com/repos/vvproxyfan/axxlauncher/releases/latest", {
    headers: { Accept: "application/vnd.github+json" },
  })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((release) => {
      if (release.tag_name) setText("[data-release-version]", release.tag_name);
      if (release.published_at) {
        setText("[data-release-date]", formatDate(release.published_at));
      }
      if (release.html_url) {
        const notes = document.querySelector("[data-release-notes]");
        if (notes) notes.href = release.html_url;
      }

      const apk = (release.assets || []).find((asset) => /\.apk$/i.test(asset.name));
      if (apk) {
        if (apk.size) setText("[data-release-size]", formatSize(apk.size));
        if (apk.digest) {
          setText("[data-release-sha]", apk.digest.replace(/^sha256:/i, ""));
        }
        const download = document.querySelector("[data-release-download]");
        if (download && apk.browser_download_url) {
          download.href = apk.browser_download_url;
        }
      }

      const bodyLines = (release.body || "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const summary = bodyLines.find((line) => !line.startsWith("- "));
      if (summary) setText("[data-release-summary]", summary);

      const bullets = bodyLines.filter((line) => line.startsWith("- "));
      if (bullets.length) {
        const list = document.querySelector("[data-release-list]");
        if (list) {
          list.replaceChildren(
            ...bullets.map((line) => {
              const item = document.createElement("li");
              item.textContent = line.slice(2);
              return item;
            })
          );
        }
      }
    })
    .catch(() => {});
})();
