// 浏览器版推箱子求解器：只算“下一步”方向
(function (global) {
    function parseState(player, boxes, wallsSet, goalsArr, cols, rows) {
      // 构造字符网格，再复用 BFS
      const grid = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => " ")
      );
      for (const k of wallsSet) {
        const [x, y] = k.split(",").map(Number);
        if (grid[y] && grid[y][x] !== undefined) grid[y][x] = "#";
      }
      for (const g of goalsArr) {
        if (grid[g.y] && grid[g.y][g.x] !== undefined) grid[g.y][g.x] = ".";
      }
      for (const b of boxes) {
        const ch = grid[b.y][b.x] === "." ? "*" : "$";
        grid[b.y][b.x] = ch;
      }
      const pch = grid[player.y][player.x] === "." ? "+" : "@";
      grid[player.y][player.x] = pch;
      return grid.map(r => r.join("")).join("\n");
    }
  
    function solveRaw(str, maxStates = 800000) {
      const lines = str.replace(/\r/g, "").split("\n");
      const H = lines.length;
      const W = Math.max(...lines.map(l => l.length));
      const walls = new Set();
      const goals = new Set();
      const boxes = [];
      let player = null;
  
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const c = lines[y][x] || " ";
          const k = x + "," + y;
          if (c === "#") walls.add(k);
          if (c === "." || c === "*" || c === "+") goals.add(k);
          if (c === "$" || c === "*") boxes.push(k);
          if (c === "@" || c === "+") player = k;
        }
      }
  
      const dirs = [
        ["U", 0, -1],
        ["D", 0, 1],
        ["L", -1, 0],
        ["R", 1, 0]
      ];
  
      function key(p, b) {
        return p + "|" + [...b].sort().join(";");
      }
  
      function move(p, b, dir) {
        const [name, dx, dy] = dir;
        const [px, py] = p.split(",").map(Number);
        const nx = px + dx, ny = py + dy;
        const nk = nx + "," + ny;
        if (walls.has(nk)) return null;
  
        let nb = b;
        if (b.has(nk)) {
          const bx = nx + dx, by = ny + dy;
          const bk = bx + "," + by;
          if (walls.has(bk) || b.has(bk)) return null;
          nb = new Set(b);
          nb.delete(nk);
          nb.add(bk);
        }
        return { p: nk, b: nb, dir: name };
      }
  
      function deadlock(b) {
        for (const k of b) {
          if (goals.has(k)) continue;
          const [x, y] = k.split(",").map(Number);
          const up = walls.has(x + "," + (y - 1));
          const down = walls.has(x + "," + (y + 1));
          const left = walls.has((x - 1) + "," + y);
          const right = walls.has((x + 1) + "," + y);
          if ((up || down) && (left || right)) return true;
        }
        return false;
      }
  
      const startB = new Set(boxes);
      const q = [{ p: player, b: startB, path: "" }];
      const seen = new Set([key(player, startB)]);
      let head = 0;
  
      while (head < q.length) {
        const cur = q[head++];
        if ([...cur.b].every(k => goals.has(k))) return cur.path;
        if (q.length > maxStates) return null;
  
        for (const dir of dirs) {
          const res = move(cur.p, cur.b, dir);
          if (!res) continue;
          if (deadlock(res.b)) continue;
          const k = key(res.p, res.b);
          if (seen.has(k)) continue;
          seen.add(k);
          q.push({ p: res.p, b: res.b, path: cur.path + res.dir });
        }
      }
      return null;
    }
  
    // 对外接口：传当前局面，返回方向序列（U/D/L/R），无解返回 null
    function solveState(player, boxes, wallsSet, goalsArr, cols, rows) {
      const str = parseState(player, boxes, wallsSet, goalsArr, cols, rows);
      return solveRaw(str);
    }
  
    global.SokobanHint = { solveState, solveRaw };
  })(window);