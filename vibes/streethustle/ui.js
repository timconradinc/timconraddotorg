"use strict";
// The page for Street Hustle: shows the Game's state and turns clicks, taps and
// keys into game actions. Add ?self-test to the address to run the scripted check.

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SELF_TEST = params.has("self-test") || params.has("selftest");
const SCORES_KEY = "street_hustle_scores";

const game = new Game();
let dialogOpen = false;
let dialogKeys = {};
let dialogCancel = null;

const coatArt = new NeonArt($("coat-art"), 0);
coatArt.intensity = 0.6;
const copArt = new NeonArt($("cop-art"), "cop");
const introArt = new NeonArt($("intro-art"), 3);
introArt.intensity = 0.35;

// Keyboard hints ([B]uy, [Enter] OK...) only show on devices with a mouse/trackpad
// (laptops, desktops), or once a key has been pressed. ?touch / ?keys force a mode.
let keysMode = params.has("keys") ? true : params.has("touch") ? false
  : window.matchMedia("(hover: hover) and (pointer: fine)").matches;
function hint(key, text) { return keysMode ? `[${keyLabel(key)}] ${text}` : text; }
function verb() { return keysMode ? "Click" : "Tap"; }

function isPhone() {
  return window.matchMedia("(max-width: 760px), (orientation: portrait) and (max-width: 1000px)").matches;
}

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function keyLabel(k) {
  if (k === "Escape") return "Esc";
  if (k.length === 1) return k.toUpperCase();
  return k;
}

// ================================================================ main screen

const COMMANDS = [
  ["buy", "[B]uy", "b", () => cmdBuy(), "Buy"],
  ["sell", "[S]ell", "s", () => cmdSell(), "Sell"],
  ["drop", "[D]rop", "d", () => cmdDrop(), "Drop"],
  ["jet", "[J]et", "j", () => cmdJet(), "Jet"],
  ["loan", "[L]oan shark", "l", () => cmdLoan(), "Loan shark"],
  ["bank", "Ban[K]", "k", () => cmdBank(), "Bank"],
  ["stash", "S[T]ash", "t", () => cmdStash(), "Stash"],
  ["guns", "[G]un shop", "g", () => cmdGuns(), "Gun shop"],
  ["quit", "[Q]uit", "q", () => cmdQuit(), "Quit"],
];
const cmdButtons = {};
for (const [id, label, , fn, touchLabel] of COMMANDS) {
  const b = make("button", "cmd", keysMode ? label : touchLabel);
  b.type = "button";
  b.addEventListener("click", fn);
  $("cmds").appendChild(b);
  cmdButtons[id] = b;
}

