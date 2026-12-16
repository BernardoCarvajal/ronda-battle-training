// Battle.training Season 3. Route each piece to a scoring tile on the game grid.
const TILE = 65536;
let grid, team, speedByTile, routes;

function cell(x, y) {
  return Math.floor(y / TILE) * grid.width + Math.floor(x / TILE);
}

// Reuse one graph across all the scoring zones. Neighbor order breaks ties.
let graph;
function buildGraph() {
  const w = grid.width, n = w * grid.height;
  const edges = new Int32Array(8*n);
  const degree = new Uint8Array(n);
  const cost = new Uint8Array(8*n);
  const natural = grid.family === "nature";
  const speed = new Int32Array(n);
  for (let i = 0; i < n; ++i) speed[i] = speedByTile[grid.terrain[i]];
  for (let i = 0; i < n; ++i) {
    if (!speed[i]) continue;
    const col = i % w, begin = 8*i;
    let k = begin;
    const up = speed[i-w], down = speed[i+w];
    const left = col && speed[i-1], right = col+1 < w && speed[i+1];
    if (up) edges[k++] = i-w;
    if (down) edges[k++] = i+w;
    if (left) edges[k++] = i-1;
    if (right) edges[k++] = i+1;
    const straightEnd = k;
    // A diagonal cannot pass through a blocked corner.
    if (left && up && speed[i-1-w]) edges[k++] = i-1-w;
    if (left && down && speed[i-1+w]) edges[k++] = i-1+w;
    if (right && up && speed[i+1-w]) edges[k++] = i+1-w;
    if (right && down && speed[i+1+w]) edges[k++] = i+1+w;
    degree[i] = k-begin;
    const straight = natural ? 1 : Math.round(10*TILE/speed[i]);
    const diagonal = natural ? 1 : Math.round(14*TILE/speed[i]);
    for (let j=begin; j<k; j++) cost[j] = j < straightEnd ? straight : diagonal;
  }
  return {edges, degree, cost};
}

function routeTo(goal) {
  const size = grid.width * grid.height;
  const distance = new Int32Array(size).fill(-1);
  const next = new Int32Array(size).fill(-1);
  const queue = [[]];
  let count = 0;
  const gx = goal.x / TILE, gy = goal.y / TILE, radius = goal.radius / TILE * 0.85;
  for (let y = Math.max(0, Math.floor(gy-radius)); y < Math.min(grid.height,gy+radius); y++) {
    for (let x = Math.max(0, Math.floor(gx-radius)); x < Math.min(grid.width,gx+radius); x++) {
      const i = y * grid.width + x;
      if (speedByTile[grid.terrain[i]] && Math.hypot(x+0.5-gx,y+0.5-gy) <= radius) {
        queue[0].push(i); count++;
        distance[i] = 0;
      }
    }
  }
  // Bucketed shortest paths, with ten cost units per ordinary cell.
  for (let t = 0; count; t++) {
    const layer = queue[t];
    if (!layer) continue;
    for (const here of layer) {
      count--;
      if (distance[here] !== t) continue;
      const end = 8*here + graph.degree[here];
      for (let j=8*here; j<end; j++) {
        const n = graph.edges[j];
        const cost = t + graph.cost[j];
        if (distance[n]>=0 && distance[n]<=cost) continue;
        distance[n] = cost;
        next[n] = here;
        if (!queue[cost]) queue[cost] = [];
        queue[cost].push(n); count++;
      }
    }
  }
  return { distance, next };
}

function clearRay(x,y,n) {
  const dx = (n%grid.width + 0.5)-x, dy = (Math.floor(n/grid.width)+0.5)-y;
  const steps = Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*2);
  for (let k=1;k<=steps;k++) {
    const tx=x+dx*k/steps, ty=y+dy*k/steps;
    for (const off of [-0.16,0.16]) {
      if (!speedByTile[grid.terrain[Math.floor(ty+off)*grid.width+Math.floor(tx+off)]] ||
          !speedByTile[grid.terrain[Math.floor(ty+off)*grid.width+Math.floor(tx-off)]]) return false;
    }
  }
  return true;
}

