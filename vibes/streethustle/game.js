"use strict";
// All the rules of Street Hustle. The page (ui.js) only shows this state and
// calls these functions.
//
// The game's settings live in settings.json (loaded by loadSettings() at start-up).
// The values written below are only a backup, used if settings.json can't be read
// (for example when index.html is opened straight from disk in some browsers).

const R = {
  START_CASH: 2000,
  START_DEBT: 5500,
  START_BANK: 0,
  START_COAT: 100,
  MAX_DAYS: 30,
  MAX_HEALTH: 100,
  DEBT_RATE: 0.10,
  BANK_RATE: 0.05,
  MAX_DEBT: 30000,
  MIN_GOODS_IN_MARKET: 7,
  SPECIAL_CHANCE: 0.15,
  CHEAP_DIVISOR: 4,
  DEAR_MULTIPLIER: 4,
  COP_FACTOR: 0.40,
  COP_HP: 5,
  PLAYER_HIT_CHANCE: 0.60,
  COP_HIT_CHANCE: 0.30,
  COP_DAMAGE_MIN: 3,
  COP_DAMAGE_MAX: 8,
  RUN_BASE_CHANCE: 0.65,
  RUN_PER_EXTRA_COP: 0.07,
  RUN_MIN_CHANCE: 0.20,
  COP_REWARD_MIN: 1000,
  COP_REWARD_MAX: 1500,
  DOCTOR_MIN: 1000,
  DOCTOR_MAX: 3000,
  MUG_CHANCE: 0.05,
  MUG_MIN: 0.10,
  MUG_MAX: 0.30,
  FIND_CHANCE: 0.08,
  FIND_MIN: 3,
  FIND_MAX: 10,
  COAT_CHANCE: 0.08,
  COAT_PRICE_MIN: 150,
  COAT_PRICE_MAX: 250,
  COAT_EXTRA: 20,
  GUN_OFFER_CHANCE: 0.04,
  FLAVOR_CHANCE: 0.06,
  GUN_SELL_BACK: 0.5,
  THUG_DEBT: 16500,
  THUG_CHANCE: 0.20,
  THUG_DAMAGE_MIN: 5,
  THUG_DAMAGE_MAX: 15,
  TITLE: "Street Hustle",
  CITY: "Harbor City",
  SHARK_NAME: "Sal the Shark",
  SHARK_SHORT: "Sal",
  COP_NAME: "Sgt. Doyle",
  BANK_NAME: "Harbor Savings & Loan",
  GUN_SHOP_NAME: "Rusty's Pawn & Guns",
};

const GOODS = [
  { name: "Acid", min: 1000, max: 4400, special: "cheap", msg: "A basement lab flooded the streets with acid. Prices crashed!" },
  { name: "Cocaine", min: 15000, max: 29000, special: "dear", msg: "Narcs seized a cocaine shipment at the harbor. Prices are sky high!" },
  { name: "Hashish", min: 480, max: 1280, special: "cheap", msg: "A freighter from the south just unloaded tons of hash. Dirt cheap!" },
  { name: "Heroin", min: 5500, max: 13000, special: "dear", msg: "A heroin ring got busted downtown. Prices went through the roof!" },
  { name: "Ludes", min: 11, max: 60, special: "cheap", msg: "Somebody cleaned out a pharmacy warehouse. Ludes for pennies!" },
  { name: "MDA", min: 1500, max: 4400, special: "", msg: "" },
  { name: "Opium", min: 540, max: 1250, special: "dear", msg: "Harbor patrol sank an opium boat. Opium is scarce and pricey!" },
  { name: "PCP", min: 1000, max: 2500, special: "", msg: "" },
  { name: "Peyote", min: 220, max: 700, special: "", msg: "" },
  { name: "Shrooms", min: 630, max: 1300, special: "", msg: "" },
  { name: "Speed", min: 90, max: 250, special: "dear", msg: "Long-haul truckers bought up every pill in town. Speed costs a fortune!" },
  { name: "Weed", min: 315, max: 890, special: "cheap", msg: "A bumper harvest hit the streets. Weed prices hit rock bottom!" },
];

