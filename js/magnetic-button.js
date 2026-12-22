// Magnetic Stretch Button.
// Сама кнопка не трансформируется: её границы стабильны, поэтому расчёт положения
// курсора не «дрожит». Фон тянется по X, текст не искажается.
(function () {
  const PRESS_SCALE = 0.07;   // увеличение при зажатии
  const HOVER_PX = 10;        // растяжение при наведении
  const PRESS_PX = 26;        // растяжение при зажатии
  const STIFFNESS = 320, DAMPING = 20, STEP = 1 / 240;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function attach(el) {
    if (el.querySelector(".btn-bg")) return;
    const bg = document.createElement("span");
    const label = document.createElement("span");
    bg.className = "btn-bg";
    label.className = "btn-label";
    label.append(...el.childNodes);
    el.append(bg, label);

    const press = { x: 0, v: 0, to: 0 };
    const pull = { x: 0, v: 0, to: 0 };   // px: минус — влево, плюс — вправо
    let raf = 0, last = 0, left = 0, width = 1, height = 1, radius = 0, pointer = null;

    function measure() {
      const r = el.getBoundingClientRect();
      left = r.left; width = r.width || 1; height = r.height || 1; radius = height / 2;
    }
    function step(s) {
      s.v += ((s.to - s.x) * STIFFNESS - s.v * DAMPING) * STEP;
      s.x += s.v * STEP;
    }
    function draw() {
      const zoom = 1 + press.x * PRESS_SCALE;
      const sx = 1 + Math.abs(pull.x) / width;
      bg.style.transform = `translateX(${pull.x / 2}px) scale(${zoom * sx}, ${zoom})`;
      bg.style.borderRadius = `${radius / sx}px / ${radius}px`;   // углы остаются круглыми
      label.style.transform = `translateX(${pull.x * 0.35}px) scale(${zoom})`;
    }
    function frame(now) {
      let dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (; dt > 0; dt -= STEP) { step(press); step(pull); }
      const resting = [press, pull].every(s => Math.abs(s.to - s.x) < 0.002 && Math.abs(s.v) < 0.02);
      if (resting) { press.x = press.to; pull.x = pull.to; press.v = pull.v = 0; raf = 0; }
      draw();
      if (!resting) raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (reduced.matches) {
        press.x = press.to = pull.x = pull.to = press.v = pull.v = 0;
        draw();
      } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    // Только горизонталь: clientY намеренно не используется.
    function aim(clientX) {
      const d = (clientX - left) / width * 2 - 1;
      pull.to = Math.max(-1, Math.min(1, d)) * (pointer === null ? HOVER_PX : PRESS_PX);
      wake();
    }
    function rest() { press.to = 0; pull.to = 0; wake(); }

    function onMove(e) { if (e.pointerId === pointer) { measure(); aim(e.clientX); } }
    function release(e) {
      if (e && e.pointerId !== pointer) return;
      pointer = null;
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
      removeEventListener("blur", onBlur);
      rest();
    }
    function onBlur() { release(); }

    el.addEventListener("pointerdown", e => {
      if (el.disabled || pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      press.to = 1;
      measure(); aim(e.clientX);
      addEventListener("pointermove", onMove);
      addEventListener("pointerup", release);
      addEventListener("pointercancel", release);
      addEventListener("blur", onBlur);
    });
    el.addEventListener("pointermove", e => {
      if (pointer === null && e.pointerType === "mouse" && !el.disabled) { measure(); aim(e.clientX); }
    });
    el.addEventListener("pointerleave", () => { if (pointer === null) rest(); });
    el.addEventListener("contextmenu", e => { if (pointer !== null) e.preventDefault(); });

    // Клавиатура получает тот же отклик, но без растяжения.
    el.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !el.disabled) { press.to = 1; wake(); } });
    el.addEventListener("keyup", () => { if (pointer === null) rest(); });
    el.addEventListener("blur", () => { if (pointer === null) rest(); });
  }

  window.attachMagnetic = attach;
  document.querySelectorAll(".btn").forEach(attach);
})();