// Joint assignment for the four pieces and three scoring zones.
// Reuse the route fields. Search at most 3^4 leaves per planning pass.
const sharing = 0.02, minGain = 0, interval = 32;
let assignment, lastPlan, roster;
function plan(obs) {
  const active = obs.units.filter(p => p.alive);
  const ids = active.map(p => p.id);
  if (obs.tick - lastPlan < interval && ids.length === roster.length &&
      ids.every((id,i) => id === roster[i])) return assignment;
  const n = routes.length;
  const base = grid.family === "nature" ? 5 : 50;
  const values = active.map(p => {
    const start = cell(p.x,p.y);
    return routes.map((r,j) => {
      const d = r.distance[start];
      return d < 0 ? 0 : obs.objectives[j].weight / (base + d);
    });
  });
  const current = [];
  const peaks = new Array(n).fill(0);
  let best = [], bestScore = -1;
  // A zone earns its best arrival value plus a fraction of each extra visit.
  function visit(i,total) {
    if (i === active.length) {
      if (total > bestScore) { bestScore = total; best = current.slice(); }
      return;
    }
    let reachable = false;
    for (let j=0;j<n;j++) {
      const v = values[i][j];
      if (!v) continue;
      reachable = true;
      current[i] = j;
      const prev = peaks[j];
      peaks[j] = Math.max(v,prev);
      visit(i+1,total + (peaks[j]-prev) + sharing*Math.min(v,prev));
      peaks[j] = prev;
    }
    if (!reachable) { current[i] = -1; visit(i+1,total); }
  }
  // Start from the greedy allocation. Keep a valid previous choice if close.
  const count = new Array(n).fill(0);
  let baseline = 0;
  for (let i=0;i<active.length;i++) {
    let chosen = -1, top = 0;
    for (let j=0;j<n;j++) {
      const s = values[i][j] / (1+100*count[j]);
      if (s>top) { top=s; chosen=j; }
    }
    const previous = assignment.get(ids[i]);
    if (values[i][previous]) chosen=previous;
    current[i]=chosen;
    if (chosen<0) continue;
    count[chosen]++;
    const v=values[i][chosen], prev=peaks[chosen];
    peaks[chosen]=Math.max(v,prev);
    baseline += peaks[chosen]-prev + sharing*Math.min(v,prev);
  }
  const original=current.slice();
  peaks.fill(0);
  visit(0,0);
  const pick=bestScore>baseline*(1+minGain) ? best : original;
  assignment=new Map(ids.map((id,i)=>[id,pick[i]]));
  lastPlan=obs.tick;
  roster=ids;
  return assignment;
}

// The projected window starts on arrival or when the central zone opens.
// Speeds are fixed-point cells/tick. On nature maps graph distances count
// grid steps; elsewhere the graph uses tenths of a terrain-adjusted cell.
let rules, revised, plannedAt, priorIds;
// Ronda v17 (yield17). Infer scoring patterns only from public zone ownership and scores.
const bias = 3.2, observeFrom = 640, earlyPlan = true;
let adapting, pressure, previousGap, streak, lastSample;
function resetTrend(n) {
  pressure = new Array(n).fill(0);
  previousGap = streak = 0;
  adapting = false;
  lastSample = -64;
}
function trackScore(obs) {
  if (obs.tick - lastSample < 64) return;
  lastSample = obs.tick;
  const gap = obs.score[1-team] - obs.score[team];
  // Two consecutive samples to enter or leave the alternative policy.
  if (gap > previousGap) streak = Math.min(2, Math.max(0, streak) + 1);
  else streak = Math.max(-2, Math.min(0, streak) - 1);
  previousGap = gap;
  for (let j=0; j<pressure.length; ++j) {
    const held = obs.objectives[j].owner === 1-team;
    pressure[j] = pressure[j] * 0.75 + (held ? 0.25 : 0);
  }
  const was = adapting;
  if (gap <= 0 || streak <= -2) adapting = false;
  else if (obs.tick >= observeFrom && streak >= 2) adapting = true;
  if (was !== adapting) plannedAt = -Infinity;
}
function adjustedWeight(weight, i) {
  return adapting ? weight * (1 + bias * pressure[i]) : weight;
}