const LOCATIONS = [
  { name: "Old Docks", police: 10, home: true, guns: false },
  { name: "Neon Strip", police: 70, home: false, guns: false },
  { name: "Riverside Park", police: 15, home: false, guns: false },
  { name: "Downtown", police: 90, home: false, guns: false },
  { name: "Pier Arcade", police: 20, home: false, guns: false },
  { name: "Southside", police: 50, home: false, guns: true },
  { name: "Eastgate", police: 40, home: false, guns: false },
  { name: "Harbor Island", police: 60, home: false, guns: false },
];

const GUNS = [
  { name: "Pocket .22", price: 2900, damage: 4, space: 4 },
  { name: "9mm Pistol", price: 3000, damage: 4, space: 4 },
  { name: ".38 Revolver", price: 3500, damage: 5, space: 4 },
  { name: "Snub .45", price: 3100, damage: 7, space: 4 },
];

const FLAVOR = [
  "A street preacher yells that the end is near. Nobody listens.",
  "You hear sirens a few blocks over. Not your problem... yet.",
  "A kid on a bike tries to sell you a 'genuine' gold watch.",
  "Somebody spray-painted 'SAL WANTS HIS MONEY' on a wall. Charming.",
  "A busker plays the same three chords for an hour.",
];

// ---------------------------------------------------------------- settings.json

const SETTINGS = { source: "built-in backup", problems: [] };

function applySettings(s) {
  const problems = [];
  const take = (section) => {
    if (!s[section] || typeof s[section] !== "object") return;
    for (const [k, v] of Object.entries(s[section])) {
      const key = k.toUpperCase();
      if (!(key in R)) { problems.push(`unknown setting ${section}.${k}`); continue; }
      if (typeof v !== typeof R[key] || (typeof v === "number" && !Number.isFinite(v))) {
        problems.push(`${section}.${k} should be a ${typeof R[key]}`);
        continue;
      }
      R[key] = v;
    }
  };
  take("names");
  take("rules");
  const list = (name, target, check) => {
    if (!Array.isArray(s[name])) return;
    if (!s[name].length) { problems.push(name + " cannot be empty"); return; }
    const bad = s[name].findIndex((x) => !check(x));
    if (bad >= 0) { problems.push(`${name}[${bad}] is missing something; kept the built-in ${name}`); return; }
    target.splice(0, target.length, ...s[name]);
  };
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  list("goods", GOODS, (g) => g && typeof g.name === "string" && num(g.min) && num(g.max) && g.min > 0 && g.min <= g.max &&
    (g.special === undefined || ["", "cheap", "dear"].includes(g.special)));
  list("locations", LOCATIONS, (l) => l && typeof l.name === "string" && num(l.police));
  list("guns", GUNS, (g) => g && typeof g.name === "string" && num(g.price) && num(g.damage) && num(g.space));
  list("flavor", FLAVOR, (f) => typeof f === "string");
  for (const g of GOODS) { g.special = g.special || ""; g.msg = g.msg || ""; }
  for (const l of LOCATIONS) { l.home = !!l.home; l.guns = !!l.guns; }
  if (!LOCATIONS.some((l) => l.home)) LOCATIONS[0].home = true;
  return problems;
}

async function loadSettings(url = "settings.json") {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    SETTINGS.problems = applySettings(data);
    SETTINGS.source = "settings.json";
  } catch (e) {
    SETTINGS.source = "built-in backup";
    SETTINGS.problems = [`settings.json could not be read (${e.message}); using the built-in backup values`];
  }
  for (const p of SETTINGS.problems) console.warn("settings:", p);
  return SETTINGS;
}

function homeName() { return (LOCATIONS.find((l) => l.home) || LOCATIONS[0]).name; }
function pct(x) { return Math.round(x * 1000) / 10 + "%"; }

function money(n) {
  n = Math.round(n);
  const s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (n < 0 ? "-" : "") + s;
}

function rankFor(score) {
  if (score < 0) return "Flat broke - Sal is sharpening his knives";
  if (score < 10000) return "Corner rookie";
  if (score < 100000) return "Street hustler";
  if (score < 1000000) return "Big shot";
  return "Harbor City kingpin";
}

