(function () {
  var root = document.documentElement;
  var topbar = document.querySelector(".top");
  var quiet = document.getElementById("quiet");
  var bar = document.querySelector(".bar");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* Nav sheen follows the pointer even without the film. */
  if (fine.matches && bar) {
    bar.addEventListener("pointermove", function (event) {
      var rect = bar.getBoundingClientRect();
      var x = ((event.clientX - rect.left) / rect.width) * 100;
      var y = ((event.clientY - rect.top) / rect.height) * 100;
      bar.style.setProperty("--sheen-x", clamp(x, 8, 92).toFixed(1) + "%");
      bar.style.setProperty("--sheen-y", clamp(y, 8, 92).toFixed(1) + "%");
    }, { passive: true });
  }

  if (!root.classList.contains("is-film")) {
    initSurfaceOnly();
    return;
  }

  var film = document.getElementById("top");
  var pin = film.querySelector(".film-pin");
  var depth = document.getElementById("depth");
  var floor = document.getElementById("floor");
  var title = document.getElementById("title-block");
  var hint = document.getElementById("hint");
  var rail = document.getElementById("rail");
  var workLink = document.querySelector('a[href="#work"]');
  var narrow = window.matchMedia("(max-width: 760px)");
  var glassNodes = document.querySelectorAll(".card.glass, .plate.glass");

  var cards = [
    {
      el: document.getElementById("work"),
      keys: [
        { t: 0.12, x: 48, y: 80, z: -1180, rx: 24, ry: 28, o: 0 },
        { t: 0.28, x: 0, y: 0, z: 90, rx: 8, ry: -9, o: 1 },
        { t: 0.44, x: 0, y: 0, z: 70, rx: 4, ry: -4, o: 1 },
        { t: 0.6, x: -36, y: -160, z: -540, rx: -14, ry: -20, o: 0 }
      ]
    },
    {
      el: document.getElementById("notes"),
      keys: [
        { t: 0.46, x: -40, y: 90, z: -1180, rx: 20, ry: -26, o: 0 },
        { t: 0.62, x: 0, y: 0, z: 95, rx: 7, ry: 8, o: 1 },
        { t: 0.76, x: 0, y: 0, z: 70, rx: 3, ry: 3, o: 1 },
        { t: 0.9, x: 28, y: -170, z: -500, rx: -12, ry: 18, o: 0 }
      ]
    },
    {
      el: document.getElementById("passes"),
      keys: [
        { t: 0.76, x: 24, y: 100, z: -1080, rx: 18, ry: 20, o: 0 },
        { t: 0.88, x: 0, y: 6, z: 70, rx: 5, ry: -3, o: 1 },
        { t: 1, x: 0, y: -8, z: 36, rx: 2, ry: 0, o: 1 }
      ]
    }
  ];

  var titleKeys = [
    { t: 0, x: 0, y: 0, z: 0, rx: 0, ry: -7, o: 1 },
    { t: 0.14, x: 0, y: -10, z: -24, rx: 2, ry: -8, o: 1 },
    { t: 0.34, x: -28, y: -80, z: -760, rx: 16, ry: -18, o: 0 }
  ];

  var aimX = 0;
  var aimY = 0;
  var tiltX = 0;
  var tiltY = 0;
  var sheenX = 28;
  var sheenY = 18;
  var targetSheenX = 28;
  var targetSheenY = 18;
  var raf = 0;

  if (workLink) {
    workLink.addEventListener("click", function (event) {
      if (!root.classList.contains("is-film")) return;
      event.preventDefault();
      var total = Math.max(1, film.offsetHeight - pin.offsetHeight);
      window.scrollTo({ top: film.offsetTop + total * 0.36, behavior: "smooth" });
    });
  }

  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", requestFrame);

  if (fine.matches) {
    window.addEventListener("pointermove", function (event) {
      aimX = (event.clientX / window.innerWidth - 0.5) * -5;
      aimY = (event.clientY / window.innerHeight - 0.5) * 3.5;
      targetSheenX = clamp((event.clientX / window.innerWidth) * 100, 12, 88);
      targetSheenY = clamp((event.clientY / window.innerHeight) * 100, 10, 70);
      requestFrame();
    }, { passive: true });
  }

  requestFrame();

  function initSurfaceOnly() {
    function sync() {
      if (!quiet || !topbar) return;
      topbar.dataset.surface = quiet.getBoundingClientRect().top <= 70 ? "paper" : "dark";
    }
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
  }

  function requestFrame() {
    if (raf) return;
    raf = requestAnimationFrame(draw);
  }

  function draw() {
    raf = 0;
    var total = Math.max(1, film.offsetHeight - pin.offsetHeight);
    var scrolled = Math.min(total, Math.max(0, -film.getBoundingClientRect().top));
    var t = scrolled / total;
    var mobile = narrow.matches;
    var depthScale = mobile ? 0.62 : 1;
    var turnScale = mobile ? 0.5 : 1;

    tiltX += (aimX - tiltX) * 0.12;
    tiltY += (aimY - tiltY) * 0.12;
    sheenX += (targetSheenX - sheenX) * 0.1;
    sheenY += (targetSheenY - sheenY) * 0.1;

    depth.style.transform = "rotateX(" + tiltY.toFixed(2) + "deg) rotateY(" + tiltX.toFixed(2) + "deg)";

    var travel = mobile ? t * 180 : t * 320;
    floor.style.transform = "rotateX(74deg) translate3d(0," + (-travel).toFixed(1) + "px,0)";

    place(title, sample(titleKeys, t), depthScale, turnScale, false);
    if (hint) hint.style.opacity = String(1 - smooth(clamp((t - 0.02) / 0.1, 0, 1)));
    if (rail) rail.style.transform = "scaleY(" + t.toFixed(4) + ")";

    place(document.getElementById("plate-a"), {
      x: 10 + t * 20,
      y: -10 + t * -40,
      z: -220 - t * 160,
      rx: 16,
      ry: -22 + t * 6,
      o: 0.55
    }, depthScale, turnScale, false);

    place(document.getElementById("plate-b"), {
      x: 8 + t * 12,
      y: 20 + t * -24,
      z: -360 - t * 80,
      rx: 12,
      ry: 18,
      o: 0.4
    }, depthScale, turnScale, false);

    for (var i = 0; i < cards.length; i++) {
      var pose = sample(cards[i].keys, t);
      place(cards[i].el, pose, depthScale, turnScale, true);
      var readable = pose.o > 0.72;
      cards[i].el.style.pointerEvents = readable ? "auto" : "none";
      if (readable) cards[i].el.removeAttribute("inert");
      else cards[i].el.setAttribute("inert", "");
    }

    var sheen = sheenX.toFixed(1) + "%";
    var sheeny = sheenY.toFixed(1) + "%";
    for (var g = 0; g < glassNodes.length; g++) {
      glassNodes[g].style.setProperty("--sheen-x", sheen);
      glassNodes[g].style.setProperty("--sheen-y", sheeny);
    }

    if (quiet && topbar) {
      topbar.dataset.surface = quiet.getBoundingClientRect().top <= 70 ? "paper" : "dark";
    }

    if (
      Math.abs(aimX - tiltX) > 0.05 ||
      Math.abs(aimY - tiltY) > 0.05 ||
      Math.abs(targetSheenX - sheenX) > 0.2 ||
      Math.abs(targetSheenY - sheenY) > 0.2
    ) {
      requestFrame();
    }
  }

  function place(el, pose, depthScale, turnScale, center) {
    if (!el) return;
    var x = (pose.x || 0) * (narrow.matches ? 0.15 : 1);
    var y = pose.y * (narrow.matches ? 0.7 : 1);
    var z = pose.z * depthScale;
    var rx = pose.rx * turnScale;
    var ry = pose.ry * turnScale;
    var shift = center ? "translate(-50%, -50%) " : "";
    el.style.transform = shift + "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px," + z.toFixed(1) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    el.style.opacity = pose.o.toFixed(3);
    el.style.zIndex = String(1000 + Math.round(z));
  }

  function sample(keys, t) {
    if (t <= keys[0].t) return keys[0];
    var last = keys[keys.length - 1];
    if (t >= last.t) return last;
    for (var i = 0; i < keys.length - 1; i++) {
      var a = keys[i];
      var b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        var u = smooth((t - a.t) / (b.t - a.t));
        return {
          x: mix(a.x || 0, b.x || 0, u),
          y: mix(a.y, b.y, u),
          z: mix(a.z, b.z, u),
          rx: mix(a.rx, b.rx, u),
          ry: mix(a.ry, b.ry, u),
          o: mix(a.o, b.o, u)
        };
      }
    }
    return last;
  }

  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
})();