const cadence = 32;
let useV12, horizon, requiredGain, predictFrom, lookAhead;
function forecast(piece, goal, distance, tick, index) {
  if (distance < 0) return null;
  const spec = rules.units[piece.kind];
  const travel = Math.ceil(distance * (grid.family === "nature" ? 1.3 : 0.1) *
    TILE / spec.maxSpeed);
  const centre = goal.x === grid.width*TILE/2 && goal.y === grid.height*TILE/2;
  const arrival = Math.max(tick + travel, centre ? rules.objectives.centreOpensAt : 0);
  const remaining = Math.max(0, rules.maxTicks - arrival);
  const duration = Math.min(remaining, Math.max(0, tick + horizon - arrival));
  const perTick = adjustedWeight(goal.weight, index);
  // Short-term projection plus a smaller contribution from later ticks.
  const value = perTick * (duration + 0.04 * (remaining-duration));
  return {arrival, remaining, value, bonus:spec.captureWeight === 2 ? value : 0};
}

// Maxima prevent double counting. The first visit starts the normal stream;
// the first double-value visit also starts the bonus stream.
function optimize(values, seed, n) {
  const main = new Array(n).fill(0), extra = new Array(n).fill(0);
  let baseline=0;
  for (let i=0;i<seed.length;i++) {
    const j=seed[i];
    if (j<0) continue;
    const v=values[i][j];
    main[j]=Math.max(main[j],v.value);
    extra[j]=Math.max(extra[j],v.bonus);
  }
  for (let j=0;j<n;j++) baseline+=main[j]+extra[j];
  main.fill(0); extra.fill(0);
  const current=[];
  let best=seed, bestValue=baseline;
  function visit(i,total) {
    if (i===values.length) {
      if (total>bestValue+1e-7) { bestValue=total; best=current.slice(); }
      return;
    }
    let any=false;
    // Try the baseline first so ties keep the original distribution.
    for (let offset=0;offset<n;offset++) {
      const j=(Math.max(0,seed[i])+offset)%n, v=values[i][j];
      if (!v) continue;
      any=true; current[i]=j;
      const a=main[j], b=extra[j];
      main[j]=Math.max(a,v.value); extra[j]=Math.max(b,v.bonus);
      visit(i+1,total+(main[j]-a)+(extra[j]-b));
      main[j]=a; extra[j]=b;
    }
    if (!any) { current[i]=-1; visit(i+1,total); }
  }
  visit(0,0);
  return bestValue>baseline*(1+requiredGain) ? best : seed;
}


// Use the ordinary v7 routes as the reference for a potential reassignment.
function revise(obs,reference) {
  const pieces=obs.units.filter(p=>p.alive);
  if (obs.tick-plannedAt<cadence && pieces.length===priorIds.length &&
      pieces.every((p,i)=>p.id===priorIds[i])) return revised;
  const matrix=pieces.map(p=>{
    const start=cell(p.x,p.y);
    return routes.map((r,j)=>forecast(p,obs.objectives[j],r.distance[start],obs.tick,j));
  });
  const seed=pieces.map(p=>reference.get(p.id) ?? -1);
  const best=optimize(matrix,seed,routes.length);
  priorIds=pieces.map(p=>p.id);
  plannedAt=obs.tick;
  revised=best===seed ? null : new Map(priorIds.map((id,i)=>[id,best[i]]));
  return revised;
}

