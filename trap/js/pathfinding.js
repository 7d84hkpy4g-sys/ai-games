// 迷宮陷阱師：深淵工坊 — 即時 BFS 尋路與動態迷宮改道引擎
window.DungeonPath = (() => {
  const DIRS = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 },
  ];

  // 從終點往回做 BFS，算出每格到終點的最短步數（支援選填測試阻擋格 testBlock）
  function computeFlowField(cols, rows, baseGrid, trapsMap, goal, testBlock = null) {
    const TILE = window.DungeonData.TILE;
    const dist = Array.from({ length: rows }, () => new Int16Array(cols).fill(-1));
    if (!goal) return dist;

    const qx = new Int16Array(cols * rows);
    const qy = new Int16Array(cols * rows);
    let head = 0;
    let tail = 0;

    dist[goal.y][goal.x] = 0;
    qx[tail] = goal.x;
    qy[tail] = goal.y;
    tail++;

    const isWalkable = (x, y) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
      if (testBlock && testBlock.x === x && testBlock.y === y) return false;
      const t = baseGrid[y][x];
      if (t === TILE.FIXED_WALL || t === TILE.PIT || t === TILE.LAVA) return false;
      const trap = trapsMap.get(`${x},${y}`);
      if (trap && (trap.id === 'wall' || trap.mountedOnWall)) return false;
      return true;
    };

    while (head < tail) {
      const cx = qx[head];
      const cy = qy[head];
      head++;
      const nextD = dist[cy][cx] + 1;

      for (let i = 0; i < 4; i++) {
        const nx = cx + DIRS[i].dx;
        const ny = cy + DIRS[i].dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (dist[ny][nx] !== -1) continue;
        if (!isWalkable(nx, ny)) continue;
        dist[ny][nx] = nextD;
        qx[tail] = nx;
        qy[tail] = ny;
        tail++;
      }
    }

    return dist;
  }

  // 檢查某個位置蓋石牆後，所有入口與場上所有敵人是否仍然有路走到終點！
  function canPlaceWall(cols, rows, baseGrid, trapsMap, spawns, goal, enemies, gx, gy, tileSize = 56) {
    const dist = computeFlowField(cols, rows, baseGrid, trapsMap, goal, { x: gx, y: gy });
    for (const s of spawns) {
      if (dist[s.y][s.x] === -1) return { ok: false, dist };
    }
    const cx = (gx + 0.5) * tileSize;
    const cy = (gy + 0.5) * tileSize;
    for (const e of enemies) {
      if (e.dead || e.falling) continue;
      const ex = Math.floor(e.x / tileSize);
      const ey = Math.floor(e.y / tileSize);
      // 禁止直接把石牆壓在敵人頭上或周圍重疊範圍
      if ((ex === gx && ey === gy) || Math.hypot(e.x - cx, e.y - cy) < tileSize * 0.62) {
        return { ok: false, dist };
      }
      if (ey >= 0 && ey < rows && ex >= 0 && ex < cols && baseGrid[ey][ex] !== window.DungeonData.TILE.PIT && baseGrid[ey][ex] !== window.DungeonData.TILE.LAVA) {
        if (dist[ey][ex] === -1) return { ok: false, dist };
      }
    }
    return { ok: true, dist };
  }

  // 根據距離場抽出從特定起點到終點的折線路徑（用來畫在石地上的發光粉筆路線！）
  function tracePath(dist, start, goal) {
    if (!start || !goal) return [];
    const rows = dist.length;
    const cols = dist[0].length;
    if (dist[start.y][start.x] === -1) return [];

    const path = [{ x: start.x, y: start.y }];
    let cx = start.x;
    let cy = start.y;
    let guard = cols * rows;

    while ((cx !== goal.x || cy !== goal.y) && guard-- > 0) {
      let bestX = cx;
      let bestY = cy;
      let bestD = dist[cy][cx];

      for (let i = 0; i < 4; i++) {
        const nx = cx + DIRS[i].dx;
        const ny = cy + DIRS[i].dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const nd = dist[ny][nx];
        if (nd !== -1 && nd < bestD) {
          bestD = nd;
          bestX = nx;
          bestY = ny;
        }
      }

      if (bestX === cx && bestY === cy) break;
      cx = bestX;
      cy = bestY;
      path.push({ x: cx, y: cy });
    }

    return path;
  }

  return { DIRS, computeFlowField, canPlaceWall, tracePath };
})();
