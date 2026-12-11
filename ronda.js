// Battle.training Season 3. Route each piece to a scoring tile on the game grid.
const TILE = 65536;
let grid, team, speedByTile, routes;

function cell(x, y) {
  return Math.floor(y / TILE) * grid.width + Math.floor(x / TILE);
}

function routeTo(goal) {
  const size = grid.width * grid.height;
  const distance = new Int32Array(size).fill(-1);
  const next = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  let count = 0;
  const gx = goal.x / TILE, gy = goal.y / TILE, radius = goal.radius / TILE * 0.85;
  for (let y = Math.max(0, Math.floor(gy-radius)); y < Math.min(grid.height,gy+radius); y++) {
    for (let x = Math.max(0, Math.floor(gx-radius)); x < Math.min(grid.width,gx+radius); x++) {
      const i = y * grid.width + x;
      if (speedByTile[grid.terrain[i]] && Math.hypot(x+0.5-gx,y+0.5-gy) <= radius) {
        queue[count++] = i;
        distance[i] = 0;
      }
    }
  }
  for (let head = 0; head < count; head++) {
    const here = queue[head];
    const col = here % grid.width;
    const neighbors = [here - grid.width, here + grid.width];
    if (col > 0) neighbors.push(here - 1);
    if (col + 1 < grid.width) neighbors.push(here + 1);
    for (const dx of [-1,1]) {
      if (col+dx<0 || col+dx>=grid.width || !speedByTile[grid.terrain[here+dx]]) continue;
      for (const dy of [-grid.width, grid.width]) {
        if (speedByTile[grid.terrain[here+dy]]) neighbors.push(here+dx+dy);
      }
    }
    for (const n of neighbors) {
      if (n < 0 || n >= size || distance[n] >= 0 || !speedByTile[grid.terrain[n]]) continue;
      distance[n] = distance[here] + 1;
      next[n] = here;
      queue[count++] = n;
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
    routes = h.objectives.map(routeTo);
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
        const priority = 1;
        const score = priority * goal.weight / ((5 + steps) * (1 + 100 * occupancy[i]));
        if (score > bestScore) { chosen = i; bestScore = score; }
      }
      if (chosen < 0 || !obs.canMove) continue;
      occupancy[chosen]++;
      const goal = obs.objectives[chosen];
      if (Math.hypot(goal.x - piece.x, goal.y - piece.y) < goal.radius * 0.9) continue;
      let next = routes[chosen].next[start];
      for (let look = 0; next >= 0 && look < 7; look++) {
        const ahead = routes[chosen].next[next];
        if (ahead < 0 || !clearRay(piece.x/TILE,piece.y/TILE,ahead)) break;
        next = ahead;
      }
      const x = next < 0 ? goal.x : (next % grid.width + 0.5) * TILE;
      const y = next < 0 ? goal.y : (Math.floor(next / grid.width) + 0.5) * TILE;
      const heading = Math.round(Math.atan2(y - piece.y, x - piece.x) * 2048 / Math.PI);
      const turn = ((heading - piece.heading + 6144) % 4096) - 2048;
      order.steer = Math.max(-TILE, Math.min(TILE, turn * 1800));
      order.throttle = Math.abs(turn) < 400 ? TILE : 0;
    }
    return { tick: obs.tick, units };
  }
};




