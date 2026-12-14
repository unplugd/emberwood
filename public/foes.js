(() => {
  "use strict";

  const shapes = new Map();

  function pixel(ctx, color, x, y, width = 1, height = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  // Render on the sprite grid so even sloping edges stay sharp when enlarged.
  function polygon(ctx, color, coordinates) {
    let rows = shapes.get(coordinates);
    if (!rows) {
      const vertices = coordinates.split(" ").map(pair => pair.split(",").map(Number));
      const limits = vertices.map(vertex => vertex[1]);
      rows = [];
      for (let y = Math.min(...limits); y < Math.max(...limits); y++) {
        const intersections = [];
        for (let i = 0; i < vertices.length; i++) {
          const [ax, ay] = vertices[i];
          const [bx, by] = vertices[(i + 1) % vertices.length];
          const sampleY = y + 0.5;
          if (sampleY < Math.min(ay, by) || sampleY >= Math.max(ay, by)) continue;
          intersections.push(ax + (bx - ax) * (sampleY - ay) / (by - ay));
        }
        intersections.sort((a, b) => a - b);
        for (let i = 0; i < intersections.length - 1; i += 2) {
          const left = Math.ceil(intersections[i] - 0.5);
          const right = Math.ceil(intersections[i + 1] - 0.5);
          if (right > left) rows.push([left, y, right - left]);
        }
      }
      shapes.set(coordinates, rows);
    }
    ctx.fillStyle = color;
    for (const [x, y, width] of rows) ctx.fillRect(x, y, width, 1);
  }

  function layers(ctx, planes) {
    for (const [color, coordinates] of planes) polygon(ctx, color, coordinates);
  }

  const slimeBody = [
    ["#29172b", "-9,-5 -8,-9 -5,-12 2,-13 6,-11 9,-7 9,-3 7,-1 -7,-1 -9,-3"],
    ["#972e51", "-8,-5 -7,-9 -4,-11 2,-12 6,-10 8,-6 8,-3 6,-2 -6,-2 -8,-3"],
    ["#d34d62", "-8,-6 -6,-9 -3,-11 2,-11 6,-9 7,-5 5,-3 -5,-3 -7,-4"],
    ["#f47975", "-7,-7 -5,-10 -2,-11 2,-11 5,-9 5,-6 2,-5 -5,-5"],
    ["#ffaea1", "-6,-8 -4,-10 0,-10 -1,-9 -4,-8 -5,-7"],
    ["#ef6271", "-6,-5 -3,-4 3,-4 6,-5 6,-3 -6,-3"],
    ["#ffcdc0", "-5,-9 -3,-9 -4,-7 -6,-7"],
  ];

  const sprout = [
    ["#292237", "-2,-11 -2,-14 -5,-16 -5,-18 -1,-18 1,-16 3,-19 6,-19 6,-16 4,-14 1,-13 1,-11"],
    ["#458a65", "-4,-17 -1,-17 1,-15 0,-13 -2,-14 -4,-15"],
    ["#76ba71", "1,-15 3,-18 5,-18 5,-16 3,-14 1,-13"],
    ["#c2d78b", "2,-16 3,-18 5,-18 4,-17"],
  ];

  function drawSlime(ctx, time, state, progress) {
    const bouncing = Math.sin(time * (state === "walk" ? 12 : 4));
    let squash = Math.round(bouncing);
    if (state === "warn") squash = 2;
    if (state === "attack") squash = -Math.round(Math.sin(progress * Math.PI) * 2);
    ctx.save();
    ctx.translate(0, Math.max(0, squash));
    ctx.scale(1 + Math.max(0, squash) * 0.06, 1 - squash * 0.12);
    layers(ctx, slimeBody);
    layers(ctx, sprout);

    if (state === "stun" || Math.floor(time * 9) % 41 < 2) {
      pixel(ctx, "#482038", -3, -6, 2);
      pixel(ctx, "#482038", 3, -6, 2);
    } else {
      pixel(ctx, "#482038", -3, -8, 2, 3);
      pixel(ctx, "#482038", 3, -8, 2, 3);
      pixel(ctx, "#ffe0ce", -3, -8);
      pixel(ctx, "#ffe0ce", 3, -8);
    }
    pixel(ctx, "#ff9a98", -6, -5, 2);
    pixel(ctx, "#ff9a98", 6, -5);
    pixel(ctx, "#6b2845", 0, -5, 2);
    if (state === "warn" || state === "attack") pixel(ctx, "#6b2845", 1, -4);
    ctx.restore();
  }

  const wingsUp = [
    ["#281b3d", "-3,-10 -7,-12 -10,-17 -14,-18 -13,-14 -12,-9 -9,-10 -7,-7 -4,-8"],
    ["#533466", "-4,-10 -8,-12 -11,-16 -13,-17 -12,-13 -11,-10 -9,-11 -7,-8 -5,-9"],
    ["#9c5c9f", "-5,-10 -8,-12 -11,-16 -12,-16 -10,-12 -8,-11 -7,-9"],
    ["#ba7db7", "-7,-11 -11,-16 -12,-17 -13,-17 -10,-14"],
  ];

  const wingsDown = [
    ["#281b3d", "-2,-10 -6,-11 -10,-10 -14,-8 -13,-6 -12,-3 -10,-6 -7,-4 -6,-7 -3,-7"],
    ["#563668", "-4,-10 -8,-10 -12,-8 -13,-7 -12,-5 -10,-7 -8,-5 -6,-8"],
    ["#9b62a3", "-5,-9 -8,-10 -11,-9 -12,-8 -9,-8 -8,-7"],
    ["#be80bb", "-7,-9 -9,-10 -12,-9 -12,-8"],
  ];

  const wingsOut = [
    ["#281b3d", "-3,-10 -8,-14 -12,-13 -15,-11 -13,-9 -12,-7 -10,-9 -8,-7 -6,-8 -4,-6"],
    ["#523068", "-4,-10 -8,-13 -11,-12 -14,-11 -12,-8 -10,-10 -8,-8 -6,-9 -5,-8"],
    ["#9c60a8", "-4,-9 -8,-13 -11,-12 -13,-11 -10,-11 -8,-10 -7,-9"],
    ["#be80bb", "-8,-13 -11,-12 -12,-11 -9,-12"],
  ];

  const batBody = [
    ["#281b3d", "-5,-16 -2,-14 2,-14 5,-16 6,-13 5,-11 6,-9 5,-5 3,-4 2,-2 1,-4 -1,-4 -2,-2 -3,-4 -5,-5 -6,-8 -5,-11 -6,-13"],
    ["#57386e", "-5,-15 -2,-13 2,-13 5,-15 5,-12 4,-11 5,-8 4,-5 -3,-5 -5,-7 -4,-11 -5,-12"],
    ["#875696", "-4,-11 -2,-13 2,-13 4,-11 4,-7 2,-5 -2,-5 -4,-7"],
    ["#ae75ad", "-4,-11 -2,-13 1,-13 3,-12 2,-11 -3,-10"],
    ["#c676a1", "-5,-14 -3,-13 -4,-12"],
    ["#c676a1", "5,-14 5,-12 3,-13"],
  ];

  function drawBat(ctx, time, state, progress) {
    const beat = Math.sin(time * (state === "warn" ? 27 : 18));
    const wings = beat < -0.32 ? wingsDown : beat > 0.32 ? wingsUp : wingsOut;
    const height = Math.round(Math.sin(time * 6) * 1.4);
    const lunge = state === "attack" ? Math.round(Math.sin(progress * Math.PI) * 3) : 0;
    ctx.save();
    ctx.translate(lunge, height);
    layers(ctx, wings);
    ctx.save();
    ctx.scale(-1, 1);
    layers(ctx, wings);
    ctx.restore();
    layers(ctx, batBody);
    pixel(ctx, "#2c1b3b", -3, -10, 2, 2);
    pixel(ctx, "#2c1b3b", 2, -10, 2, 2);
    if (state !== "stun") {
      pixel(ctx, "#ffd497", -2, -10);
      pixel(ctx, "#ffd497", 3, -10);
    }
    pixel(ctx, "#482447", 0, -8, 2);
    pixel(ctx, "#e7b6c9", -1, -7);
    pixel(ctx, "#e7b6c9", 2, -7);
    ctx.restore();
  }

  const stoneFoot = [
    ["#19212d", "-3,-11 3,-11 4,-7 3,-3 5,-2 5,0 -4,0 -5,-2 -4,-5"],
    ["#39494e", "-2,-10 2,-10 3,-7 2,-3 4,-2 4,-1 -4,-1 -4,-3 -3,-5"],
    ["#5c6865", "-2,-8 1,-8 2,-7 1,-4 -3,-4"],
    ["#798477", "-3,-3 2,-3 3,-2 -3,-2"],
    ["#273740", "-2,-7 0,-7 0,-5 2,-4 1,-4 -1,-5"],
  ];

  const guardian = [
    ["#17202b", "-9,-24 -5,-25 1,-24 6,-23 10,-20 11,-16 8,-11 7,-8 2,-6 -4,-7 -8,-9 -10,-16"],
    ["#36474d", "-8,-23 -5,-24 1,-23 6,-22 9,-20 10,-16 7,-12 6,-9 2,-7 -4,-8 -7,-10 -9,-16"],
    ["#576863", "-6,-22 -1,-22 5,-21 8,-17 6,-13 3,-11 -3,-11 -6,-14 -8,-18"],
    ["#728175", "-6,-21 -1,-21 4,-20 4,-19 -1,-19 -3,-17 -7,-17"],
    ["#293a43", "-5,-17 -2,-16 -1,-13 4,-12 5,-11 -3,-11 -5,-13"],
    ["#192532", "-2,-32 3,-32 7,-29 8,-25 7,-21 3,-19 -2,-19 -5,-21 -6,-26 -5,-30"],
    ["#424f54", "-2,-31 3,-31 6,-29 7,-25 6,-22 3,-20 -2,-20 -4,-22 -5,-26 -4,-29"],
    ["#758176", "-3,-29 0,-31 3,-31 5,-29 5,-27 -4,-27"],
    ["#9b9d82", "-2,-30 2,-31 3,-30 1,-29 -3,-29"],
    ["#26333f", "-4,-27 5,-27 7,-25 5,-23 -3,-23 -4,-24"],
    ["#48555b", "-4,-23 2,-23 4,-21 2,-20 -2,-20"],
    ["#68796f", "-2,-23 2,-23 2,-22 -1,-22"],
  ];

  const guardianArm = [
    ["#19222d", "-6,-2 -3,-6 2,-7 6,-5 6,-1 4,2 4,6 1,9 -3,9 -5,6 -4,2"],
    ["#485a58", "-5,-2 -3,-5 2,-6 5,-4 5,-1 3,2 3,6 1,8 -3,8 -4,6 -3,2"],
    ["#738374", "-3,-5 2,-6 4,-4 3,-3 -2,-3 -4,-1"],
    ["#293944", "-3,1 3,1 2,4 -3,4"],
    ["#5d6d66", "-3,5 2,5 2,7 0,8 -3,8"],
  ];

  const club = [
    ["#231e2d", "-2,2 -2,-9 -4,-11 -4,-20 -2,-23 4,-24 8,-21 8,-13 5,-10 2,-9 2,2"],
    ["#553b3b", "-1,1 -1,-10 -3,-12 -3,-19 -1,-22 4,-23 7,-21 7,-13 4,-11 1,-10 1,1"],
    ["#785347", "-2,-18 0,-21 5,-22 6,-20 4,-18 3,-14 0,-12 -2,-13"],
    ["#9e7654", "0,-20 4,-22 5,-21 2,-19 1,-14 -1,-13"],
    ["#28333c", "-4,-17 0,-18 8,-18 8,-15 0,-15 -4,-14"],
    ["#646968", "-3,-17 0,-18 5,-18 5,-17 0,-16 -3,-15"],
    ["#929182", "-2,-17 0,-18 2,-18 1,-17 -1,-16"],
  ];

  function drawGuardian(ctx, time, state, progress) {
    const walk = state === "walk" ? Math.round(Math.sin(time * 10) * 2) : 0;
    const breathe = state === "walk" ? -Math.abs(walk) : -Math.floor((Math.sin(time * 3) + 1) / 2 + 0.35);
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.translate(direction * 5 + direction * walk, Math.min(0, direction * walk));
      ctx.scale(direction, 1);
      layers(ctx, stoneFoot);
      ctx.restore();
    }
    ctx.translate(0, breathe);
    ctx.save();
    ctx.translate(-8, -17);
    layers(ctx, guardianArm);
    ctx.restore();

    layers(ctx, guardian);
    pixel(ctx, "#1f635c", -3, -26, 8, 2);
    pixel(ctx, "#61d7a4", -2, -26, 6);
    pixel(ctx, "#c5fac6", 1, -26, 2);
    pixel(ctx, "#71b08b", -5, -18);
    pixel(ctx, "#71b08b", -3, -19, 2);
    pixel(ctx, "#86aa7b", 4, -13);
    pixel(ctx, "#86aa7b", 5, -14);
    pixel(ctx, "#20323a", 1, -16, 2);
    pixel(ctx, "#20323a", 2, -15);

    ctx.save();
    ctx.translate(7, -16);
    let angle = 0.11;
    if (state === "warn") angle = -0.2 - progress * 1.5;
    if (state === "attack") angle = -1.65 + progress * 3.5;
    if (state === "walk") angle += walk * 0.07;
    ctx.rotate(angle);
    ctx.save();
    ctx.translate(5, 9);
    layers(ctx, club);
    ctx.restore();
    layers(ctx, guardianArm);
    ctx.restore();
  }

  const antler = [
    ["#241b31", "-5,-38 -10,-43 -13,-48 -18,-47 -22,-49 -25,-53 -24,-56 -22,-55 -21,-52 -18,-51 -20,-56 -19,-60 -17,-59 -17,-55 -14,-52 -14,-57 -12,-60 -10,-59 -11,-55 -10,-50 -9,-47 -5,-44 -3,-42"],
    ["#634655", "-5,-40 -9,-44 -12,-49 -18,-48 -22,-50 -24,-54 -24,-55 -23,-55 -22,-52 -19,-50 -17,-50 -19,-55 -19,-58 -18,-59 -18,-55 -16,-52 -13,-50 -13,-56 -12,-59 -11,-59 -12,-54 -11,-50 -9,-46 -4,-42"],
    ["#a47967", "-7,-43 -11,-47 -14,-50 -18,-49 -23,-53 -23,-54 -20,-51 -16,-50 -19,-56 -18,-58 -18,-55 -16,-52 -13,-51 -12,-58 -11,-59 -12,-54 -11,-51 -10,-47 -7,-45"],
    ["#c1a086", "-22,-53 -21,-52 -18,-51 -17,-50 -20,-50"],
    ["#c1a086", "-18,-58 -18,-55 -16,-52 -16,-51 -18,-53 -19,-56"],
    ["#c1a086", "-12,-58 -12,-55 -11,-51 -12,-51 -13,-56"],
  ];

  const spiritLeg = [
    ["#20192c", "-5,-16 5,-16 7,-10 5,-5 8,-3 8,0 -7,0 -9,-2 -7,-5 -7,-10"],
    ["#42304a", "-4,-15 4,-15 6,-10 4,-5 7,-3 7,-1 -7,-1 -8,-2 -6,-5 -6,-9"],
    ["#614459", "-4,-13 4,-13 4,-10 2,-6 -3,-4 -5,-6 -5,-9"],
    ["#805d69", "-4,-10 0,-12 2,-11 0,-8 -3,-6 -4,-7"],
    ["#765263", "-6,-3 0,-5 5,-4 6,-2 2,-2 -1,-3 -4,-2 -7,-2"],
  ];

  const spiritArm = [
    ["#21182e", "-7,-4 -3,-8 5,-10 9,-8 12,-13 12,-4 10,2 8,5 8,11 12,15 12,18 9,19 6,15 6,20 3,20 1,17 0,20 -3,19 -5,15 -5,10 -6,7 -8,3"],
    ["#4d3453", "-6,-4 -3,-7 5,-9 9,-7 11,-11 11,-4 9,2 7,5 7,11 11,15 11,17 9,17 5,13 5,19 3,19 1,15 -1,18 -2,18 -4,15 -4,10 -5,7 -7,3"],
    ["#6f4a65", "-6,-3 -2,-6 4,-8 9,-6 11,-10 10,-3 6,0 3,1 -1,5 -5,4"],
    ["#936675", "-5,-3 -2,-5 4,-7 7,-6 2,-4 -1,-3 -3,0 -5,0"],
    ["#3b2948", "-6,4 -2,5 2,3 6,2 8,3 6,5 6,8 2,8 0,7 -4,9"],
    ["#6b4662", "-4,10 0,8 4,9 6,8 6,11 3,13 -2,13 -3,16"],
    ["#a46d7c", "-3,10 0,9 3,10 2,11 -3,12"],
    ["#d96a9d", "7,-3 8,-4 9,-4 8,-2 5,1 4,1"],
    ["#b15085", "2,5 4,4 4,5 2,7 1,7"],
  ];

  const spiritTorso = [
    ["#1f172c", "-13,-40 -5,-43 4,-43 12,-39 16,-34 16,-24 13,-16 10,-12 13,-8 9,-8 6,-5 2,-9 0,-5 -3,-9 -8,-5 -10,-8 -14,-8 -11,-14 -15,-21 -16,-31"],
    ["#47304d", "-12,-39 -4,-42 4,-42 11,-38 15,-34 15,-24 12,-16 9,-12 11,-9 8,-9 6,-7 2,-10 0,-7 -3,-10 -8,-7 -9,-9 -12,-9 -10,-14 -14,-21 -15,-31"],
    ["#69435f", "-12,-36 -6,-40 6,-40 12,-37 14,-32 13,-25 10,-19 7,-16 4,-17 1,-14 -2,-16 -6,-15 -10,-19 -13,-25 -14,-31"],
    ["#80556f", "-12,-35 -6,-39 6,-39 10,-36 8,-33 6,-32 0,-34 -6,-31 -10,-32"],
    ["#392840", "-14,-28 -11,-25 -8,-24 -7,-23 -7,-19 -10,-18 -13,-22"],
    ["#392840", "14,-27 10,-24 8,-24 7,-22 9,-19 12,-20"],
    ["#38263e", "-10,-17 -6,-18 -1,-16 2,-16 5,-17 10,-16 8,-13 4,-12 0,-13 -3,-12 -8,-13"],
    ["#714761", "-9,-14 -4,-13 0,-14 4,-13 8,-14 8,-12 5,-11 1,-12 -1,-10 -5,-12 -8,-11"],
    ["#976a7b", "-8,-13 -4,-12 -3,-11 -6,-11 -8,-12"],
    ["#976a7b", "4,-12 8,-13 8,-12 5,-11"],
    ["#32233c", "-7,-29 -3,-32 3,-32 8,-29 8,-24 5,-19 0,-16 -6,-20 -8,-24"],
    ["#8d426e", "-6,-28 -2,-31 3,-31 7,-28 7,-24 4,-20 0,-18 -5,-21 -7,-24"],
    ["#b66086", "-5,-28 -2,-30 2,-30 6,-27 6,-24 3,-21 0,-19 -4,-22 -6,-25"],
    ["#7d365e", "-4,-27 0,-29 4,-27 5,-24 2,-21 0,-20 -3,-22 -5,-25"],
    ["#d04b91", "-3,-27 0,-28 3,-27 4,-24 1,-21 -2,-22 -4,-24"],
    ["#fa78b4", "-2,-26 0,-27 3,-26 3,-24 0,-22 -2,-23 -3,-24"],
    ["#ffb0c8", "-1,-26 1,-26 2,-25 0,-23 -2,-24"],
  ];

  const spiritMask = [
    ["#231b2f", "-11,-47 -8,-49 -2,-50 4,-50 9,-48 12,-44 11,-40 8,-38 7,-33 3,-29 -2,-29 -7,-32 -9,-38 -11,-41"],
    ["#655066", "-10,-46 -7,-48 -2,-49 4,-49 8,-47 11,-44 10,-41 7,-38 6,-33 3,-30 -2,-30 -6,-33 -8,-38 -10,-41"],
    ["#a6908a", "-9,-46 -6,-48 -1,-49 4,-48 8,-46 10,-44 9,-41 6,-38 5,-34 2,-31 -2,-31 -5,-33 -6,-38 -9,-41"],
    ["#d7c1a0", "-8,-46 -6,-48 -1,-48 4,-47 8,-45 8,-42 5,-39 4,-36 1,-33 -2,-33 -4,-35 -5,-39 -8,-42"],
    ["#f1dbb2", "-6,-46 -3,-48 1,-48 4,-47 6,-46 3,-46 1,-45 -1,-45 -3,-46"],
    ["#624552", "-8,-44 -5,-45 -3,-44 -1,-42 -2,-39 -5,-39 -7,-41"],
    ["#624552", "2,-43 5,-45 8,-44 8,-42 6,-39 3,-39 1,-41"],
    ["#2b1d37", "-7,-43 -5,-44 -2,-42 -3,-40 -5,-40 -6,-41"],
    ["#2b1d37", "2,-42 5,-44 7,-43 6,-41 4,-40 3,-40"],
    ["#896674", "-1,-40 1,-40 2,-37 0,-36 -2,-37"],
    ["#4f3b53", "-1,-38 1,-38 1,-36 -1,-36"],
    ["#8d6e76", "-2,-32 -2,-35 -1,-35 -1,-32"],
    ["#8d6e76", "1,-32 1,-35 2,-35 2,-33"],
  ];

  function drawSpirit(ctx, time, state, progress) {
    const walk = state === "walk" ? Math.round(Math.sin(time * 7) * 2) : 0;
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.translate(direction * (8 + walk), Math.min(0, direction * walk));
      ctx.scale(direction, 1);
      layers(ctx, spiritLeg);
      ctx.restore();
    }
    const warning = state === "warn" || state === "attack";
    const sway = Math.round(Math.sin(time * 2.8));
    ctx.translate(0, Math.abs(walk) * -0.5 + Math.min(0, sway));
    for (const direction of [-1, 1]) {
      ctx.save();
      const arm = warning ? Math.sin(progress * Math.PI) : (sway + 1) * 0.15;
      ctx.translate(direction * 14, -29);
      ctx.scale(direction, 1);
      ctx.rotate((state === "warn" ? -1.15 : -0.66) * arm);
      layers(ctx, spiritArm);
      ctx.restore();
    }
    layers(ctx, spiritTorso);
    if (warning || Math.sin(time * 4.2) > 0.5) {
      pixel(ctx, "#ffd8dc", 0, -25, 2);
      pixel(ctx, "#ffd8dc", -1, -24);
      pixel(ctx, "#ff86b1", 4, -26);
      pixel(ctx, "#ff86b1", -5, -25);
    }

    ctx.save();
    ctx.translate(state === "stun" ? -2 : sway, state === "warn" ? 1 : 0);
    layers(ctx, antler);
    ctx.save();
    ctx.scale(-1, 1);
    layers(ctx, antler);
    ctx.restore();
    layers(ctx, spiritMask);
    if (state !== "stun") {
      pixel(ctx, "#c4458a", -6, -43, 2);
      pixel(ctx, "#c4458a", 4, -43, 2);
      pixel(ctx, "#fd8aba", -5, -42, 2);
      pixel(ctx, "#fd8aba", 3, -42, 2);
      pixel(ctx, "#ffd1dc", -4, -42);
      pixel(ctx, "#ffd1dc", 3, -42);
    }
    pixel(ctx, "#f1dbb4", 0, -46);
    pixel(ctx, "#ad7280", 0, -45);
    ctx.restore();
  }

  const drawers = Object.freeze({
    slime: drawSlime,
    bat: drawBat,
    guard: drawGuardian,
    boss: drawSpirit,
  });

  window.drawFoe = function drawFoe(ctx, kind, time, dir, state, progress = 0) {
    const draw = drawers[kind];
    if (!Object.hasOwn(drawers, kind)) return;

    ctx.save();
    ctx.scale(Math.cos(dir) < 0 ? -1 : 1, 1);
    if (state === "stun") {
      ctx.translate(Math.round(Math.sin(time * 68)), 0);
    }
    draw(ctx, time, state, progress);
    ctx.restore();
  };
})();
