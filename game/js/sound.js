// GameSound - Procedural Web Audio API sound generator
// Synthesizes high-fidelity arcade sound effects dynamically in-browser (0 bytes assets required!)
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.engineOsc = null;
        this.engineOsc2 = null;
        this.engineGain = null;
        this.isEngineRunning = false;
    }

    // Lazily create AudioContext on first user interaction to satisfy browser security
    init() {
        if (this.ctx) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
    }

    play(type) {
        this.init();
        if (!this.ctx) return;

        // Resume context if suspended
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        switch (type) {
            case 'gunshot':
                this.synthesizeGunshot();
                break;
            case 'hit':
                this.synthesizeHit();
                break;
            case 'explode':
                this.synthesizeExplosion();
                break;
            case 'jump':
                this.synthesizeJump();
                break;
            case 'reload_ready':
                this.synthesizeReloadReady();
                break;
            case 'reload':
                this.synthesizeReload();
                break;
            case 'dry_fire':
                this.synthesizeDryFire();
                break;
            case 'hurt':
                this.synthesizeHurt();
                break;
            case 'gate_open':
                this.synthesizeGateOpen();
                break;
            case 'car_door_close':
                this.synthesizeCarDoor();
                break;
            case 'car_engine_start':
                this.startEngineSound();
                break;
            case 'car_crash':
                this.synthesizeCarCrash();
                break;
            case 'quest_complete':
                this.synthesizeQuestComplete();
                break;
            case 'wasted':
                this.synthesizeWasted();
                break;
        }
    }

    // Helper: Create a buffer containing White Noise
    getNoiseBuffer() {
        const size = this.ctx.sampleRate * 2.0; // 2 seconds
        const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < size; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    synthesizeGunshot() {
        // Gunshot = Sharp white noise with exponential decay
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer();

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.8, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

        // Lowpass filter to make it sound beefier (less clicky, more boom)
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.3);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        noise.start();

        // Metallic ring addition
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, this.ctx.currentTime);
        oscGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        oscGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

        osc.connect(oscGain);
        oscGain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
    }

    synthesizeHit() {
        // Combat target impact: brief high-pitch metallic beep
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.08);
    }

    synthesizeExplosion() {
        // Deep low-pass noise explosion + bass rumble
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer();

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + 1.2);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.2);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();

        // Bass rumble oscillator
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(60, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(20, this.ctx.currentTime + 0.8);
        oscGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
        oscGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);

        osc.connect(oscGain);
        oscGain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.8);
    }

    synthesizeJump() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(350, this.ctx.currentTime + 0.15);

        gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
    }

    synthesizeReloadReady() {
        // Sound of unholstering / equipping gun
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, this.ctx.currentTime);
        osc.frequency.setValueAtTime(660, this.ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.setValueAtTime(0, this.ctx.currentTime + 0.16);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.16);
    }

    synthesizeReload() {
        // Gun magazine insertion click clicks
        const now = this.ctx.currentTime;

        const playClick = (time) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(180, time);
            osc.frequency.setValueAtTime(100, time + 0.04);

            gain.gain.setValueAtTime(0.15, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(time);
            osc.stop(time + 0.06);
        };

        playClick(now);
        playClick(now + 0.45);
        playClick(now + 0.9);
    }

    synthesizeDryFire() {
        // Hollow tick
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.03);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.03);
    }

    synthesizeHurt() {
        // Pain red flash low grumble bend
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(45, this.ctx.currentTime + 0.25);

        gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.25);
    }

    synthesizeGateOpen() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(100, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(80, this.ctx.currentTime + 0.8);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.8);
    }

    synthesizeCarDoor() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(120, this.ctx.currentTime);
        osc.frequency.setValueAtTime(50, this.ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.18);
    }

    startEngineSound() {
        this.init();
        if (this.isEngineRunning) return;
        this.isEngineRunning = true;

        // Double Sawtooth detuned oscillator hums
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc2 = this.ctx.createOscillator();
        this.engineGain = this.ctx.createGain();

        this.engineOsc.type = 'sawtooth';
        this.engineOsc2.type = 'sawtooth';

        // Detune slightly for an aggressive roar
        this.engineOsc.frequency.setValueAtTime(55, this.ctx.currentTime); // A1 hum
        this.engineOsc2.frequency.setValueAtTime(55.6, this.ctx.currentTime);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180, this.ctx.currentTime);

        this.engineGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

        this.engineOsc.connect(filter);
        this.engineOsc2.connect(filter);
        filter.connect(this.engineGain);
        this.engineGain.connect(this.ctx.destination);

        this.engineOsc.start();
        this.engineOsc2.start();
    }

    setEnginePitch(normalizedSpeed) {
        if (!this.isEngineRunning || !this.engineOsc) return;

        // Map speed to oscillator frequency pitch (from 50Hz idle to 180Hz revs)
        const targetFreq = 50 + normalizedSpeed * 130;

        // Smooth transition (linear ramp)
        this.engineOsc.frequency.linearRampToValueAtTime(targetFreq, this.ctx.currentTime + 0.05);
        this.engineOsc2.frequency.linearRampToValueAtTime(targetFreq + 0.6, this.ctx.currentTime + 0.05);
    }

    stopEngineSound() {
        if (!this.isEngineRunning) return;
        this.isEngineRunning = false;

        if (this.engineOsc) {
            this.engineOsc.stop();
            this.engineOsc = null;
        }
        if (this.engineOsc2) {
            this.engineOsc2.stop();
            this.engineOsc2 = null;
        }
    }

    synthesizeCarCrash() {
        // Crash crunch = Short loud white noise + low pitch bend
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer();

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.4);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.7, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
    }

    synthesizeQuestComplete() {
        // Triumphant major chord sweep: C4 -> E4 -> G4 -> C5
        const now = this.ctx.currentTime;
        const playNote = (freq, startTime, duration) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, startTime);

            gain.gain.setValueAtTime(0.12, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration);
        };

        playNote(261.63, now, 0.3);       // C4
        playNote(329.63, now + 0.12, 0.3); // E4
        playNote(392.00, now + 0.24, 0.3); // G4
        playNote(523.25, now + 0.36, 0.6); // C5
    }

    synthesizeWasted() {
        this.stopEngineSound();
        // Slow sad minor chord sweep down
        const now = this.ctx.currentTime;
        const playNote = (freq, startTime, duration) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, startTime);

            gain.gain.setValueAtTime(0.15, startTime);
            gain.gain.linearRampToValueAtTime(0.001, startTime + duration);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(300, startTime);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(startTime);
            osc.stop(startTime + duration);
        };

        playNote(220.00, now, 0.8);       // A3
        playNote(185.00, now + 0.25, 1.0); // F#3
        playNote(146.83, now + 0.5, 1.2);  // D3
    }
}

// Global static audio engine instance
const GameSound = new SoundEngine();
