const $ = (id) => document.getElementById(id);

// snow (drawn in front of every page)
const cv = $("snow"),
  cx = cv.getContext("2d");
let fl = [];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function rs() {
  cv.width = innerWidth;
  cv.height = innerHeight;
  const n =
    Math.min(240, Math.floor((innerWidth * innerHeight) / 6500)) >>
    (calm ? 1 : 0);
  fl = Array.from({ length: n }, () => {
    const z = Math.random();
    return {
      x: Math.random() * cv.width,
      y: Math.random() * cv.height,
      r: z * 3.2 + 0.8,
      s: (z * 1.5 + 0.5) * (calm ? 0.5 : 1),
      d: Math.random() * 6.28,
      w: Math.random() * 0.02 + 0.005,
      o: z * 0.5 + 0.4,
    };
  });
}
addEventListener("resize", rs);
rs();
(function snowLoop() {
  cx.clearRect(0, 0, cv.width, cv.height);
  cx.fillStyle = "#fff";
  cx.shadowColor = "#bfe3ff";
  cx.shadowBlur = 6;
  for (const f of fl) {
    f.y += f.s;
    f.d += f.w;
    f.x += Math.sin(f.d) * 0.7 + 0.25;
    if (f.y > cv.height + 6) {
      f.y = -6;
      f.x = Math.random() * cv.width;
    }
    if (f.x > cv.width + 6) f.x = -6;
    cx.globalAlpha = f.o;
    cx.beginPath();
    cx.arc(f.x, f.y, f.r, 0, 6.283);
    cx.fill();
  }
  requestAnimationFrame(snowLoop);
})();
const USER = "ITCC22.1A",
  PASS = "cyberops";
let sessionId = null,
  expires = 0,
  tick = null;
