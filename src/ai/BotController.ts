import type { Actor } from "../player/PlayerController";
import type { ActorContext } from "../player/PlayerController";
import { WEAPONS } from "../combat/WeaponDefs";
import { resolveCircle } from "../world/MapDefs";

export class BotController {
  update(dt: number, bot: Actor, allActors: Actor[], ctx: ActorContext): void {
    if (!bot.alive) return;
    bot.botAliveTime += dt;
    const enemies = allActors.filter((a) => a.alive && a.team !== bot.team);
    const allies = allActors.filter((a) => a.alive && a.team === bot.team);
    if (enemies.length === 0) return;

    let candidateEnemies = enemies;
    if (bot.botAliveTime < 10) {
      const nonPlayer = enemies.filter((e) => e.id !== "player");
      if (nonPlayer.length > 0) candidateEnemies = nonPlayer;
    }
    let target = bot.botTargetId ? candidateEnemies.find((e) => e.id === bot.botTargetId) : null;
    if (!target || !target.alive) target = null;
    if (!target) {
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

    let hasLOS = true;
    if (dist > 28) hasLOS = false;

    if (hasLOS) {
      bot.botLastKnown = { x: target.pos.x, z: target.pos.z, t: 0 };
    }
    bot.botLastKnown.t += dt;

    const outside = ctx.safeZone.isOutside(bot.pos.x, bot.pos.z);
    const zoneCenter = ctx.safeZone.center || { x: 3, z: -2 };
    const aimX = hasLOS ? target.pos.x : (bot.botLastKnown.t < 3 ? bot.botLastKnown.x : target.pos.x);
    const aimZ = hasLOS ? target.pos.z : (bot.botLastKnown.t < 3 ? bot.botLastKnown.z : target.pos.z);
    const toAimX = aimX - bot.pos.x, toAimZ = aimZ - bot.pos.z;
    const aimYaw = Math.atan2(toAimX, toAimZ);
    bot.aimYaw = aimYaw;

    let moveX = 0, moveZ = 0;
    const weapon = bot.inv.current;

    if (outside) {
      const cx = zoneCenter.x - bot.pos.x, cz = zoneCenter.z - bot.pos.z;
      const cl = Math.hypot(cx, cz) || 1;
      moveX = cx / cl; moveZ = cz / cl;
      bot.botState = "zone";
    } else if (dist < 4 && weapon === "kalem") {
      const cl = dist || 1;
      moveX = dx / cl; moveZ = dz / cl;
      bot.botState = "engage";
    } else if (hasLOS && dist < 22) {
      const ndx = dx / (dist || 1), ndz = dz / (dist || 1);
      let radial = 0;
      if (dist < 9) radial = -1;
      else if (dist > 16) radial = 1;
      const tangent = 1;
      moveX = ndx * radial + (-ndz) * tangent * 0.6;
      moveZ = ndz * radial + (ndx) * tangent * 0.6;
      const ml = Math.hypot(moveX, moveZ);
      if (ml > 0) { moveX /= ml; moveZ /= ml; }
      bot.botState = "engage";
    } else if (hasLOS) {
      const cl = dist || 1;
      moveX = dx / cl; moveZ = dz / cl;
      bot.botState = "hunt";
    } else {
      const lx = bot.botLastKnown.x - bot.pos.x, lz = bot.botLastKnown.z - bot.pos.z;
      const ll = Math.hypot(lx, lz);
      if (ll > 1) { moveX = lx / ll; moveZ = lz / ll; }
      bot.botState = "hunt";
    }

    if (bot.hp < 35) {
      const cl = dist || 1;
      moveX = -dx / cl; moveZ = -dz / cl;
      bot.botState = "cover";
    }

    const speed = 5.0;
    const cand = resolveCircle({ x: bot.pos.x + moveX * speed * dt, z: bot.pos.z + moveZ * speed * dt }, 0.4, ctx.colliders);
    if (cand.hit) {
      const opts = [{ x: -moveZ, z: moveX }, { x: moveZ, z: -moveX }];
      let best = null;
      for (const o of opts) {
        const c2 = resolveCircle({ x: bot.pos.x + o.x * speed * dt, z: bot.pos.z + o.z * speed * dt }, 0.4, ctx.colliders);
        if (!c2.hit) { best = o; break; }
      }
      if (best) { moveX = best.x; moveZ = best.z; }
    }
    bot.moveInput.x = moveX;
    bot.moveInput.z = moveZ;

    bot.aimPitch = 0;
    const eyeY = bot.pos.y + 1.6;
    const targetY = (hasLOS ? target.pos.y + 1.1 : bot.pos.y + 1.1);
    const vdy = targetY - eyeY;
    const horiz = Math.hypot(dx, dz) || 1;
    bot.aimPitch = Math.atan2(vdy, horiz);

    bot.botReaction -= dt;
    if (bot.botReaction <= 0) {
      bot.botAimError.x = (Math.random() - 0.5) * 0.18;
      bot.botAimError.y = (Math.random() - 0.5) * 0.12;
      bot.botReaction = 1.2 + Math.random() * 0.6;
    }
    bot.aimYaw += bot.botAimError.x;
    bot.aimPitch += bot.botAimError.y;

    bot.aimOrigin = { x: bot.pos.x, y: eyeY, z: bot.pos.z };
    const f = { x: Math.sin(bot.aimYaw) * Math.cos(bot.aimPitch), y: Math.sin(bot.aimPitch), z: Math.cos(bot.aimYaw) * Math.cos(bot.aimPitch) };
    bot.aimDir = f;
    bot.aimTarget = { x: bot.aimOrigin.x + f.x * 20, y: bot.aimOrigin.y + f.y * 20, z: bot.aimOrigin.z + f.z * 20 };
    (bot as any).aiming = true;

    bot.wantFire = false;
    const botAliveTime = bot.botAliveTime;
    if (botAliveTime >= 5.0 && hasLOS && dist < (weapon === "kalem" ? 2.8 : (weapon === "cetvel" ? 16 : (weapon === "silgi" ? 35 : 0)))) {
      if (weapon !== "pecete" && weapon !== "deneme") {
        const targetIsPlayer = target.id === "player";
        if (!(targetIsPlayer && bot.botAliveTime < 10)) {
          const fireProb = weapon === "kalem" ? 0.02 : 0.03;
          if (Math.random() < fireProb) {
            bot.wantFire = true;
          }
        }
      }
    }
    if (weapon === "kalem" && dist < 6 && dist > 2.5 && bot.dashCd <= 0) {
      bot.wantDash = true;
    }
    if (bot.inv.has("pecete") && bot.inv.bombs > 0 && hasLOS && dist < 13 && dist > 4) {
      if (Math.random() < 0.01) {
        bot.wantBomb = true;
      }
    }
    if (bot.inv.has("deneme") && bot.hp < 60 && !bot.shield.active && bot.shield.cooldown <= 0) {
      bot.wantShield = true;
    }
    if (Math.random() < 0.005 && bot.grounded) bot.wantJump = true;
  }
}
