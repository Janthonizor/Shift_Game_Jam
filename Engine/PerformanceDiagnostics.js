
export class PerformanceDiagnostics {

    constructor() {

        this.performanceLogsEnabled = false;

        this.lastTimestamp = null;

        this.frameInterval = 0;
        this.executionTime = 0;

        this.frameIntervals = [];
        this.executionTimes = [];

        this.maxSamples = 120;

        this.sections = new Map();

        this.lastReport = 0;
        this.reportInterval = 1000;

        this.slowFrames = 0;
        this.missedFrames = 0;
        

    }
    
    set_enabled(enabled){
        this.performanceLogsEnabled = enabled;
    }

    beginFrame(timestamp) {

        if (!this.performanceLogsEnabled) return;

        this.frameStart = performance.now();

        if (this.lastTimestamp !== null) {

            this.frameInterval =
                timestamp - this.lastTimestamp;

            this.frameIntervals.push(this.frameInterval);

            if (this.frameIntervals.length > this.maxSamples) {
                this.frameIntervals.shift();
            }

            if (this.frameInterval > 20) {
                this.slowFrames++;
            }

            if (this.frameInterval > 25) {
                this.missedFrames++;
            }
        }

        this.lastTimestamp = timestamp;
    }

    endFrame() {

        if (!this.performanceLogsEnabled) return;

        this.executionTime =
            performance.now() - this.frameStart;

        this.executionTimes.push(this.executionTime);

        if (this.executionTimes.length > this.maxSamples) {
            this.executionTimes.shift();
        }

        this.report();
    }

    begin(name) {

        if (!this.performanceLogsEnabled) return 0;

        return performance.now();
    }

    end(name, start) {

        if (!this.performanceLogsEnabled) return;

        const elapsed = performance.now() - start;

        let section = this.sections.get(name);

        if (!section) {

            section = {
                last: 0,
                max: 0,
                total: 0,
                count: 0
            };

            this.sections.set(name, section);
        }

        section.last = elapsed;
        section.max = Math.max(section.max, elapsed);
        section.total += elapsed;
        section.count++;
    }

    getStats(values) {

        if (!values.length) {
            return {
                average: 0,
                max: 0,
                p95: 0
            };
        }

        const sorted = [...values].sort((a, b) => a - b);

        const total = values.reduce(
            (sum, value) => sum + value,
            0
        );

        return {
            average: total / values.length,
            max: Math.max(...values),
            p95: sorted[Math.floor(sorted.length * 0.95)]
        };
    }

    report() {

        if (!this.performanceLogsEnabled) return;

        const now = performance.now();

        if (now - this.lastReport < this.reportInterval) {
            return;
        }

        this.lastReport = now;

        const frame = this.getStats(this.frameIntervals);
        const execution = this.getStats(this.executionTimes);

        console.group("Performance Diagnostics");

        console.log("Frame Interval (ms):", {
            average: frame.average.toFixed(2),
            max: frame.max.toFixed(2),
            p95: frame.p95.toFixed(2)
        });

        console.log("JS Execution (ms):", {
            average: execution.average.toFixed(3),
            max: execution.max.toFixed(3),
            p95: execution.p95.toFixed(3)
        });

        console.log("Slow frames:", this.slowFrames);
        console.log("Long frame intervals:", this.missedFrames);

        for (const [name, section] of this.sections) {

            const average = section.count > 0
                ? section.total / section.count
                : 0;

            console.log(name, {
                last: section.last.toFixed(3),
                average: average.toFixed(3),
                max: section.max.toFixed(3)
            });

            section.total = 0;
            section.count = 0;
            section.max = 0;
        }

        console.groupEnd();

        this.slowFrames = 0;
        this.missedFrames = 0;
    }
}
