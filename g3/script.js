(() => {
  const canvas = document.getElementById("particle-field");
  const ctx = canvas.getContext("2d");
  const startButton = document.getElementById("start-button");
  const opening = document.getElementById("opening");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0, height = 0, particles = [], frame = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(110, Math.floor(width * height / 11500));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: Math.random() * 1.35 + .25, a: Math.random() * .5 + .15,
      speed: Math.random() * .18 + .035, phase: Math.random() * Math.PI * 2
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      const pulse = .65 + Math.sin(frame * .012 + p.phase) * .35;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(211, 190, 151, ${p.a * pulse})`;
      ctx.fill();
      if (!reducedMotion) {
        p.y -= p.speed;
        p.x += Math.sin(frame * .003 + p.phase) * .12;
        if (p.y < -3) { p.y = height + 3; p.x = Math.random() * width; }
      }
    }
    frame++;
    if (!reducedMotion) requestAnimationFrame(draw);
  }

  function start() {
    if (opening.classList.contains("is-leaving")) return;
    opening.classList.add("is-leaving");
    // The game scene will be connected here when its entry point is implemented.
    window.setTimeout(() => {
      window.location.href = "./game.html";
    }, 1050);
  }

  startButton.addEventListener("click", start);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      if (document.activeElement === startButton) return;
      event.preventDefault();
      start();
    }
  });
  window.addEventListener("resize", resize, { passive: true });
  resize();
  draw();
})();
