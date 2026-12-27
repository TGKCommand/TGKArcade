    /* (Jon, 2026-12-27) the camera looks back ONLY when the player backs up on purpose: the brake held from a standstill, no gas. A car that spins, or slides backward out of a drift, keeps the camera behind it, whatever its angle. Same rule in every mode; looks only */
    var rvBr = (lastBits & B.BRK) !== 0 && (lastBits & B.THR) === 0; if (!rvBr || !cam.init || sim.phase !== 'racing') cam.revAsk = false; else if (sim.grounded && Math.sqrt(sim.u * sim.u + sim.v * sim.v) < 2) cam.revAsk = true;
    var revNow = cam.revAsk === true && sim.u < -1.5 && !sim.rolled && sim.phase === 'racing';
