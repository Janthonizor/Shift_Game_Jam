export class RenderPerformanceManager {

    constructor(gl) {

        this.gl = gl;
        this.performanceLogsEnabled = false;
        this.gpuTimerExtension = this.performanceLogsEnabled
            ? gl.getExtension("EXT_disjoint_timer_query_webgl2")
            : null;
        this.maxPendingGpuQueries = 64;
        this.maxGpuQueriesPerFrame = 16;
        this.gpuQuerySampleRate = 1;
        this.statsIntervalMs = 10000;
        this.slowFrameThresholdMs = 25;
        this.gpuSpikeThresholdMs = 8;
        this.maxRecentFrames = 240;

        this.frameId = 0;
        this.skippedGpuQueries = 0;
        this.unsampledGpuDraws = 0;
        this.sampledGpuQueries = 0;
        this.previousFrameTimestamp = null;
        this.currentFrame = null;
        this.pendingGpuQueries = [];
        this.availableGpuQueries = [];
        this.gpuDrawCounts = new Map();
        this.frameRecords = new Map();
        this.gpuTimingStats = new Map();
        this.cpuTimingStats = new Map();
        this.frameSpikeEvents = [];
        this.gpuSpikeEvents = [];
        this.suppressedFrameSpikeEvents = 0;
        this.suppressedGpuSpikeEvents = 0;
        this.statsWindowStartedAt = this.performanceLogsEnabled
            ? performance.now()
            : 0;
    }

    beginFrame(state, timestamp) {

        if (!this.performanceLogsEnabled) return;

        if (
            performance.now() - this.statsWindowStartedAt >=
            this.statsIntervalMs
        ) {
            this.flushTimingStats();
        }

        const frameTimestamp = Number.isFinite(timestamp)
            ? timestamp
            : performance.now();

        const intervalMs = this.previousFrameTimestamp === null
            ? null
            : frameTimestamp - this.previousFrameTimestamp;

        this.previousFrameTimestamp = frameTimestamp;
        this.frameId++;
        this.currentFrame = {
            id: this.frameId,
            state,
            start: performance.now(),
            intervalMs,
            cpuCalls: {},
            gpuSamples: [],
            pendingGpuQueries: 0,
            gpuDisjoint: false
        };
        this.frameRecords.set(this.currentFrame.id, this.currentFrame);
        this.pruneFrameRecords();

        this.measure("performance.gpuQueryPoll", () => {
            this.pollGpuQueries();
        });
    }

    measure(name, callback, details = null) {

        if (!this.performanceLogsEnabled || !this.currentFrame) {
            return callback();
        }

        const frame = this.currentFrame;
        const start = performance.now();

        try {
            return callback();
        } finally {
            const durationMs = performance.now() - start;
            this.recordFrameTiming(frame, name, durationMs, details);
            if (this.shouldTrackCpuTiming(name)) {
                this.recordTiming(
                    this.cpuTimingStats,
                    frame.state,
                    name,
                    durationMs
                );
            }
        }
    }

    measureGpu(name, callback, details = null) {

        const extension = this.gpuTimerExtension;

        if (
            !this.performanceLogsEnabled ||
            !this.currentFrame ||
            !extension
        ) {
            return callback();
        }

        const drawCount = this.gpuDrawCounts.get(name) ?? 0;
        this.gpuDrawCounts.set(name, drawCount + 1);
        if (drawCount % this.gpuQuerySampleRate !== 0) {
            this.unsampledGpuDraws++;
            return callback();
        }

        if (this.pendingGpuQueries.length >= this.maxPendingGpuQueries) {
            this.skippedGpuQueries++;
            return callback();
        }

        const query = this.availableGpuQueries.pop() ??
            this.gl.createQuery();

        if (!query) {
            this.skippedGpuQueries++;
            return callback();
        }

        this.gl.beginQuery(extension.TIME_ELAPSED_EXT, query);

        const frame = this.currentFrame;
        const queryEntry = {
            query,
            name,
            state: frame.state,
            frameId: frame.id,
            details: details ? { ...details } : null
        };

        try {
            return callback();
        } finally {
            this.gl.endQuery(extension.TIME_ELAPSED_EXT);
            this.pendingGpuQueries.push(queryEntry);
            frame.pendingGpuQueries++;
            this.sampledGpuQueries++;
        }
    }

    pollGpuQueries() {

        if (
            !this.performanceLogsEnabled ||
            !this.gpuTimerExtension ||
            this.pendingGpuQueries.length === 0
        ) {
            return;
        }

        const gl = this.gl;
        const available = [];
        const batch = this.pendingGpuQueries.splice(
            0,
            this.maxGpuQueriesPerFrame
        );

        for (const entry of batch) {
            if (
                gl.getQueryParameter(
                    entry.query,
                    gl.QUERY_RESULT_AVAILABLE
                )
            ) {
                available.push(entry);
            } else {
                this.pendingGpuQueries.push(entry);
            }
        }

        if (available.length === 0) return;

        if (gl.getParameter(this.gpuTimerExtension.GPU_DISJOINT_EXT)) {
            const discardedEntries = [
                ...this.pendingGpuQueries,
                ...available
            ];
            for (const entry of discardedEntries) {
                gl.deleteQuery(entry.query);
                const frame = this.frameRecords.get(entry.frameId);
                if (frame) {
                    frame.pendingGpuQueries--;
                    frame.gpuDisjoint = true;
                }
            }

            for (const query of this.availableGpuQueries) {
                gl.deleteQuery(query);
            }

            this.pendingGpuQueries = [];
            this.availableGpuQueries = [];
            return;
        }

        for (const entry of available) {
            const nanoseconds = gl.getQueryParameter(
                entry.query,
                gl.QUERY_RESULT
            );

            this.availableGpuQueries.push(entry.query);
            this.recordGpuSample(
                entry.name,
                nanoseconds / 1e6,
                entry.state,
                entry.frameId,
                entry.details
            );
        }
    }

    recordGpuSample(name, durationMs, state, frameId, details) {
        this.recordTiming(this.gpuTimingStats, state, name, durationMs);

        const frame = this.frameRecords.get(frameId);
        if (frame) {
            frame.pendingGpuQueries--;
            frame.gpuSamples.push({
                name,
                durationMs: Number(durationMs.toFixed(2)),
                details
            });
        }

        if (durationMs >= this.gpuSpikeThresholdMs) {
            if (this.gpuSpikeEvents.length < 20) {
                this.gpuSpikeEvents.push({
                    frame: frameId,
                    state,
                    pass: name,
                    gpuMs: Number(durationMs.toFixed(2)),
                    frameIntervalMs: frame?.intervalMs === null ||
                        frame?.intervalMs === undefined
                        ? null
                        : Number(frame.intervalMs.toFixed(2)),
                    renderCpuMs: frame?.renderCpuMs === undefined
                        ? null
                        : Number(frame.renderCpuMs.toFixed(2)),
                    loopTotalMs: frame?.loopTimings?.total === undefined
                        ? null
                        : Number(frame.loopTimings.total.toFixed(2))
                });
            } else {
                this.suppressedGpuSpikeEvents++;
            }
        }
    }

    endFrame() {

        if (!this.performanceLogsEnabled || !this.currentFrame) return;

        const endFrameStart = performance.now();
        const frame = this.currentFrame;
        this.currentFrame = null;
        frame.cpuMs = performance.now() - frame.start;
        frame.renderCpuMs = frame.cpuMs;

        this.recordTiming(
            this.cpuTimingStats,
            frame.state,
            "render.total",
            frame.cpuMs
        );
        if (frame.intervalMs !== null) {
            this.recordTiming(
                this.cpuTimingStats,
                frame.state,
                "raf.interval",
                frame.intervalMs
            );
        }

        return {
            frame: frame.id,
            state: frame.state,
            renderCpuMs: Number(frame.cpuMs.toFixed(2)),
            rafIntervalMs: frame.intervalMs === null
                ? null
                : Number(frame.intervalMs.toFixed(2)),
            managerEndFrameMs: Number(
                (performance.now() - endFrameStart).toFixed(2)
            )
        };
    }

    shouldTrackCpuTiming(name) {
        return name.startsWith("shader.") ||
            name.startsWith("gl.") ||
            name.startsWith("data.") ||
            name.startsWith("gameplay.") ||
            name.startsWith("frame.") ||
            name === "performance.gpuQueryPoll";
    }

    recordTiming(stats, state, name, durationMs) {
        if (
            !this.performanceLogsEnabled ||
            !Number.isFinite(durationMs)
        ) {
            return;
        }

        const key = `${state}\u0000${name}`;
        let sample = stats.get(key);

        if (!sample) {
            sample = {
                state,
                name,
                count: 0,
                minMs: durationMs,
                maxMs: durationMs,
                totalMs: 0,
                samples: []
            };
            stats.set(key, sample);
        }

        sample.count++;
        sample.totalMs += durationMs;
        sample.minMs = Math.min(sample.minMs, durationMs);
        sample.maxMs = Math.max(sample.maxMs, durationMs);
        sample.samples.push(durationMs);
    }

    recordFrameTiming(frame, name, durationMs, details = null) {
        if (
            !this.performanceLogsEnabled ||
            !frame ||
            !Number.isFinite(durationMs)
        ) {
            return;
        }

        let timing = frame.cpuCalls[name];
        if (!timing) {
            timing = {
                count: 0,
                totalMs: 0,
                maxMs: 0
            };
            frame.cpuCalls[name] = timing;
        }

        timing.count++;
        timing.totalMs += durationMs;
        timing.maxMs = Math.max(timing.maxMs, durationMs);
        if (details) {
            timing.details = { ...details };
        }
    }

    recordLoopTimings(state, timings, frameId = null) {
        if (!this.performanceLogsEnabled) return;

        for (const [name, durationMs] of Object.entries(timings)) {
            this.recordTiming(
                this.cpuTimingStats,
                state,
                `loop.${name}`,
                durationMs
            );
        }

        const frame = this.frameRecords.get(frameId);
        if (!frame) return;

        frame.loopTimings = { ...timings };
        for (const [name, durationMs] of Object.entries(timings)) {
            this.recordFrameTiming(
                frame,
                `loop.${name}`,
                durationMs
            );
        }

        const reasons = [];
        if (timings.total >= this.slowFrameThresholdMs) {
            reasons.push("loop.total");
        }
        if (frame.renderCpuMs >= this.slowFrameThresholdMs) {
            reasons.push("render.total");
        }
        if (frame.intervalMs >= this.slowFrameThresholdMs) {
            reasons.push("raf.interval");
        }

        if (reasons.length > 0) {
            frame.spikeReasons = reasons;
            if (this.frameSpikeEvents.length < 20) {
                this.frameSpikeEvents.push(frame);
            } else {
                this.suppressedFrameSpikeEvents++;
            }
        }

        this.pruneFrameRecords();
    }

    pruneFrameRecords() {
        if (!this.performanceLogsEnabled) return;

        while (this.frameRecords.size > this.maxRecentFrames) {
            const oldestFrameId = this.frameRecords.keys().next().value;
            this.frameRecords.delete(oldestFrameId);
        }
    }

    flushTimingStats() {

        if (!this.performanceLogsEnabled) return;

        const now = performance.now();
        const formatStats = stats => Array.from(stats.values())
            .map(sample => {
                const sortedSamples = sample.samples
                    .slice()
                    .sort((a, b) => a - b);
                const p95Index = Math.ceil(sortedSamples.length * 0.95) - 1;

                return {
                    state: sample.state,
                    name: sample.name,
                    count: sample.count,
                    minMs: Number(sample.minMs.toFixed(2)),
                    maxMs: Number(sample.maxMs.toFixed(2)),
                    rangeMs: Number(
                        (sample.maxMs - sample.minMs).toFixed(2)
                    ),
                    averageMs: Number(
                        (sample.totalMs / sample.count).toFixed(2)
                    ),
                    p95Ms: Number(sortedSamples[p95Index].toFixed(2))
                };
            })
            .filter(sample => sample.maxMs >= 1 || sample.p95Ms >= 1)
            .sort((a, b) =>
                String(a.state).localeCompare(String(b.state)) ||
                a.name.localeCompare(b.name)
            );

        console.info("[RENDER STATS] " + JSON.stringify({
            schemaVersion: 6,
            windowMs: Math.round(now - this.statsWindowStartedAt),
            gpuTimerSupported: Boolean(this.gpuTimerExtension),
            gpuQuerySampling: {
                everyNthDraw: this.gpuQuerySampleRate,
                sampledQueries: this.sampledGpuQueries,
                unsampledDraws: this.unsampledGpuDraws
            },
            pendingGpuQueries: this.pendingGpuQueries.length,
            skippedGpuQueries: this.skippedGpuQueries,
            frameSpikes: this.frameSpikeEvents.map(frame => ({
                frame: frame.id,
                state: frame.state,
                reasons: frame.spikeReasons,
                rafIntervalMs: frame.intervalMs === null
                    ? null
                    : Number(frame.intervalMs.toFixed(2)),
                loopTotalMs: frame.loopTimings?.total === undefined
                    ? null
                    : Number(frame.loopTimings.total.toFixed(2)),
                renderCpuMs: frame.renderCpuMs === undefined
                    ? null
                    : Number(frame.renderCpuMs.toFixed(2)),
                topCpuCalls: Object.entries(frame.cpuCalls)
                    .filter(([, timing]) => timing.maxMs >= 1)
                    .sort((a, b) => b[1].maxMs - a[1].maxMs)
                    .slice(0, 5)
                    .map(([name, timing]) => ({
                        name,
                        maxMs: Number(timing.maxMs.toFixed(2))
                    })),
                gpuOutliers: frame.gpuSamples
                    .filter(sample =>
                        sample.durationMs >= this.gpuSpikeThresholdMs
                    )
            })),
            suppressedSpikeEvents: {
                frames: this.suppressedFrameSpikeEvents,
                gpuPasses: this.suppressedGpuSpikeEvents
            },
            gpuSpikes: this.gpuSpikeEvents,
            gpuDraws: formatStats(this.gpuTimingStats),
            cpuCalls: formatStats(this.cpuTimingStats)
        }));

        this.gpuTimingStats.clear();
        this.cpuTimingStats.clear();
        this.frameSpikeEvents = [];
        this.gpuSpikeEvents = [];
        this.suppressedFrameSpikeEvents = 0;
        this.suppressedGpuSpikeEvents = 0;
        this.statsWindowStartedAt = now;
        this.skippedGpuQueries = 0;
        this.unsampledGpuDraws = 0;
        this.sampledGpuQueries = 0;
    }

}