function show(id) {
  ["v1", "vE", "v2", "xmas"].forEach((v) =>
    $(v).classList.toggle("hidden", v !== id),
  );
  document.body.classList.toggle("xmas-on", id === "xmas");
}
async function api(path, body) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok)
    throw new Error(d.error || "Something went wrong. Please try again.");
  return d;
}
function startTimer(sec) {
  expires = Date.now() + sec * 1000;
  clearInterval(tick);
  tick = setInterval(() => {
    const s = Math.max(0, Math.round((expires - Date.now()) / 1000));
    $("tm").textContent = s
      ? `Expires in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
      : "Code expired";
  }, 500);
}
// Step 1: username + password
$("b1").onclick = async () => {
  if (!$("u").value.trim() || !$("p").value) {
    $("e1").textContent = "Enter your username and password.";
    return;
  }
  $("b1").disabled = true;
  $("e1").textContent = "";
  try {
    const d = await api("login", {
      username: $("u").value.trim(),
      password: $("p").value,
    });
    sessionId = d.sessionId;
    show("vE");
    $("em").focus();
  } catch (e) {
    $("e1").textContent = e.message;
  }
  $("b1").disabled = false;
};
// Step 2: email
$("bE").onclick = async () => {
  const em = $("em").value.trim();
  if (!/^\S+@\S+\.\S+$/.test(em)) {
    $("eE").textContent = "Enter a valid email address.";
    return;
  }
  $("bE").disabled = true;
  $("eE").textContent = "Sending code…";
  try {
    const d = await api("send-code", { sessionId, email: em });
    $("eE").textContent = "";
    $("e2").textContent = "";
    $("o").value = "";
    $("sub2").textContent =
      "Step 3 of 3 · Enter the 6-digit code we emailed to " + em + ".";
    show("v2");
    startTimer(d.expiresIn);
    $("o").focus();
  } catch (e) {
    $("eE").textContent = e.message;
  }
  $("bE").disabled = false;
};
$("bkE").onclick = () => {
  show("v1");
  sessionId = null;
  $("e1").textContent = "";
};
// Step 3: code
$("rs").onclick = async () => {
  try {
    const d = await api("resend", { sessionId });
    startTimer(d.expiresIn);
    $("e2").textContent = "A new code was sent.";
  } catch (e) {
    $("e2").textContent = e.message;
  }
};
$("bk").onclick = () => {
  show("vE");
  clearInterval(tick);
  $("tm").textContent = "";
};
$("b2").onclick = async () => {
  try {
    await api("verify", { sessionId, code: $("o").value.trim() });
    clearInterval(tick);
    show("xmas");
    startXmas();
  } catch (e) {
    $("e2").textContent = e.message;
  }
};
$("lo").onclick = () => {
  stopMusic();
  sessionId = null;
  show("v1");
  $("p").value = "";
  $("o").value = "";
};

// decorations
function buildLights() {
  const c = ["#ff3b3b", "#ffd23f", "#3bff6b", "#3bd4ff", "#ff3bd4"];
  for (let i = 0; i < 20; i++) {
    const l = document.createElement("i");
    l.style.background = c[i % 5];
    l.style.color = c[i % 5];
    l.style.animationDelay = i * 0.15 + "s";
    $("lights").appendChild(l);
  }
}
buildLights();
function startXmas() {
  if (!$("stars").children.length) {
    for (let i = 0; i < 60; i++) {
      const s = document.createElement("i");
      s.style.left = Math.random() * 100 + "%";
      s.style.top = Math.random() * 60 + "%";
      s.style.animationDelay = Math.random() * 2 + "s";
      $("stars").appendChild(s);
    }
  }
  playMusic();
}

// synthesized "Jingle Bells" (public domain) + bass, looped
let ac,
  playing = false,
  loopT;
const N = {
  C: 261.63,
  D: 293.66,
  E: 329.63,
  F: 349.23,
  G: 392,
  A: 440,
  B: 493.88,
  C5: 523.25,
};
const mel = [
  ["E", 1],
  ["E", 1],
  ["E", 2],
  ["E", 1],
  ["E", 1],
  ["E", 2],
  ["E", 1],
  ["G", 1],
  ["C", 1.5],
  ["D", 0.5],
  ["E", 4],
  ["F", 1],
  ["F", 1],
  ["F", 1.5],
  ["F", 0.5],
  ["F", 1],
  ["E", 1],
  ["E", 1],
  ["E", 0.5],
  ["E", 0.5],
  ["E", 1],
  ["D", 1],
  ["D", 1],
  ["E", 1],
  ["D", 2],
  ["G", 2],
];
function tone(f, t, d, type, v) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.value = f;
  o.connect(g);
  g.connect(ac.destination);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.start(t);
  o.stop(t + d + 0.05);
}
function playMusic() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
  } catch (e) {
    return;
  }
  playing = true;
  $("mu").textContent = "🔊 Music on";
  const beat = 0.3;
  let total = 0;
  (function bar() {
    if (!playing) return;
    let t = ac.currentTime + 0.1;
    mel.forEach(([n, b]) => {
      tone(N[n], t, b * beat * 0.9, "triangle", 0.18);
      tone(N[n] * 2, t, 0.12, "sine", 0.05);
      total = t;
      t += b * beat;
    });
    const len = mel.reduce((a, m) => a + m[1], 0) * beat;
    for (let i = 0; i < len / (beat * 2); i++) {
      tone(
        i % 2 ? 196 : 130.81,
        ac.currentTime + 0.1 + i * beat * 2,
        beat * 1.5,
        "sine",
        0.12,
      );
    }
    for (let i = 0; i < len / (beat / 2); i++) {
      tone(4200, ac.currentTime + 0.1 + (i * beat) / 2, 0.05, "square", 0.015);
    } // sleigh-bell sparkle
    loopT = setTimeout(bar, len * 1000 + 400);
  })();
}
function stopMusic() {
  playing = false;
  clearTimeout(loopT);
  if (ac) ac.suspend();
  $("mu").textContent = "🔇 Music off";
}
$("mu").onclick = () => {
  if (playing) {
    stopMusic();
  } else {
    if (ac) ac.resume();
    playMusic();
  }
};
