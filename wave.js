/**
 * wave.js - Premium Cloth/Silk Waves Background
 * Designed by Antigravity
 * A fluid, interactive background simulation that mimics flowing fabric.
 */

(function () {
    const canvas = document.createElement('canvas');
    canvas.id = 'wave-bg';
    Object.assign(canvas.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        height: '100%',
        zIndex: '-1',
        pointerEvents: 'none',
        background: 'linear-gradient(to bottom, #0f172a, #111827)'
    });
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let width, height;

    // Configuration
    const waveCount = 5;
    const segments = 80; // Optimized for performance and smoothness
    const mouse = { x: -1000, y: -1000, lerpX: -1000, lerpY: -1000, active: false };

    class WaveLayer {
        constructor(index) {
            this.index = index;
            this.points = [];
            this.init();
        }

        init() {
            this.amplitude = 30 + this.index * 20;
            this.speed = 0.5 + (this.index * 0.2);
            this.hue = 240 + (this.index * 12); // Deep blues to purples
            this.yBase = height * (0.4 + (this.index * 0.12));
            this.wavelength = 0.0015 + (this.index * 0.0005);
        }

        draw(time) {
            ctx.beginPath();

            for (let i = 0; i <= segments; i++) {
                const x = (width / segments) * i;

                // Multi-layered Sine for cloth texture
                let y = Math.sin(x * this.wavelength + time * this.speed + this.index) * this.amplitude;
                y += Math.sin(x * 0.004 - time * this.speed * 0.7) * (this.amplitude * 0.4);
                y += Math.cos(x * 0.01 + time * 0.2) * 5; // Fine detail ripples

                // Mouse Interaction (Magnetic Displacement)
                const dx = x - mouse.lerpX;
                const dy = (this.yBase + y) - mouse.lerpY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const radius = 350;

                if (dist < radius) {
                    const power = Math.pow(1 - dist / radius, 1.5);
                    y -= power * 120; // Pushes the "fabric" inwards/upwards
                }

                if (i === 0) {
                    ctx.moveTo(x, this.yBase + y);
                } else {
                    ctx.lineTo(x, this.yBase + y);
                }
            }

            // Fill shape
            ctx.lineTo(width, height);
            ctx.lineTo(0, height);
            ctx.closePath();

            // Silk Gradient
            const gradient = ctx.createLinearGradient(0, this.yBase - 100, 0, height);
            const opacity = 0.15 + (0.05 * this.index);
            gradient.addColorStop(0, `hsla(${this.hue}, 80%, 60%, ${opacity})`);
            gradient.addColorStop(0.5, `hsla(${this.hue}, 70%, 40%, ${opacity * 0.8})`);
            gradient.addColorStop(1, `hsla(${this.hue}, 90%, 10%, 0)`);

            ctx.fillStyle = gradient;
            ctx.fill();

            // Highlight border
            ctx.strokeStyle = `hsla(${this.hue}, 100%, 85%, ${opacity * 1.5})`;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    let layers = [];
    function setup() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        layers = [];
        for (let i = 0; i < waveCount; i++) {
            layers.push(new WaveLayer(i));
        }
    }

    window.addEventListener('resize', setup);
    setup();

    document.addEventListener('mousemove', e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
    });

    function animate(now) {
        const time = now * 0.001; // Seconds

        // Smoothly follow mouse
        mouse.lerpX += (mouse.x - mouse.lerpX) * 0.05;
        mouse.lerpY += (mouse.y - mouse.lerpY) * 0.05;

        ctx.clearRect(0, 0, width, height);

        // Draw from back to front
        layers.forEach(layer => layer.draw(time));

        requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
})();