class RNG {
  constructor(seed) { this.seed(seed); }
  seed(seed) {
    this.s = (seed === undefined || seed < 0) ? (Math.random() * 4294967296) >>> 0 : seed >>> 0;
  }
  next() { // mulberry32
    let t = (this.s = (this.s + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  randf() { return this.next(); }
  randfRange(a, b) { return a + (b - a) * this.next(); }
  randi(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
}

class Game {
  constructor() { this.rng = new RNG(); this.newGame(); }

  newGame(seed = -1) {
    this.rng.seed(seed);
    this.day = 1;
    this.loc = 0;
    this.cash = R.START_CASH;
    this.debt = R.START_DEBT;
    this.bank = R.START_BANK;
    this.health = R.MAX_HEALTH;
    this.coatSize = R.START_COAT;
    this.inventory = GOODS.map(() => 0);
    this.paid = GOODS.map(() => 0);
    this.stash = GOODS.map(() => 0);
    this.stashPaid = GOODS.map(() => 0);
    this.prices = GOODS.map(() => 0);
    this.guns = [];
    this.messages = [];
    this.pending = [];
    this.gameOver = false;
    this.dead = false;
    this.endReason = "";
    this.finalScore = 0;
    this.addMsg(`Welcome to ${R.CITY}. You owe ${R.SHARK_NAME} $${money(R.START_DEBT)} and have ${R.MAX_DAYS} days to make it right.`);
    this.addMsg(`Buy low, sell high. ${R.SHARK_SHORT} and the bank are here at the ${homeName()}.`);
    for (const m of this.genMarket()) this.addMsg(m);
  }

  addMsg(t) { this.messages.push(t); if (this.messages.length > 60) this.messages.shift(); }
  locationName() { return LOCATIONS[this.loc].name; }
  atHome() { return LOCATIONS[this.loc].home; }
  atGunShop() { return LOCATIONS[this.loc].guns; }
  goodsCarried() { return this.inventory.reduce((a, b) => a + b, 0); }
  spaceUsed() { return this.goodsCarried() + this.guns.reduce((a, g) => a + GUNS[g].space, 0); }
  freeSpace() { return Math.max(0, this.coatSize - this.spaceUsed()); }
  netWorth() { return this.cash + this.bank - this.debt; }
  gunDamage() { return this.guns.reduce((a, g) => a + GUNS[g].damage, 0); }
  isLastDay() { return this.day >= R.MAX_DAYS; }

  // ---------------------------------------------------------- market
  genMarket() {
    const news = [];
    const n = GOODS.length;
    const order = [];
    for (let i = 0; i < n; i++) { order.push(i); this.prices[i] = 0; }
    for (let i = n - 1; i > 0; i--) {
      const j = this.rng.randi(0, i);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const count = this.rng.randi(Math.min(Math.max(1, R.MIN_GOODS_IN_MARKET), n), n);
    for (let k = 0; k < count; k++) {
      const g = order[k];
      this.prices[g] = this.rng.randi(GOODS[g].min, GOODS[g].max);
    }
    const specials = [];
    GOODS.forEach((g, i) => { if (g.special) specials.push(i); });
    if (specials.length && this.rng.randf() < R.SPECIAL_CHANCE) {
      const g = specials[this.rng.randi(0, specials.length - 1)];
      const base = this.rng.randi(GOODS[g].min, GOODS[g].max);
      this.prices[g] = GOODS[g].special === "cheap" ? Math.max(1, Math.floor(base / R.CHEAP_DIVISOR)) : base * R.DEAR_MULTIPLIER;
      news.push(GOODS[g].msg);
    }
    return news;
  }

  maxBuy(i) {
    if (this.prices[i] <= 0) return 0;
    return Math.min(Math.floor(this.cash / this.prices[i]), this.freeSpace());
  }

  buy(i, n) {
    if (n <= 0 || n > this.maxBuy(i)) return false;
    const cost = this.prices[i] * n;
    this.cash -= cost;
    this.inventory[i] += n;
    this.paid[i] += cost;
    this.addMsg(`You bought ${n} ${GOODS[i].name} for $${money(cost)}.`);
    return true;
  }

  _removeGoods(i, n) {
    const cost = Math.round(this.paid[i] * n / this.inventory[i]);
    this.paid[i] -= cost;
    this.inventory[i] -= n;
    return cost;
  }

  sell(i, n) {
    if (this.prices[i] <= 0 || n <= 0 || n > this.inventory[i]) return false;
    const gain = this.prices[i] * n;
    this._removeGoods(i, n);
    this.cash += gain;
    this.addMsg(`You sold ${n} ${GOODS[i].name} for $${money(gain)}.`);
    return true;
  }

  drop(i, n) {
    if (n <= 0 || n > this.inventory[i]) return false;
    this._removeGoods(i, n);
    this.addMsg(`You dumped ${n} ${GOODS[i].name} in a trash can.`);
    return true;
  }

  avgPaid(i) { return this.inventory[i] > 0 ? Math.round(this.paid[i] / this.inventory[i]) : 0; }

  // ---------------------------------------------------------- home: loan, bank, stash
  maxBorrow() { return Math.max(0, R.MAX_DEBT - this.debt); }

  repay(n) {
    n = Math.min(n, this.cash, this.debt);
    if (n <= 0) return false;
    this.cash -= n; this.debt -= n;
    this.addMsg(`You paid ${R.SHARK_NAME} $${money(n)}. You still owe $${money(this.debt)}.`);
    return true;
  }

  borrow(n) {
    n = Math.min(n, this.maxBorrow());
    if (n <= 0) return false;
    this.cash += n; this.debt += n;
    this.addMsg(`${R.SHARK_NAME} lends you $${money(n)}. You now owe $${money(this.debt)}.`);
    return true;
  }

  deposit(n) {
    n = Math.min(n, this.cash);
    if (n <= 0) return false;
    this.cash -= n; this.bank += n;
    this.addMsg(`You deposited $${money(n)}. Bank balance: $${money(this.bank)}.`);
    return true;
  }

  withdraw(n) {
    n = Math.min(n, this.bank);
    if (n <= 0) return false;
    this.bank -= n; this.cash += n;
    this.addMsg(`You withdrew $${money(n)}. Bank balance: $${money(this.bank)}.`);
    return true;
  }

  stashPut(i, n) {
    if (n <= 0 || n > this.inventory[i]) return false;
    this.stashPaid[i] += this._removeGoods(i, n);
    this.stash[i] += n;
    this.addMsg(`You hid ${n} ${GOODS[i].name} in your stash.`);
    return true;
  }

  stashTake(i, n) {
    n = Math.min(n, this.freeSpace());
    if (n <= 0 || n > this.stash[i]) return false;
    const cost = Math.round(this.stashPaid[i] * n / this.stash[i]);
    this.stashPaid[i] -= cost;
    this.paid[i] += cost;
    this.stash[i] -= n;
    this.inventory[i] += n;
    this.addMsg(`You took ${n} ${GOODS[i].name} from your stash.`);
    return true;
  }

  // ---------------------------------------------------------- guns
  canBuyGun(g) { return this.cash >= GUNS[g].price && this.freeSpace() >= GUNS[g].space; }

  buyGun(g, price = -1) {
    if (price < 0) price = GUNS[g].price;
    if (this.cash < price || this.freeSpace() < GUNS[g].space) return false;
    this.cash -= price;
    this.guns.push(g);
    this.addMsg(`You bought a ${GUNS[g].name} for $${money(price)}.`);
    return true;
  }

  sellGun(slot) {
    if (slot < 0 || slot >= this.guns.length) return false;
    const g = this.guns[slot];
    const price = Math.floor(GUNS[g].price * R.GUN_SELL_BACK);
    this.guns.splice(slot, 1);
    this.cash += price;
    this.addMsg(`You sold your ${GUNS[g].name} for $${money(price)}.`);
    return true;
  }

  // ---------------------------------------------------------- travel
  jet(dest) {
    if (this.gameOver || this.pending.length) return false;
    if (this.isLastDay()) { this.endGame(`Your ${R.MAX_DAYS} days are up.`); return true; }
    if (dest === this.loc || dest < 0 || dest >= LOCATIONS.length) return false;
    this.day += 1;
    this.debt += Math.ceil(this.debt * R.DEBT_RATE);
    this.bank += Math.floor(this.bank * R.BANK_RATE);
    this.loc = dest;
    this.addMsg(`--- Day ${this.day}: you take the night bus to ${this.locationName()}.`);
    for (const m of this.genMarket()) {
      this.addMsg(m);
      this.pending.push({ type: "notice", title: "Street news", text: m });
    }
    this.rollEvents();
    if (this.day === R.MAX_DAYS) this.addMsg("This is your last day. Sell everything and settle up!");
    return true;
  }

  rollEvents() {
    const rng = this.rng;
    if (this.debt > R.THUG_DEBT && rng.randf() < R.THUG_CHANCE) {
      const hurt = rng.randi(R.THUG_DAMAGE_MIN, R.THUG_DAMAGE_MAX);
      this.health -= hurt;
      const t = `${R.SHARK_NAME}'s collectors find you and remind you about your $${money(this.debt)} debt. (-${hurt} health)`;
      this.addMsg(t);
      this.pending.push({ type: "notice", title: "Collectors", text: t });
      if (this.health <= 0) { this.kill(`${R.SHARK_NAME}'s collectors went too far.`); return; }
    }
    const police = LOCATIONS[this.loc].police / 100;
    if (this.goodsCarried() > 0 && rng.randf() < police * R.COP_FACTOR) { this.startCops(); return; }
    const r = rng.randf();
    let edge = R.MUG_CHANCE;
    if (r < edge) {
      if (this.cash > 0) {
        const lost = Math.floor(this.cash * rng.randfRange(R.MUG_MIN, R.MUG_MAX));
        this.cash -= lost;
        const t = `You got mugged on the night bus! They took $${money(lost)}.`;
        this.addMsg(t);
        this.pending.push({ type: "notice", title: "Mugged!", text: t });
      }
      return;
    }
    edge += R.FIND_CHANCE;
    if (r < edge) {
      const g = rng.randi(0, GOODS.length - 1);
      const n = Math.min(this.freeSpace(), rng.randi(R.FIND_MIN, R.FIND_MAX));
      if (n > 0) {
        this.inventory[g] += n;
        const t = `You find ${n} ${GOODS[g].name} in an abandoned locker!`;
        this.addMsg(t);
        this.pending.push({ type: "notice", title: "Lucky find", text: t });
      }
      return;
    }
    edge += R.COAT_CHANCE;
    if (r < edge) {
      const price = rng.randi(R.COAT_PRICE_MIN, R.COAT_PRICE_MAX);
      if (this.cash >= price) this.pending.push({ type: "coat", price, space: R.COAT_EXTRA });
      return;
    }
    edge += R.GUN_OFFER_CHANCE;
    if (r < edge) {
      if (!GUNS.length) return;
      const g = rng.randi(0, GUNS.length - 1);
      const price = Math.floor(GUNS[g].price * rng.randfRange(0.8, 1.1));
      if (this.cash >= price && this.freeSpace() >= GUNS[g].space) this.pending.push({ type: "gun", gun: g, price });
      return;
    }
    edge += R.FLAVOR_CHANCE;
    if (r < edge && FLAVOR.length) this.addMsg(FLAVOR[rng.randi(0, FLAVOR.length - 1)]);
  }

  // ---------------------------------------------------------- offers
  acceptCoat() {
    const o = this.pending.shift();
    if (this.cash >= o.price) {
      this.cash -= o.price;
      this.coatSize += o.space;
      this.addMsg(`You bought a bigger trenchcoat. Room for ${this.coatSize} now.`);
    }
  }
  acceptGunOffer() { const o = this.pending.shift(); this.buyGun(o.gun, o.price); }
  acceptDoctor() {
    const o = this.pending.shift();
    if (this.cash >= o.price) {
      this.cash -= o.price;
      this.health = R.MAX_HEALTH;
      this.addMsg(`The back-alley doc patches you up for $${money(o.price)}.`);
    }
  }
  decline() { if (this.pending.length) this.pending.shift(); }

  // ---------------------------------------------------------- cops
  startCops() {
    const deputies = this.rng.randi(0, Math.min(1 + Math.floor(this.day / 5), 6));
    const hp = [];
    for (let i = 0; i <= deputies; i++) hp.push(R.COP_HP);
    let t = `${R.COP_NAME} is on your tail!`;
    if (deputies > 0) t = `${R.COP_NAME} and ${deputies} ${deputies === 1 ? "deputy" : "deputies"} are on your tail!`;
    this.addMsg(t);
    this.pending.unshift({ type: "cops", hp, start: deputies + 1, log: [t] });
  }

  copsAlive(c) { return c.hp.filter((h) => h > 0).length; }

  copFight() {
    if (!this.pending.length || this.pending[0].type !== "cops" || !this.guns.length) return;
    const c = this.pending[0];
    const lines = [];
    for (const g of this.guns) {
      const target = c.hp.findIndex((h) => h > 0);
      if (target < 0) break;
      if (this.rng.randf() < R.PLAYER_HIT_CHANCE) {
        c.hp[target] -= GUNS[g].damage;
        lines.push(c.hp[target] <= 0 ? `Your ${GUNS[g].name} drops one of them!` : `Your ${GUNS[g].name} wings one of them.`);
      } else {
        lines.push(`You fire your ${GUNS[g].name} and miss.`);
      }
    }
    if (this.copsAlive(c) === 0) { this.winCops(c, lines); return; }
    this.copsShoot(c, lines);
  }

  copRun() {
    if (!this.pending.length || this.pending[0].type !== "cops") return;
    const c = this.pending[0];
    const alive = this.copsAlive(c);
    const chance = Math.min(0.95, Math.max(R.RUN_MIN_CHANCE, R.RUN_BASE_CHANCE - R.RUN_PER_EXTRA_COP * (alive - 1)));
    if (this.rng.randf() < chance) {
      this.pending.shift();
      this.addMsg("You lose them in the alleys.");
      this.pending.unshift({ type: "notice", title: "Escaped", text: "You lose them in the alleys." });
      return;
    }
    this.copsShoot(c, ["You can't shake them!"]);
  }

  copsShoot(c, lines) {
    let hits = 0, total = 0;
    for (const h of c.hp) {
      if (h <= 0) continue;
      if (this.rng.randf() < R.COP_HIT_CHANCE) {
        hits += 1;
        total += this.rng.randi(R.COP_DAMAGE_MIN, R.COP_DAMAGE_MAX);
      }
    }
    this.health -= total;
    lines.push(hits === 0 ? "They open fire... and miss." : `They hit you ${hits} time${hits === 1 ? "" : "s"}! (-${total} health)`);
    c.log = lines;
    if (this.health <= 0) {
      this.pending.shift();
      this.kill(`You were gunned down by ${R.COP_NAME}'s squad.`);
    }
  }

  winCops(c, lines) {
    this.pending.shift();
    let reward = 0;
    for (let i = 0; i < c.start; i++) reward += this.rng.randi(R.COP_REWARD_MIN, R.COP_REWARD_MAX);
    this.cash += reward;
    lines.push(`You beat them all and find $${money(reward)} in their pockets.`);
    this.addMsg(`You beat ${R.COP_NAME}'s squad and found $${money(reward)}.`);
    if (this.health < R.MAX_HEALTH) {
      const price = this.rng.randi(R.DOCTOR_MIN, R.DOCTOR_MAX);
      if (this.cash >= price) this.pending.unshift({ type: "doctor", price });
    }
    this.pending.unshift({ type: "notice", title: "You won the fight", text: lines.join("\n") });
  }

  // ---------------------------------------------------------- end
  kill(reason) { this.health = 0; this.dead = true; this.endGame(reason); }

  endGame(reason) {
    this.gameOver = true;
    this.pending = [];
    this.endReason = reason;
    this.finalScore = this.dead ? 0 : this.netWorth();
    this.addMsg("GAME OVER: " + reason);
  }
}
