import type { Actor } from "../player/PlayerController";
import type { ActorContext } from "../player/PlayerController";
import { WEAPONS } from "../combat/WeaponDefs";
import { resolveCircle } from "../world/MapDefs";

export class BotController {
  update(dt: number, bot: Actor, allActors: Actor[], ctx: ActorContext): void {
    if (!bot.alive) return;
    // track alive time for initial fire delay
    bot.botAliveTime += dt;
    // target selection
    const enemies = allActors.filter((a) => a.alive && a.team !== bot.team);
    const allies = allActors.filter((a) => a.alive && a.team === bot.team);
    if (enemies.length === 0) return;

    // during first 10s avoid targeting the human player
    let candidateEnemies = enemies;
    if (bot.botAliveTime < 10) {
      const nonPlayer = enemies.filter((e) => e.id !== "player");
      if (nonPlayer.length > 0) candidateEnemies = nonPlayer;
    }
    // pick target: nearest with LOS else nearest
    let target = bot.botTargetId ? candidateEnemies.find((e) => e.id === bot.botTargetId) : null;
    if (!target || !target.alive) target = null;
    if (!target) {
      // nearest
      let best = Infinity;
      for (const e of candidateEnemies) {
        const d = Math.hypot(e.pos.x - bot.pos.x, e.pos.z - bot.pos.z);
        if (d < best) { best = d; target = e; }
      }
    }
    if (!target) return;
    bot.botTargetId = target.id;

    const dx = target.pos.x - bot.pos.x;
    const dz = target.pos.z - bot.pos.z;
    const dist = Math.hypot(dx, dz);

    // LOS check
    let hasLOS = true;
    // simple: check midpoint height; use a raycast via ctx? We'll approximate by distance + not too far
    if (dist > 28) hasLOS = false;

    // update last known
    if (hasLOS) {
      bot.botLastKnown = { x: target.pos.x, z: target.pos.z, t: 0 };
    }
    bot.botLastKnown.t += dt;

    // zone safety
    const outside = ctx.safeZone.isOutside(bot.pos.x, bot.pos.z);
    const zoneCenter = ctx.safeZone.center || { x: 3, z: -2 };
    // aim yaw toward target (or last known)
    const aimX = hasLOS ? target.pos.x : (bot.botLastKnown.t < 3 ? bot.botLastKnown.x : target.pos.x);
    const aimZ = hasLOS ? target.pos.z : (bot.botLastKnown.t < 3 ? bot.botLastKnown.z : target.pos.z);
    const toAimX = aimX - bot.pos.x, toAimZ = aimZ - bot.pos.z;
    const aimYaw = Math.atan2(toAimX, toAimZ);
    bot.aimYaw = aimYaw;

    // movement decision
    let moveX = 0, moveZ = 0;
    const weapon = bot.inv.current;

    // if outside safe zone, move to center
    if (outside) {
      const cx = zoneCenter.x - bot.pos.x, cz = zoneCenter.z - bot.pos.z;
      const cl = Math.hypot(cx, cz) || 1;
      moveX = cx / cl; moveZ = cz / cl;
      bot.botState = "zone";
    } else if (dist < 4 && weapon === "kalem") {
      // melee engage: move toward target
      const cl = dist || 1;
      moveX = dx / cl; moveZ = dz / cl;
      bot.botState = "engage";
    } else if (hasLOS && dist < 22) {
      // strafe around target
      const ndx = dx / (dist || 1), ndz = dz / (dist || 1);
      // keep preferred distance ~12
      let radial = 0;
      if (dist < 9) radial = -1; // back up
      else if (dist > 16) radial = 1; // approach
      const tangent = 1; // strafe
      moveX = ndx * radial + (-ndz) * tangent * 0.6;
      moveZ = ndz * radial + (ndx) * tangent * 0.6;
      const ml = Math.hypot(moveX, moveZ);
      if (ml > 0) { moveX /= ml; moveZ /= ml; }
      bot.botState = "engage";
    } else if (hasLOS) {
      // approach
      const cl = dist || 1;
      moveX = dx / cl; moveZ = dz / cl;
      bot.botState = "hunt";
    } else {
      // hunt last known
      const lx = bot.botLastKnown.x - bot.pos.x, lz = bot.botLastKnown.z - bot.pos.z;
      const ll = Math.hypot(lx, lz);
      if (ll > 1) { moveX = lx / ll; moveZ = lz / ll; }
      bot.botState = "hunt";
    }

    // cover if low hp
    if (bot.hp < 35) {
      // move away from target
      const cl = dist || 1;
      moveX = -dx / cl; moveZ = -dz / cl;
      bot.botState = "cover";
    }

    // obstacle avoidance: if next step blocked, rotate move vector
    const speed = 5.0;
    const cand = resolveCircle({ x: bot.pos.x + moveX * speed * dt, z: bot.pos.z + moveZ * speed * dt }, 0.4, ctx.colliders);
    if (cand.hit) {
      // try 90-degree alternatives
      const opts = [{ x: -moveZ, z: moveX }, { x: moveZ, z: -moveX }];
      let best = null, bestDist = -1;
      for (const o of opts) {
        const c2 = resolveCircle({ x: bot.pos.x + o.x * speed * dt, z: bot.pos.z + o.z * speed * dt }, 0.4, ctx.colliders);
        if (!c2.hit) { best = o; break; }
      }
      if (best) { moveX = best.x; moveZ = best.z; }
    }
    bot.moveInput.x = moveX;
    bot.moveInput.z = moveZ;

    // aim pitch: slight lead
    bot.aimPitch = 0;
    const eyeY = bot.pos.y + 1.6;
    const targetY = (hasLOS ? target.pos.y + 1.1 : bot.pos.y + 1.1);
    const vdy = targetY - eyeY;
    const horiz = Math.hypot(dx, dz) || 1;
    bot.aimPitch = Math.atan2(vdy, horiz);

    // aim error (reaction) - human-like, moderate
    bot.botReaction -= dt;
    if (bot.botReaction <= 0) {
      bot.botAimError.x = (Math.random() - 0.5) * 0.12;
      bot.botAimError.y = (Math.random() - 0.5) * 0.08;
      bot.botReaction = 0.9 + Math.random() * 0.5;
    }
    bot.aimYaw += bot.botAimError.x;
    bot.aimPitch += bot.botAimError.y;

    // set aim origin/dir for WeaponSystem (used by Game when firing)
    bot.aimOrigin = { x: bot.pos.x, y: eyeY, z: bot.pos.z };
    const f = { x: Math.sin(bot.aimYaw) * Math.cos(bot.aimPitch), y: Math.sin(bot.aimPitch), z: Math.cos(bot.aimYaw) * Math.cos(bot.aimPitch) };
    bot.aimDir = f;
    bot.aimTarget = { x: bot.aimOrigin.x + f.x * 20, y: bot.aimOrigin.y + f.y * 20, z: bot.aimOrigin.z + f.z * 20 };
    (bot as any).aiming = true;

    // firing
    bot.wantFire = false;
    const botAliveTime = bot.botAliveTime;
    if (botAliveTime >= 3.0 && hasLOS && dist < (weapon === "kalem" ? 2.8 : (weapon === "cetvel" ? 16 : (weapon === "silgi" ? 35 : 0)))) {
      if (weapon !== "pecete" && weapon !== "deneme") {
        // don't shoot the human player during the first 10s
        const targetIsPlayer = target.id === "player";
        if (!(targetIsPlayer && bot.botAliveTime < 10)) {
          // only fire ~5-10% of the time for reduced accuracy
          const fireProb = weapon === "kalem" ? 0.04 : 0.06;
          if (Math.random() < fireProb) {
            bot.wantFire = true;
          }
        }
      }
    }
    // dash when melee close
    if (weapon === "kalem" && dist < 6 && dist > 2.5 && bot.dashCd <= 0) {
      bot.wantDash = true;
    }
    // bomb throw
    if (bot.inv.has("pecete") && bot.inv.bombs > 0 && hasLOS && dist < 13 && dist > 4) {
      // throw occasionally
      if (Math.random() < 0.02) {
        bot.wantBomb = true;
      }
    }
    // shield
    if (bot.inv.has("deneme") && bot.hp < 60 && !bot.shield.active && bot.shield.cooldown <= 0) {
      bot.wantShield = true;
    }
    // jump occasionally to dodge
    if (Math.random() < 0.005 && bot.grounded) bot.wantJump = true;
  }
}
