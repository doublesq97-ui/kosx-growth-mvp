(() => {
  const TAU = Math.PI * 2;
  const MAX_PARTICLES = 1400;
  const MOBILE_PARTICLES = 520;
  const POINTER_PATH_STEP = 6;
  const MAX_TRAIL_SAMPLES = 24;
  const RING_ROLL = -0.2;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const seeded = (index, salt = 0) => {
    const value = Math.sin(index * 91.73 + salt * 47.11) * 43758.5453;
    return value - Math.floor(value);
  };

  const bandCenters = [0.1, 0.29, 0.5, 0.71, 0.9];
  const particles = Array.from({ length: MAX_PARTICLES }, (_, index) => {
    const band = index % bandCenters.length;
    const bandNoise = (seeded(index, 2) + seeded(index, 3) - 1) * 0.14;
    return {
      angle: seeded(index, 1) * TAU,
      radiusT: clamp(bandCenters[band] + bandNoise, 0.015, 0.985),
      lift: (seeded(index, 4) - 0.5) * 1.7,
      size: 0.38 + seeded(index, 5) * 1.05,
      opacity: 0.52 + seeded(index, 6) * 0.48,
      tone: seeded(index, 7),
      orbitRate: 0.88 + seeded(index, 8) * 0.24,
      scatterSign: seeded(index, 9) > 0.5 ? 1 : -1,
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
      velocityX: 0,
      velocityY: 0,
      velocityZ: 0
    };
  });

  window.createOrbRingSystem = function createOrbRingSystem({ backCanvas, frontCanvas }) {
    const backContext = backCanvas?.getContext("2d");
    const frontContext = frontCanvas?.getContext("2d");
    if (!backContext || !frontContext) return null;

    let dpr = 1;
    let lastFrameTime = 0;
    let frameCount = 0;
    let trail = [];
    const pointer = {
      active: false,
      x: -9999,
      y: -9999,
      lastX: null,
      lastY: null,
      lastTime: 0,
      velocityX: 0,
      velocityY: 0
    };

    const clearContext = (context, canvas) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    function clear() {
      clearContext(backContext, backCanvas);
      clearContext(frontContext, frontCanvas);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(backCanvas.clientWidth || window.innerWidth));
      const height = Math.max(1, Math.round(backCanvas.clientHeight || window.innerHeight));
      [backCanvas, frontCanvas].forEach((canvas) => {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.dataset.ringWidth = String(width);
        canvas.dataset.ringHeight = String(height);
      });
      backContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      backCanvas.dataset.ringState = "ready";
      frontCanvas.dataset.ringState = "ready";
    }

    function pointerMove(event) {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;

      const now = event.timeStamp || performance.now();
      const canvasRect = frontCanvas.getBoundingClientRect();
      const x = event.clientX - canvasRect.left;
      const y = event.clientY - canvasRect.top;
      pointer.active = true;
      pointer.x = x;
      pointer.y = y;

      if (pointer.lastX === null || pointer.lastY === null) {
        pointer.lastX = x;
        pointer.lastY = y;
        pointer.lastTime = now;
        return;
      }

      const deltaX = x - pointer.lastX;
      const deltaY = y - pointer.lastY;
      const distance = Math.hypot(deltaX, deltaY);
      const elapsed = Math.max(8, now - pointer.lastTime);
      const frameScale = 16.667 / elapsed;
      pointer.velocityX = clamp(deltaX * frameScale, -18, 18);
      pointer.velocityY = clamp(deltaY * frameScale, -18, 18);

      const steps = Math.max(1, Math.ceil(distance / POINTER_PATH_STEP));
      for (let step = 1; step <= steps; step += 1) {
        const amount = step / steps;
        trail.push({
          x: pointer.lastX + deltaX * amount,
          y: pointer.lastY + deltaY * amount,
          velocityX: pointer.velocityX,
          velocityY: pointer.velocityY,
          life: 1
        });
      }
      if (trail.length > MAX_TRAIL_SAMPLES) {
        trail.splice(0, trail.length - MAX_TRAIL_SAMPLES);
      }

      pointer.lastX = x;
      pointer.lastY = y;
      pointer.lastTime = now;
    }

    function clearPointer() {
      pointer.active = false;
      pointer.lastX = null;
      pointer.lastY = null;
      pointer.velocityX = 0;
      pointer.velocityY = 0;
      trail = [];
    }

    function ringGeometry(width, scale) {
      const mobile = width <= 720;
      const outerBase = mobile ? Math.min(width * 0.38, 148) : Math.min(width * 0.272, 420);
      const outerRadius = outerBase * scale;
      return {
        mobile,
        outerRadius,
        innerRadius: outerRadius * (mobile ? 0.69 : 0.72),
        flatten: mobile ? 0.32 : 0.3,
        focalLength: outerRadius * 5.2,
        pointerRadius: mobile ? 48 : 64,
        maxOffset: mobile ? 24 : 42
      };
    }

    function projectParticle(particle, time, scene, geometry, staticFrame) {
      const orbit = staticFrame ? 0 : time * 0.000032 * particle.orbitRate;
      const angle = particle.angle + orbit;
      const radius = geometry.innerRadius + (geometry.outerRadius - geometry.innerRadius) * particle.radiusT;
      const localX = Math.cos(angle) * radius;
      const localZ = Math.sin(angle) * radius;
      const thickness = particle.lift * geometry.outerRadius * 0.017;
      const depth = localZ * 0.72 + particle.offsetZ;
      const perspective = geometry.focalLength / (geometry.focalLength - depth);
      const ellipseX = localX * perspective;
      const ellipseY = (localZ * geometry.flatten + thickness) * perspective;
      const cosRoll = Math.cos(RING_ROLL);
      const sinRoll = Math.sin(RING_ROLL);
      const rotatedX = ellipseX * cosRoll - ellipseY * sinRoll;
      const rotatedY = ellipseX * sinRoll + ellipseY * cosRoll;

      return {
        x: scene.centerX + rotatedX + particle.offsetX,
        y: scene.centerY + rotatedY + particle.offsetY,
        depth,
        perspective,
        front: depth >= 0
      };
    }

    function applySampleForce(particle, projected, geometry, frameDelta, x, y, velocityX, velocityY, life) {
      const deltaX = projected.x - x;
      const deltaY = projected.y - y;
      const distance = Math.hypot(deltaX, deltaY);
      if (distance >= geometry.pointerRadius || distance < 0.001) return false;

      const falloff = (1 - distance / geometry.pointerRadius) ** 2;
      const influence = falloff * life * frameDelta;
      const awayX = deltaX / distance;
      const awayY = deltaY / distance;
      const speed = Math.min(18, Math.hypot(velocityX, velocityY));
      const travelX = speed > 0.001 ? velocityX / speed : 0;
      const travelY = speed > 0.001 ? velocityY / speed : 0;
      const speedWeight = clamp(speed / 12, 0, 1);
      const impulse = 0.72 * influence;
      particle.velocityX += (awayX * 0.68 + travelX * 0.32 * speedWeight) * impulse;
      particle.velocityY += (awayY * 0.68 + travelY * 0.32 * speedWeight) * impulse;
      particle.velocityZ += particle.scatterSign * (0.1 + speed * 0.009) * influence;
      return true;
    }

    function applyPointerForce(particle, projected, geometry, frameDelta) {
      let affected = false;
      const start = Math.max(0, trail.length - 14);
      for (let index = start; index < trail.length; index += 1) {
        const sample = trail[index];
        affected = applySampleForce(
          particle,
          projected,
          geometry,
          frameDelta,
          sample.x,
          sample.y,
          sample.velocityX,
          sample.velocityY,
          sample.life
        ) || affected;
      }
      if (pointer.active) {
        affected = applySampleForce(
          particle,
          projected,
          geometry,
          frameDelta,
          pointer.x,
          pointer.y,
          pointer.velocityX,
          pointer.velocityY,
          0.58
        ) || affected;
      }
      return affected;
    }

    function integrateParticle(particle, geometry, frameDelta) {
      const spring = 0.018;
      const damping = Math.pow(0.885, frameDelta);
      particle.velocityX += -particle.offsetX * spring * frameDelta;
      particle.velocityY += -particle.offsetY * spring * frameDelta;
      particle.velocityZ += -particle.offsetZ * spring * frameDelta;
      particle.velocityX *= damping;
      particle.velocityY *= damping;
      particle.velocityZ *= damping;
      particle.offsetX += particle.velocityX * frameDelta;
      particle.offsetY += particle.velocityY * frameDelta;
      particle.offsetZ += particle.velocityZ * frameDelta;

      const distance = Math.hypot(particle.offsetX, particle.offsetY);
      if (distance > geometry.maxOffset) {
        const scale = geometry.maxOffset / distance;
        particle.offsetX *= scale;
        particle.offsetY *= scale;
        particle.velocityX *= 0.62;
        particle.velocityY *= 0.62;
      }
      particle.offsetZ = clamp(particle.offsetZ, -geometry.maxOffset * 0.65, geometry.maxOffset * 0.65);
    }

    function drawParticle(context, particle, projected, geometry) {
      const depthRatio = clamp(0.5 + projected.depth / (geometry.outerRadius * 2), 0, 1);
      const frontBoost = projected.front ? 1 : 0.58;
      const alpha = (0.12 + particle.opacity * 0.16) * frontBoost * (0.72 + depthRatio * 0.34);
      const size = particle.size * projected.perspective * (projected.front ? 1.08 : 0.78);

      let color = "rgb(226, 210, 190)";
      if (particle.tone >= 0.95) color = "rgb(246, 119, 50)";
      else if (particle.tone >= 0.7) color = "rgb(205, 79, 30)";

      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.beginPath();
      context.arc(projected.x, projected.y, Math.max(0.28, size), 0, TAU);
      context.fill();
    }

    function resetMotion() {
      particles.forEach((particle) => {
        particle.offsetX = 0;
        particle.offsetY = 0;
        particle.offsetZ = 0;
        particle.velocityX = 0;
        particle.velocityY = 0;
        particle.velocityZ = 0;
      });
      lastFrameTime = 0;
      clearPointer();
    }

    function render(time, scene, staticFrame = false) {
      if (!scene || scene.alpha <= 0) {
        clear();
        return;
      }

      const frameDelta = staticFrame || !lastFrameTime
        ? 1
        : clamp((time - lastFrameTime) / 16.667, 0.25, 2);
      lastFrameTime = time;
      const geometry = ringGeometry(scene.width, scene.scale);
      const particleCount = geometry.mobile ? MOBILE_PARTICLES : MAX_PARTICLES;

      if (staticFrame) resetMotion();
      clear();
      backContext.globalCompositeOperation = "source-over";
      frontContext.globalCompositeOperation = "source-over";
      const sampleMetrics = staticFrame || (frameCount + 1) % 30 === 0;
      let displacedCount = 0;
      let maxDisplacement = 0;
      let frontCount = 0;

      for (let index = 0; index < particleCount; index += 1) {
        const particle = particles[index];
        integrateParticle(particle, geometry, frameDelta);
        let projected = projectParticle(particle, time, scene, geometry, staticFrame);
        if (!staticFrame && (pointer.active || trail.length) && applyPointerForce(particle, projected, geometry, frameDelta)) {
          integrateParticle(particle, geometry, frameDelta * 0.32);
          projected = projectParticle(particle, time, scene, geometry, staticFrame);
        }
        if (sampleMetrics) {
          const displacement = Math.hypot(particle.offsetX, particle.offsetY);
          if (displacement > 0.8) displacedCount += 1;
          maxDisplacement = Math.max(maxDisplacement, displacement);
          if (projected.front) frontCount += 1;
        }
        drawParticle(projected.front ? frontContext : backContext, particle, projected, geometry);
      }

      backContext.globalAlpha = 1;
      frontContext.globalAlpha = 1;
      trail.forEach((sample) => { sample.life -= 0.09 * frameDelta; });
      trail = trail.filter((sample) => sample.life > 0);
      pointer.velocityX *= Math.pow(0.78, frameDelta);
      pointer.velocityY *= Math.pow(0.78, frameDelta);
      frameCount += 1;
      if (sampleMetrics) {
        backCanvas.dataset.ringParticles = String(particleCount);
        frontCanvas.dataset.ringParticles = String(particleCount);
        backCanvas.dataset.ringFrames = String(frameCount);
        frontCanvas.dataset.ringFrames = String(frameCount);
        backCanvas.dataset.ringTrail = String(trail.length);
        frontCanvas.dataset.ringTrail = String(trail.length);
        backCanvas.dataset.ringDisplaced = String(displacedCount);
        frontCanvas.dataset.ringDisplaced = String(displacedCount);
        backCanvas.dataset.ringMaxDisplacement = maxDisplacement.toFixed(2);
        frontCanvas.dataset.ringMaxDisplacement = maxDisplacement.toFixed(2);
        backCanvas.dataset.ringBackParticles = String(particleCount - frontCount);
        frontCanvas.dataset.ringFrontParticles = String(frontCount);
      }
    }

    function destroy() {
      clearPointer();
      clear();
      delete backCanvas.dataset.ringState;
      delete frontCanvas.dataset.ringState;
    }

    resize();
    return { clear, clearPointer, destroy, pointerMove, render, resize, resetMotion };
  };
})();
