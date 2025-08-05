const isMobile = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);

if (!isMobile) {
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("desktopWarning").style.display = "block";
    const mainContent = document.querySelector(".front-page");
    if (mainContent) mainContent.style.display = "none";
  });
}


/* ─────────  GLOBAL STATE  ───────── */
let shakeCount = 0;
let timeLeft   = 30;      // ← set 1 for testing
let gameStarted = false;
let loadingDotsInterval = null;
let lastShakeTime = 0;

/* ─────────  DOM CACHES  ───────── */
const shakeBtn       = document.getElementById("shakeBtn");
const shakeBtnLabel  = document.getElementById("shakeBtnLabel");
const timerDisplay   = document.getElementById("timer");
const submitModal    = document.getElementById("submitModal");
const loadingOverlay = document.getElementById("loadingOverlay");
const loadingDots    = document.getElementById("loadingDots");
const resultPanel    = document.getElementById("resultPanel");
const leaderboardEl  = document.getElementById("leaderboard");
const rewardText     = document.getElementById("rewardText");
const luckyDrawText  = document.getElementById("luckyDrawText");
const positionText   = document.getElementById("positionText");
const frontPage      = document.querySelector(".front-page");

/* ─────────  UTILS  ───────── */
function submitScore(name, phone, score) {
  return fetch("submit_shake_score.php", {
    method : "POST",
    headers: { "Content-Type": "application/json" },
    body   : JSON.stringify({ name, phone, score })
  }).then(r => r.json());
}
function loadLeaderboard() {
  return fetch("get_shake_leaderboard.php")
    .then(r => r.json())
    .then(arr => {
      leaderboardEl.innerHTML = "";
      arr.forEach((e, i) => {
        const li = document.createElement("li");
        const medal = i === 0 ? "🥇 " : i === 1 ? "🥈 " : i === 2 ? "🥉 " : "";
        li.textContent = `${medal} ${e.name} - ${e.score} shakes`;
        leaderboardEl.appendChild(li);
      });
      return arr;                    // allow chaining
    });
}
function getReward(score) {
  if (score < 75)        return { text: "$10 Voucher", bonus: "" };
  if (score < 100)       return { text: "$20 Voucher", bonus: "" };
  if (score < 150)       return { text: "$30 Voucher", bonus: "" };
  return                  { text: "$30 Voucher", bonus: "🎁 You also get a chance at a Random Free Gift!" };
}

/* ─────────  SHAKE DETECTION  ───────── */
function handleMotion(e) {
  if (!gameStarted) return;
  const a = e.accelerationIncludingGravity;
  const mag = Math.abs(a.x) + Math.abs(a.y) + Math.abs(a.z);
  const now = Date.now();
  if (mag > 25 && now - lastShakeTime > 100) {
    shakeCount++;
    shakeBtnLabel.textContent = shakeCount;
    lastShakeTime = now;
  }
}
/* ─────────  COUNTDOWN + GAME START  ───────── */
function startCountdownAndGame() {
  // 3-2-1 visual countdown on button
  let cd = 3;
  shakeBtnLabel.textContent = cd;
  pulse();
  const cdInt = setInterval(() => {
    cd--;
    if (cd >= 1) {
      shakeBtnLabel.textContent = cd;
      pulse();
    } else {
      clearInterval(cdInt);
      shakeBtnLabel.textContent = "SHAKE!";
      beginGame();
    }
  }, 1000);
}
function beginGame() {
  gameStarted = true;
  shakeCount  = 0;
  timeLeft    = 30;                // change to 1 for test
  shakeBtn.disabled = false;
  timerDisplay.textContent = `Time Left: ${timeLeft}s`;

  // Game timer
  const tInt = setInterval(() => {
    timeLeft--;
    timerDisplay.textContent = `Time Left: ${timeLeft}s`;
    if (timeLeft <= 0) {
      clearInterval(tInt);
      endGame();
    }
  }, 1000);
}
/* ─────────  GAME END  ───────── */
function endGame() {
  gameStarted = false;
  shakeBtn.disabled = true;
  shakeBtnLabel.textContent = "Done!";
  document.getElementById("finalScoreText").textContent = shakeCount;
  submitModal.style.display = "block";
  frontPage.style.display   = "none";
}
/* ─────────  SUBMIT FLOW  ───────── */
document.getElementById("submitScoreBtn").addEventListener("click", () => {
  const name   = document.getElementById("finalName").value.trim();
  const phone  = document.getElementById("finalPhone").value.trim();
  const pdpaOk = document.getElementById("pdpaCheck").checked;
  if (!name || !phone) return alert("Enter name & phone");
  if (!pdpaOk)         return alert("Please agree to PDPA");

  // show loader
  submitModal.style.display = "none";
  loadingOverlay.style.display = "flex";
  let dots = 1;
  loadingDots.textContent = ".";
  loadingDotsInterval = setInterval(() => {
    dots = (dots % 3) + 1;
    loadingDots.textContent = ".".repeat(dots);
  }, 400);

  submitScore(name, phone, shakeCount)
    .then(res => {
      if (!res.success) throw new Error("save failed");
      return loadLeaderboard();
    })
    .then(arr => {
      const rank = arr.findIndex(e => e.score == shakeCount) + 1;
      const reward = getReward(shakeCount);
      rewardText.textContent = `Reward: ${reward.text}`;
      luckyDrawText.textContent = reward.draw ? "✅ Lucky draw entry!" : "";
      positionText.textContent = `You placed #${rank} on the leaderboard!`;

      // hide loader, show results
      clearInterval(loadingDotsInterval);
      loadingOverlay.style.display = "none";
      resultPanel.style.display = "flex";
      document.getElementById("finalName").value  = "";
      document.getElementById("finalPhone").value = "";
    })
    .catch(err => {
      console.error(err);
      clearInterval(loadingDotsInterval);
      loadingOverlay.style.display = "none";
      alert("Error submitting score, try again");
      submitModal.style.display = "block";
    });
});
/* ─────────  RESULT PANEL RESET  ───────── */
document.getElementById("closeResultBtn").addEventListener("click", () => {
  resultPanel.style.display = "none";
  frontPage.style.display   = "flex";
  shakeBtn.disabled = false;
  shakeBtnLabel.textContent = "Play Now";
  timerDisplay.textContent  = "Time Left: 30s";
  shakeCount = 0;
});
/* ─────────  PERMISSION + START BUTTON  ───────── */
shakeBtn.addEventListener("click", () => {
  if (gameStarted) return;           // ignore taps during game
  // iOS permission check
  if (typeof DeviceMotionEvent?.requestPermission === "function") {
    DeviceMotionEvent.requestPermission()
      .then(r => {
        if (r !== "granted") { alert("Motion denied"); return; }
        window.addEventListener("devicemotion", handleMotion, { passive:true });
        startCountdownAndGame();
      })
      .catch(e => alert("Motion error: " + e));
  } else {
    window.addEventListener("devicemotion", handleMotion, { passive:true });
    startCountdownAndGame();
  }
});
/* helper: label pulse */
function pulse() {
  shakeBtnLabel.classList.add("countdown");
  setTimeout(() => shakeBtnLabel.classList.remove("countdown"), 400);
}

/* initial leaderboard load */
loadLeaderboard();