globalThis.controller = {
  draft() { return ["scout", "mbt", "apc", "apc"]; },
  hello(h) {
    assignment = new Map(); lastPlan = -Infinity; roster = [];
    rules=h.rules; plannedAt=-Infinity; priorIds=[]; revised=null;
    grid = h.map;
    resetTrend(h.objectives.length);
    useV12 = grid.family === "nature" || grid.family === "bridge";
    horizon = useV12 ? 1100 : 1400;
    requiredGain = useV12 ? 0.08 : 0.14;
    predictFrom = useV12 ? 1300 : 1000;
    lookAhead = grid.family === "bridge" ? 4 : useV12 ? 3 : 2;
    team = h.side;
    speedByTile = h.rules.terrainSpeed;
    graph = buildGraph();
    routes = h.objectives.map(routeTo);
    graph = null;
  },
  tick(obs) {
    const units = [];
    trackScore(obs);
    // Use joint assignment only in cities. Keep the v4 fallback elsewhere.
    const greedy = grid.family !== "city";
    const occupancy = greedy ? routes.map(() => 0) : null;
    const targets = !greedy && obs.canMove ? plan(obs) : assignment;
    const reference = new Map();
    if (obs.canMove) for (const piece of obs.units) {
      if (!piece.alive) continue;
      const start = cell(piece.x, piece.y);
      let chosen = -1;
      if (greedy) {
        let bestScore = -1;
        for (const [i, goal] of obs.objectives.entries()) {
          const steps = routes[i].distance[start];
          if (steps < 0) continue;
          const baseCost = grid.family === "nature" ? 5 : 50;
          const weight = grid.family === "nature" && goal.weight === 4 ? 6 : goal.weight;
          const score = adjustedWeight(weight, i) / ((baseCost + steps) * (1 + 100 * occupancy[i]));
          if (score > bestScore) { chosen = i; bestScore = score; }
        }
        if (chosen < 0) continue;
        occupancy[chosen]++;
      } else {
        chosen = targets.get(piece.id);
        if (!(chosen >= 0)) continue;
      }
      reference.set(piece.id,chosen);
    }
    const enabled = obs.canMove && (obs.tick >= predictFrom || (earlyPlan && adapting)) && obs.score[team]<obs.score[1-team];
    const choices = (enabled && revise(obs,reference)) || reference;
    for (const piece of obs.units) {
      if (!piece.alive) continue;
      const order = { id: piece.id };
      units.push(order);
      if (obs.contacts.length) {
        let closest = null, best = Infinity;
        for (const contact of obs.contacts) {
          const d = Math.hypot(contact.x - piece.x, contact.y - piece.y);
          if (d < best) { best = d; closest = contact; }
        }
        order.aimAt = [closest.x, closest.y];
        order.fire = piece.reload === 0 ? order.aimAt : false;
      }
      let chosen = choices.get(piece.id);
      if (!(chosen>=0) || !obs.canMove) continue;
      const start = cell(piece.x,piece.y);
      const goal = obs.objectives[chosen];
      const open=goal.state==="empty";
      const mine=goal.owner===team;
      const stop=useV12 ? 0.95 : mine ? 0.9 : open ? 0.98 : 0.7;
      if (Math.hypot(goal.x - piece.x, goal.y - piece.y) < goal.radius * stop) continue;
      let next = routes[chosen].next[start];
      for (let look = 0; next >= 0 && look < lookAhead; look++) {
        const ahead = routes[chosen].next[next];
        if (ahead < 0 || !clearRay(piece.x/TILE,piece.y/TILE,ahead)) break;
        next = ahead;
      }
      const x = next < 0 ? goal.x : (next % grid.width + 0.5) * TILE;
      const y = next < 0 ? goal.y : (Math.floor(next / grid.width) + 0.5) * TILE;
      const heading = Math.round(Math.atan2(y - piece.y, x - piece.x) * 2048 / Math.PI);
      const turn = ((heading - piece.heading + 6144) % 4096) - 2048;
      order.steer = Math.max(-TILE, Math.min(TILE, turn * 1800));
      order.throttle = Math.abs(turn) < 680 ? TILE : 0;
    }
    return { tick: obs.tick, units };
  }
};
