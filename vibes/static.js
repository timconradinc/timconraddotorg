(() => {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 160;
  const ctx = tile.getContext("2d");
  if (!ctx) return;

  const colors = ["#00eeff", "#ff1caa", "#702bff", "#ffe84f", "#130329", "#170437"];
  for (let y = 0; y < tile.height; y++) {
    for (let x = 0; x < tile.width; x += 2) {
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.fillRect(x, y, 2, 1);
    }
  }
  document.querySelector(".vibes").style.setProperty("--noise", `url(${tile.toDataURL()})`);
})();