function refresh() {
  const g = game;
  $("st-day").textContent = `${g.day} of ${R.MAX_DAYS}`;
  $("st-location").textContent = g.locationName();
  $("st-cash").textContent = "$" + money(g.cash);
  $("st-bank").textContent = "$" + money(g.bank);
  $("st-debt").textContent = "$" + money(g.debt);
  $("st-health").textContent = String(Math.max(g.health, 0));
  $("st-guns").textContent = `${g.guns.length} (power ${g.gunDamage()})`;
  $("st-coat").textContent = `${g.spaceUsed()}/${g.coatSize} used`;
  $("stat-debt").classList.toggle("bad", g.debt > 0);
  $("stat-health").classList.toggle("bad", g.health < 50);

  $("market-title").textContent = "MARKET - " + g.locationName().toUpperCase();
  coatArt.scene = g.loc % 8;
  const mr = $("market-rows");
  mr.replaceChildren();
  GOODS.forEach((good, i) => {
    if (g.prices[i] <= 0) return;
    const b = make("button", "row market");
    b.type = "button";
    b.title = "Buy " + good.name;
    b.append(make("span", "", good.name), make("span", "num", "$" + money(g.prices[i])));
    b.addEventListener("click", () => buyQuantity(i));
    mr.appendChild(b);
  });

  $("coat-title").textContent = `TRENCHCOAT - ${g.freeSpace()} free of ${g.coatSize}`;
  const cr = $("coat-rows");
  cr.replaceChildren();
  let any = false;
  GOODS.forEach((good, i) => {
    if (g.inventory[i] <= 0) return;
    any = true;
    const b = make("button", "row coat" + (g.prices[i] <= 0 ? " unsellable" : ""));
    b.type = "button";
    b.title = "Sell " + good.name;
    b.append(make("span", "", good.name), make("span", "num", String(g.inventory[i])), make("span", "num", "$" + money(g.avgPaid(i))));
    b.addEventListener("click", () => sellQuantity(i));
    cr.appendChild(b);
  });
  for (const gi of g.guns) {
    any = true;
    const d = make("div", "row coat gun");
    d.append(make("span", "", GUNS[gi].name), make("span", "num", "gun"), make("span", "num", "dmg " + GUNS[gi].damage));
    cr.appendChild(d);
  }
  if (!any) cr.appendChild(make("div", "empty", "(empty - go buy something cheap)"));

  const log = $("log");
  log.replaceChildren(...g.messages.slice(-30).map((m) => make("div", "", m)));
  log.scrollTop = log.scrollHeight;

  cmdButtons.loan.disabled = !g.atHome();
  cmdButtons.bank.disabled = !g.atHome();
  cmdButtons.stash.disabled = !g.atHome();
  cmdButtons.guns.disabled = !g.atGunShop();
  for (const c of COMMANDS) cmdButtons[c[0]].textContent = keysMode ? c[1] : c[4];
  if (g.isLastDay()) cmdButtons.jet.textContent = keysMode ? "[J] End game" : "End game";
  let where = "";
  if (g.atHome()) where = `  Here: ${R.SHARK_SHORT}, the bank, your stash.`;
  else if (g.atGunShop()) where = `  Here: ${R.GUN_SHOP_NAME}.`;
  $("prompt").textContent = verb() + " a price to buy, a coat item to sell." + where;
}

// ================================================================ dialogs

function openDialog(title, body = "", red = false) {
  const d = $("dialog");
  d.classList.remove("cops");
  const box = $("dialog-box");
  box.replaceChildren();
  dialogKeys = {};
  dialogCancel = null;
  box.appendChild(make("div", "d-title" + (red ? " red" : ""), title));
  box.firstElementChild.id = "dialog-title";
  $("app").inert = true;
  if (body) box.appendChild(make("div", "d-body", body));
  box.appendChild(make("hr", "d-sep"));
  $("overlay").hidden = false;
  dialogOpen = true;
}

function dialogButton(text, key, cb, enabled = true) {
  const b = make("button", "dbtn", hint(key, text));
  b.type = "button";
  b.disabled = !enabled;
  b.addEventListener("click", cb);
  $("dialog-box").appendChild(b);
  if (enabled) dialogKeys[key] = cb;
  return b;
}

function showDialog() {
  const first = $("dialog-box").querySelector("button.ok, button.dbtn:not(:disabled)");
  $("dialog").scrollTop = 0;
  if (first && !isPhone()) first.focus({ preventScroll: true });
}

function closeDialog() {
  $("overlay").hidden = true;
  $("app").inert = false;
  dialogOpen = false;
  dialogKeys = {};
  dialogCancel = null;
  $("dialog-box").replaceChildren();
  refresh();
  setTimeout(processPending, 0);
}

