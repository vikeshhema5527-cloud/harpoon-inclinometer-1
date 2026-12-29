(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#0d2133";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#edf3f8";
    ctx.font = "20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Harpoon Inclinometer", WIDTH / 2, HEIGHT / 2);
  }

  render();
})();
