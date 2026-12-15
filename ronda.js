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

globalThis.controller = {
  draft() { return ["scout", "mbt", "apc", "apc"]; },
  hello(h) {
    grid = h.map;
    team = h.side;
    speedByTile = h.rules.terrainSpeed;
    graph = buildGraph();
    routes = h.objectives.map(routeTo);
    graph = null;
  },
  tick(obs) {
    const units = [];
    const occupancy = routes.map(() => 0);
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
      let bestScore = -1, chosen = -1;
      const start = cell(piece.x, piece.y);
      for (const [i, goal] of obs.objectives.entries()) {
        const steps = routes[i].distance[start];
        if (steps < 0) continue;
        const baseCost = grid.family === "nature" ? 5 : 50;
        const score = goal.weight / ((baseCost + steps) * (1 + 100 * occupancy[i]));
        if (score > bestScore) { chosen = i; bestScore = score; }
      }
      if (chosen < 0 || !obs.canMove) continue;
      occupancy[chosen]++;
      const goal = obs.objectives[chosen];
      if (Math.hypot(goal.x - piece.x, goal.y - piece.y) < goal.radius * 0.9) continue;
      let next = routes[chosen].next[start];
      for (let look = 0; next >= 0 && look < (grid.family === "nature" ? 7 : 2); look++) {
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