function askQuantity(title, body, maxv, cb, isMoney = false) {
  openDialog(title, body);
  let qty = maxv;
  let small = 1, big = 10;
  if (isMoney) { small = maxv > 100000 ? 1000 : 100; big = maxv > 100000 ? 10000 : 1000; }
  const box = $("dialog-box");
  const shown = make("div", "qval");
  const show = () => { shown.textContent = isMoney ? "$" + money(qty) : String(qty); };
  const change = (d) => { qty = Math.min(maxv, Math.max(0, qty + d)); show(); };
  const setTo = (v) => { qty = Math.min(maxv, Math.max(0, v)); show(); };
  show();
  const qbtn = (text, fn, cls = "") => {
    const b = make("button", "qbtn " + cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  };
  const row = make("div", "qty-row");
  row.append(qbtn("-" + money(big), () => change(-big)), qbtn("-" + money(small), () => change(-small)), shown,
    qbtn("+" + money(small), () => change(small)), qbtn("+" + money(big), () => change(big)));
  box.appendChild(row);
  box.appendChild(make("div", "qhint", `of ${isMoney ? "$" : ""}${money(maxv)}`));
  const row2 = make("div", "qty-row");
  row2.append(qbtn("None", () => setTo(0)), qbtn("Half", () => setTo(Math.floor(maxv / 2))), qbtn("All", () => setTo(maxv)));
  box.appendChild(row2);
  const submit = () => {
    const n = qty;
    closeDialog();
    if (n > 0) cb(n);
  };
  const row3 = make("div", "qty-row");
  row3.append(qbtn(hint("Enter", "OK"), submit, "wide ok"), qbtn(hint("Escape", "Cancel"), closeDialog, "wide"));
  box.appendChild(row3);
  Object.assign(dialogKeys, {
    Enter: submit,
    ArrowRight: () => change(small), "+": () => change(small), "=": () => change(small),
    ArrowLeft: () => change(-small), "-": () => change(-small),
    ArrowUp: () => change(big), ArrowDown: () => change(-big),
    a: () => setTo(maxv), n: () => setTo(0),
  });
  dialogCancel = closeDialog;
  showDialog();
}

function chooseGood(title, body, filter, cb) {
  openDialog(title, body);
  let any = false;
  GOODS.forEach((good, i) => {
    if (!filter(i)) return;
    any = true;
    dialogButton(goodLine(i), String.fromCharCode(97 + i), () => { closeDialog(); cb(i); });
  });
  if (!any) $("dialog-box").appendChild(make("div", "empty", "Nothing to choose here."));
  dialogButton("Cancel", "Escape", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

function goodLine(i) {
  const p = game.prices[i] > 0 ? "$" + money(game.prices[i]) : "--";
  return `${GOODS[i].name.padEnd(10)} ${p.padStart(8)}  have ${game.inventory[i]}`;
}

function notice(title, text, after) {
  openDialog(title, text);
  const done = () => { closeDialog(); if (after) after(); };
  dialogButton("OK", "o", done);
  dialogCancel = done;
  showDialog();
}

// ================================================================ commands

function cmdBuy() {
  chooseGood("Buy what?", `Cash $${money(game.cash)}, room for ${game.freeSpace()} more.`, (i) => game.prices[i] > 0, buyQuantity);
}

function buyQuantity(i) {
  if (dialogOpen || game.gameOver) return;
  const mx = game.maxBuy(i);
  if (mx <= 0) { notice("Can't buy", `You can't afford any ${GOODS[i].name}, or your coat is full.`); return; }
  askQuantity(`Buy ${GOODS[i].name} at $${money(game.prices[i])}`, `You can afford and carry ${mx}.`, mx, (n) => { game.buy(i, n); refresh(); });
}

function cmdSell() {
  chooseGood("Sell what?", "Only items with a price here can be sold.", (i) => game.prices[i] > 0 && game.inventory[i] > 0, sellQuantity);
}

function sellQuantity(i) {
  if (dialogOpen || game.gameOver) return;
  if (game.prices[i] <= 0) { notice("Can't sell", `Nobody is buying ${GOODS[i].name} in ${game.locationName()} today.`); return; }
  const have = game.inventory[i];
  askQuantity(`Sell ${GOODS[i].name} at $${money(game.prices[i])}`, `You have ${have} (paid about $${money(game.avgPaid(i))} each).`, have,
    (n) => { game.sell(i, n); refresh(); });
}

function cmdDrop() {
  chooseGood("Dump what?", "Dumped goods are gone for good, but free up space.", (i) => game.inventory[i] > 0,
    (i) => askQuantity(`Dump ${GOODS[i].name}`, "", game.inventory[i], (n) => { game.drop(i, n); refresh(); }));
}

function cmdJet() {
  if (game.isLastDay()) {
    openDialog("Last day", `Day ${R.MAX_DAYS} is your last. End the game now and count your money?`);
    dialogButton("Yes, end it", "y", () => { closeDialog(); game.jet(0); refresh(); });
    dialogButton("Not yet", "n", closeDialog);
    dialogCancel = closeDialog;
    showDialog();
    return;
  }
  openDialog("Where to?", `Each trip takes a day. Your loan grows ${pct(R.DEBT_RATE)} a day, savings ${pct(R.BANK_RATE)}.`);
  LOCATIONS.forEach((l, i) => {
    const extra = l.home ? `  (${R.SHARK_SHORT}, bank, stash)` : l.guns ? "  (gun shop)" : "";
    dialogButton(l.name + extra, i < 9 ? String(i + 1) : "#" + (i + 1), () => jetTo(i), i !== game.loc);
  });
  dialogButton("Stay here", "Escape", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

function jetTo(dest) {
  closeDialog();
  game.jet(dest);
  refresh();
}

function cmdLoan() {
  if (!game.atHome()) return;
  openDialog(R.SHARK_NAME, `"You owe me $${money(game.debt)}. It grows ${pct(R.DEBT_RATE)} every day, capisce?"\nCash on hand: $${money(game.cash)}.`);
  const canPay = Math.min(game.cash, game.debt);
  dialogButton("Pay back", "p", () => askQuantity(`Pay back ${R.SHARK_SHORT}`, "", canPay, (n) => { game.repay(n); refresh(); }, true), canPay > 0);
  dialogButton(`Borrow more (up to $${money(game.maxBorrow())})`, "b",
    () => askQuantity(`Borrow from ${R.SHARK_SHORT}`, `Total debt can't go over $${money(R.MAX_DEBT)}.`, game.maxBorrow(), (n) => { game.borrow(n); refresh(); }, true),
    game.maxBorrow() > 0);
  dialogButton("Leave", "Escape", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

function cmdBank() {
  if (!game.atHome()) return;
  openDialog(R.BANK_NAME, `Balance $${money(game.bank)}, earning ${pct(R.BANK_RATE)} a day. Cash on hand $${money(game.cash)}.`);
  dialogButton("Deposit", "d", () => askQuantity("Deposit", "", game.cash, (n) => { game.deposit(n); refresh(); }, true), game.cash > 0);
  dialogButton("Withdraw", "w", () => askQuantity("Withdraw", "", game.bank, (n) => { game.withdraw(n); refresh(); }, true), game.bank > 0);
  dialogButton("Leave", "Escape", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

function cmdStash() {
  if (!game.atHome()) return;
  const lines = [];
  GOODS.forEach((g, i) => { if (game.stash[i] > 0) lines.push(`${g.name.padEnd(12)} ${String(game.stash[i]).padStart(6)}`); });
  openDialog("Your stash", "Your stash under the pier is safe from cops and muggers.\n" + (lines.length ? lines.join("\n") : "(stash is empty)"));
  dialogButton("Put goods in the stash", "p", () => chooseGood("Stash what?", "", (i) => game.inventory[i] > 0,
    (i) => askQuantity(`Stash ${GOODS[i].name}`, "", game.inventory[i], (n) => { game.stashPut(i, n); refresh(); })));
  dialogButton("Take goods from the stash", "t", () => chooseGood("Take what?", `Room in coat: ${game.freeSpace()}.`, (i) => game.stash[i] > 0,
    (i) => askQuantity(`Take ${GOODS[i].name}`, "", Math.min(game.stash[i], game.freeSpace()), (n) => { game.stashTake(i, n); refresh(); })));
  dialogButton("Leave", "Escape", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

function cmdGuns() {
  if (!game.atGunShop()) return;
  openDialog(R.GUN_SHOP_NAME, `"No questions asked." Guns take room in your coat. Cash $${money(game.cash)}, room ${game.freeSpace()}.`);
  GUNS.forEach((gun, g) => {
    dialogButton(`Buy ${gun.name.padEnd(12)} $${money(gun.price).padEnd(6)} dmg ${gun.damage}`, String.fromCharCode(97 + g),
      () => { game.buyGun(g); closeDialog(); }, game.canBuyGun(g));
  });
  dialogButton(`Sell a gun (${pct(R.GUN_SELL_BACK)} of price)`, "s", () => {
    openDialog("Sell which gun?");
    game.guns.forEach((gi, slot) => {
      dialogButton(`${GUNS[gi].name}  for $${money(Math.floor(GUNS[gi].price * R.GUN_SELL_BACK))}`, String(slot + 1),
        () => { game.sellGun(slot); closeDialog(); });
    });
    dialogButton("Cancel", "Escape", closeDialog);
    dialogCancel = closeDialog;
    showDialog();
  }, game.guns.length > 0);
  dialogButton("Leave", "Escape", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

function cmdQuit() {
  openDialog("Quit?", "Retire early and count your money now?");
  dialogButton("Yes, retire", "y", () => {
    closeDialog();
    game.endGame(`You retired early on day ${game.day}.`);
    refresh();
  });
  dialogButton("No, keep hustling", "n", closeDialog);
  dialogCancel = closeDialog;
  showDialog();
}

// ================================================================ encounters

let scoreSaved = false;

function processPending() {
  if (dialogOpen || !$("intro").hidden) return;
  if (game.gameOver) { showGameOver(); return; }
  if (!game.pending.length) return;
  const p = game.pending[0];
  switch (p.type) {
    case "notice":
      notice(p.title || "News", p.text, () => { game.decline(); refresh(); });
      break;
    case "coat":
      offer("A bigger coat", `A guy in an alley offers you a bigger trenchcoat with ${p.space} more pockets for $${money(p.price)}. Buy it?`, () => game.acceptCoat());
      break;
    case "gun": {
      const gun = GUNS[p.gun];
      offer("Gun for sale", `A nervous guy offers you a ${gun.name} (damage ${gun.damage}, takes ${gun.space} spaces) for $${money(p.price)}. Buy it?`, () => game.acceptGunOffer());
      break;
    }
    case "doctor":
      offer("Back-alley doc", `You're hurt (health ${game.health}). A doc will patch you up to ${R.MAX_HEALTH} for $${money(p.price)}. Pay?`, () => game.acceptDoctor());
      break;
    case "cops":
      showCops(p);
      break;
  }
}

function offer(title, text, accept) {
  openDialog(title, text);
  dialogButton("Yes", "y", () => { accept(); closeDialog(); });
  const no = () => { game.decline(); closeDialog(); };
  dialogButton("No", "n", no);
  dialogCancel = no;
  showDialog();
}

function showCops(c) {
  const alive = game.copsAlive(c);
  const body = c.log.join("\n") + `\n\n${alive} cop${alive === 1 ? "" : "s"} still after you. Your health: ${game.health}. Your guns: ${game.guns.length}.`;
  openDialog("THE COPS!", body, true);
  const phone = isPhone();
  $("dialog").classList.add("cops");
  copArt.alignRight = !phone;
  copArt.pinBottom = phone;
  copArt.intensity = phone ? 0.35 : 1;
  const run = () => { game.copRun(); closeDialog(); };
  dialogButton("Run for it", "r", run);
  dialogButton(game.guns.length ? "Fight" : "Fight (you have no gun)", "f", () => { game.copFight(); closeDialog(); }, game.guns.length > 0);
  dialogCancel = run;
  showDialog();
}

function loadScores() {
  try {
    const s = JSON.parse(localStorage.getItem(SCORES_KEY) || "[]");
    return Array.isArray(s) ? s : [];
  } catch (e) { return []; }
}

function showGameOver() {
  let scores = loadScores();
  if (!scoreSaved && !SELF_TEST) {
    scoreSaved = true;
    scores.push({ score: game.finalScore, date: new Date().toISOString().slice(0, 10) });
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, 10);
    try { localStorage.setItem(SCORES_KEY, JSON.stringify(scores)); } catch (e) { /* private mode */ }
  }
  let body = game.endReason + "\n\n";
  if (game.dead) body += "You're dead. Score: $0\n";
  else body += `Cash $${money(game.cash)} + bank $${money(game.bank)} - debt $${money(game.debt)}\nFinal score: $${money(game.finalScore)}\n`;
  body += `Rank: ${rankFor(game.finalScore)}\n\nHIGH SCORES\n`;
  scores.forEach((s, k) => { body += `${String(k + 1).padStart(2)}. $${money(s.score).padEnd(14)} ${s.date}\n`; });
  openDialog("GAME OVER", body, game.dead);
  dialogButton("New game", "n", () => { closeDialog(); newGame(); });
  dialogButton("Back to title", "q", () => { closeDialog(); newGame(); $("app").inert = true; $("intro").hidden = false; });
  showDialog();
}

function newGame(seed = -1) {
  scoreSaved = false;
  game.newGame(seed);
  refresh();
}

// ================================================================ intro + keys

function startFromIntro() {
  $("intro").hidden = true;
  $("app").inert = false;
  window.scrollTo(0, 0);
  refresh();
  setTimeout(processPending, 0);
}
$("start-btn").addEventListener("click", startFromIntro);

document.addEventListener("keydown", (e) => {
  if ($("start-btn").disabled) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.isTrusted && !params.has("touch")) setKeysMode(true);
  let k = e.key;
  if (k.length === 1) k = k.toLowerCase();
  if (!$("intro").hidden) {
    if (k === "Enter" || k === " ") { e.preventDefault(); startFromIntro(); }
    return;
  }
  if (dialogOpen) {
    if (k === "Escape" && dialogCancel) { e.preventDefault(); dialogCancel(); }
    else if (dialogKeys[k]) { e.preventDefault(); dialogKeys[k](); }
    return;
  }
  if (game.gameOver) return;
  const cmd = COMMANDS.find((c) => c[2] === k);
  if (cmd) {
    const btn = cmdButtons[cmd[0]];
    if (!btn.disabled) { e.preventDefault(); cmd[3](); }
  }
});

window.addEventListener("resize", () => refresh());

// ================================================================ self-test

function press(key) {
  document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runSelfTest() {
  const steps = [];
  await sleep(300);
  press("Enter"); // leave the intro like a player
  await sleep(100);

  // act: buy, then sell back, with the keyboard
  const gi = GOODS.findIndex((g, i) => game.prices[i] > 0 && game.prices[i] <= game.cash);
  const cash0 = game.cash;
  let bought = 0, soldOk = false;
  if (gi >= 0) {
    const letter = String.fromCharCode(97 + gi);
    press("b"); await sleep(60);
    press(letter); await sleep(60);
    press("Enter"); await sleep(60);
    bought = game.inventory[gi];
    const cashAfterBuy = game.cash;
    press("s"); await sleep(60);
    press(letter); await sleep(60);
    press("Enter"); await sleep(60);
    soldOk = game.inventory[gi] === 0 && game.cash > cashAfterBuy;
  }
  steps.push({ step: "act", passed: bought > 0 && soldOk,
    detail: `bought ${bought} ${gi >= 0 ? GOODS[gi].name : "?"} and sold them back; cash $${money(cash0)} -> $${money(game.cash)}` });

  // move: travel to another neighbourhood
  const from = game.loc, day0 = game.day;
  press("j"); await sleep(60);
  press(from !== 1 ? "2" : "3"); await sleep(100);
  for (let tries = 0; dialogOpen && tries < 40; tries++) { press("Escape"); await sleep(60); }
  steps.push({ step: "move", passed: game.loc !== from && game.day === day0 + 1,
    detail: `jetted from ${LOCATIONS[from].name} to ${game.locationName()}; day ${day0} -> ${game.day}` });

  // hud
  const ids = ["st-day", "st-location", "st-cash", "st-bank", "st-debt", "st-health", "st-guns", "st-coat"];
  const missing = ids.filter((id) => !$(id).textContent.trim() || $(id).offsetParent === null);
  const rows = $("market-rows").children.length;
  const art = $("coat-art").clientWidth > 0;
  steps.push({ step: "hud", passed: missing.length === 0 && rows > 0 && $("log").textContent.length > 0 && art,
    detail: `day, location, cash, bank, debt, health, guns and coat space drawn; ${rows} market prices listed; neighbourhood picture ${art ? "shown" : "missing"}; settings from ${SETTINGS.source}${missing.length ? "; missing " + missing.join(",") : ""}` });

  const out = { version: 1, steps };
  const json = JSON.stringify(out, null, 2);
  const pre = $("self-test-result");
  pre.textContent = json;
  pre.hidden = false;
  window.selfTestResult = out;
  document.title = "SELF-TEST DONE";
  console.log("SELF-TEST " + JSON.stringify(out));
}

// ================================================================ start

function fillTexts() {
  const home = homeName();
  document.title = R.TITLE;
  $("game-title").textContent = R.TITLE.toUpperCase();
  $("intro-title").textContent = R.TITLE.toUpperCase();
  $("subtitle").textContent = `${R.CITY}  -  ${R.MAX_DAYS} days to pay off ${R.SHARK_NAME}`;
  $("intro-tag").textContent = `${R.MAX_DAYS} days. One trenchcoat. A loan shark who wants his money.`;
  const items = [
    `You owe ${R.SHARK_NAME} $${money(R.START_DEBT)}. The debt grows ${pct(R.DEBT_RATE)} a day.`,
    "Buy goods cheap in one neighbourhood, sell them high in another.",
    `Each trip takes a day. After ${R.MAX_DAYS} days your money is counted.`,
    `Your coat holds ${R.START_COAT} items. Bank, loans and stash are at the ${home}.`,
    "Cops may chase you: run, or fight if you bought a gun.",
  ];
  $("intro-list").replaceChildren(...items.map((t) => make("li", "", t)));
  fillControls();
  const note = $("settings-note");
  note.textContent = SETTINGS.source === "settings.json"
    ? (SETTINGS.problems.length ? `settings.json: ${SETTINGS.problems.length} problem(s), see the browser console` : "")
    : "Couldn't read settings.json - using built-in values. Start with main.py or put the folder on a web host.";
}

function fillControls() {
  const v = verb();
  const rows = [
    ["Buy", `${v} a price in the Market`, "B"],
    ["Sell", `${v} an item in your Trenchcoat`, "S"],
    ["Travel", `${v} Jet, then a neighbourhood`, "J, then 1-8"],
    ["Amount", `${v} - / + or All, then OK`, "arrows, Enter"],
    ["Cops", `${v} Run or Fight`, "R / F"],
    ["Money", `${v} Loan shark, Bank or Stash`, "L / K / T"],
    ["Back out", `${v} Cancel or Leave`, "Esc"],
  ];
  const grid = $("controls");
  grid.classList.toggle("keys", keysMode);
  const cells = [make("div", "c-head", "ACTION"), make("div", "c-head", keysMode ? "MOUSE / TOUCH" : "TOUCH")];
  if (keysMode) cells.push(make("div", "c-head", "KEYS"));
  for (const [a, t, k] of rows) {
    cells.push(make("div", "c-act", a), make("div", "", t));
    if (keysMode) cells.push(make("div", "c-key", k));
  }
  grid.replaceChildren(...cells);
  $("start-hint").textContent = keysMode ? "or press Enter" : "";
}

function setKeysMode(on) {
  if (keysMode === on) return;
  keysMode = on;
  fillControls();
  refresh();
}

async function start() {
  await loadSettings();
  fillTexts();
  newGame(SELF_TEST ? 12345 : -1);
  $("start-btn").textContent = "PLAY";
  $("start-btn").disabled = false;
  if (SELF_TEST) runSelfTest();
  startPreviews();
}

start();
// Preview helpers: ?play skips the title screen; ?preview=cops|qty shows that screen.
function startPreviews() {
if (params.has("play") || params.has("preview")) startFromIntro();
if (params.get("preview") === "cops") {
  game.inventory[11] = 3;
  game.guns.push(3);
  game.startCops();
  refresh();
  setTimeout(processPending, 0);
} else if (params.get("preview") === "qty") {
  setTimeout(() => buyQuantity(game.prices.findIndex((p) => p > 0 && p <= game.cash)), 0);
}
}
