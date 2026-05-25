class WaveCalculator {
    constructor(speedOfSound = 343) {
        this.speedOfSound = speedOfSound;
    }

    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    calculateDopplerFrequency(source, observerX, observerY, canvasWidth = 800, canvasHeight = 600) {
        const clampedX = this.clamp(source.x, 0, 100);
        const clampedY = this.clamp(source.y, 0, 100);
        const sourceX = (clampedX / 100) * canvasWidth;
        const sourceY = (clampedY / 100) * canvasHeight;

        const dx = observerX - sourceX;
        const dy = observerY - sourceY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 0.001) return source.frequency;

        const vr = (source.vx * dx + source.vy * dy) / distance;
        const denominator = this.speedOfSound - vr;

        if (Math.abs(denominator) < 0.001) return source.frequency;

        const observedFrequency = source.frequency * (this.speedOfSound / denominator);
        return this.clamp(observedFrequency, 20, 20000);
    }

    calculateWaveAmplitude(x, y, sources, enableDoppler = false, canvasWidth = 800, canvasHeight = 600, time = 0) {
        let totalAmplitude = 0;

        for (const source of sources) {
            const clampedX = this.clamp(source.x, 0, 100);
            const clampedY = this.clamp(source.y, 0, 100);
            const sourceX = (clampedX / 100) * canvasWidth;
            const sourceY = (clampedY / 100) * canvasHeight;

            const dx = x - sourceX;
            const dy = y - sourceY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            const frequency = enableDoppler ?
                this.calculateDopplerFrequency(source, x, y, canvasWidth, canvasHeight) :
                source.frequency;

            const safeFrequency = Math.max(1, frequency);
            const wavelength = this.speedOfSound / safeFrequency;
            const waveNumber = 2 * Math.PI / wavelength;
            const angularFrequency = 2 * Math.PI * safeFrequency;

            const attenuation = 1 / (1 + distance * 0.01);
            const phase = waveNumber * distance - angularFrequency * time + (source.phase || 0);
            const wave = source.amplitude * Math.cos(phase) * attenuation;

            totalAmplitude += wave;
        }

        return totalAmplitude;
    }

    superSamplePixel(x, y, sources, enableDoppler = false, canvasWidth = 800, canvasHeight = 600, time = 0, sampleRate = 2, step = 2) {
        let totalAmplitude = 0;

        for (let sy = 0; sy < sampleRate; sy++) {
            for (let sx = 0; sx < sampleRate; sx++) {
                const sampleX = x + (sx / sampleRate) * step;
                const sampleY = y + (sy / sampleRate) * step;
                totalAmplitude += this.calculateWaveAmplitude(
                    sampleX, sampleY, sources, enableDoppler,
                    canvasWidth, canvasHeight, time
                );
            }
        }

        return totalAmplitude / (sampleRate * sampleRate);
    }

    normalizeAmplitude(amplitude, sourceCount) {
        const normalized = (amplitude + sourceCount) / (2 * sourceCount);
        return this.clamp(normalized, 0, 1);
    }
}

module.exports = WaveCalculator;
