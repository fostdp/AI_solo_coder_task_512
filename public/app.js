class SoundWaveInterference {
    constructor() {
        this.canvas = document.getElementById('waveCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.isPaused = false;
        this.time = 0;
        this.speedOfSound = 343;
        this.extraSourceCount = 0;

        this.sources = [
            { frequency: 440, amplitude: 1, phase: 0, x: 30, y: 50, vx: 0, vy: 0 },
            { frequency: 440, amplitude: 1, phase: 0, x: 70, y: 50, vx: 0, vy: 0 }
        ];

        this.config3D = {
            enabled: false,
            viewAngle: 30,
            waveHeight: 20,
            lightIntensity: 1.0
        };

        this.audioConfig = {
            enabled: false,
            masterVolume: 0.5,
            listenX: 50,
            listenY: 50,
            isPlaying: false
        };
        this.audioContext = null;
        this.oscillators = [];
        this.gainNodes = [];
        this.pannerNodes = [];

        this.annotationConfig = {
            showAnnotations: true,
            annotationDensity: 5,
            showInterferenceType: true
        };

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadPresets();
        this.animate();
    }

    setupEventListeners() {
        this.setupSourceControls(1, 0);
        this.setupSourceControls(2, 1);

        document.getElementById('addSource').addEventListener('click', () => this.addExtraSource());
        document.getElementById('savePreset').addEventListener('click', () => this.showSaveModal());
        document.getElementById('confirmSave').addEventListener('click', () => this.savePreset());
        document.getElementById('cancelSave').addEventListener('click', () => this.hideSaveModal());
        document.getElementById('loadPresets').addEventListener('click', () => this.loadPresets());

        document.getElementById('showLegend').addEventListener('click', () => {
            document.getElementById('legendModal').style.display = 'flex';
        });
        document.getElementById('closeLegend').addEventListener('click', () => {
            document.getElementById('legendModal').style.display = 'none';
        });

        document.getElementById('enable3D').addEventListener('change', (e) => {
            this.config3D.enabled = e.target.checked;
        });
        document.getElementById('viewAngle').addEventListener('input', (e) => {
            this.config3D.viewAngle = parseFloat(e.target.value);
            document.getElementById('viewAngleVal').textContent = e.target.value;
        });
        document.getElementById('waveHeight').addEventListener('input', (e) => {
            this.config3D.waveHeight = parseFloat(e.target.value);
            document.getElementById('waveHeightVal').textContent = e.target.value;
        });
        document.getElementById('lightIntensity').addEventListener('input', (e) => {
            this.config3D.lightIntensity = parseFloat(e.target.value);
            document.getElementById('lightIntensityVal').textContent = e.target.value;
        });

        document.getElementById('enableAudio').addEventListener('change', (e) => {
            this.audioConfig.enabled = e.target.checked;
            if (this.audioConfig.enabled && !this.audioContext) {
                this.initAudio();
            }
        });
        document.getElementById('masterVolume').addEventListener('input', (e) => {
            this.audioConfig.masterVolume = parseFloat(e.target.value);
            document.getElementById('masterVolumeVal').textContent = parseFloat(e.target.value).toFixed(2);
            this.updateAudioVolume();
        });
        document.getElementById('listenX').addEventListener('input', (e) => {
            this.audioConfig.listenX = parseFloat(e.target.value);
            document.getElementById('listenXVal').textContent = e.target.value;
        });
        document.getElementById('listenY').addEventListener('input', (e) => {
            this.audioConfig.listenY = parseFloat(e.target.value);
            document.getElementById('listenYVal').textContent = e.target.value;
        });
        document.getElementById('playPauseAudio').addEventListener('click', () => {
            this.toggleAudio();
        });

        document.getElementById('showAnnotations').addEventListener('change', (e) => {
            this.annotationConfig.showAnnotations = e.target.checked;
        });
        document.getElementById('annotationDensity').addEventListener('input', (e) => {
            this.annotationConfig.annotationDensity = parseInt(e.target.value);
            document.getElementById('annotationDensityVal').textContent = e.target.value;
        });
        document.getElementById('showInterferenceType').addEventListener('change', (e) => {
            this.annotationConfig.showInterferenceType = e.target.checked;
        });

        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.isPaused = !this.isPaused;
            }
        });

        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / this.canvas.width) * 100;
            const y = ((e.clientY - rect.top) / this.canvas.height) * 100;
            this.sources[0].x = x;
            this.sources[0].y = y;
            document.getElementById('x1').value = x.toFixed(0);
            document.getElementById('x1Val').textContent = x.toFixed(0);
            document.getElementById('y1').value = y.toFixed(0);
            document.getElementById('y1Val').textContent = y.toFixed(0);
        });
    }

    setupSourceControls(index, sourceIdx) {
        document.getElementById(`frequency${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].frequency = parseFloat(e.target.value);
            document.getElementById(`freq${index}Val`).textContent = e.target.value;
            this.updateAudioFrequency();
        });
        document.getElementById(`amplitude${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].amplitude = parseFloat(e.target.value);
            document.getElementById(`amp${index}Val`).textContent = e.target.value;
        });
        document.getElementById(`phase${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].phase = parseFloat(e.target.value);
            document.getElementById(`phase${index}Val`).textContent = parseFloat(e.target.value).toFixed(2);
        });
        document.getElementById(`x${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].x = parseFloat(e.target.value);
            document.getElementById(`x${index}Val`).textContent = e.target.value;
            this.updateAudioPan();
        });
        document.getElementById(`y${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].y = parseFloat(e.target.value);
            document.getElementById(`y${index}Val`).textContent = e.target.value;
            this.updateAudioPan();
        });
        document.getElementById(`vx${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].vx = parseFloat(e.target.value);
            document.getElementById(`vx${index}Val`).textContent = e.target.value;
        });
        document.getElementById(`vy${index}`).addEventListener('input', (e) => {
            this.sources[sourceIdx].vy = parseFloat(e.target.value);
            document.getElementById(`vy${index}Val`).textContent = e.target.value;
        });
    }

    addExtraSource() {
        this.extraSourceCount++;
        const sourceIndex = this.sources.length;
        const newSource = {
            frequency: 440, amplitude: 1, phase: 0,
            x: 50, y: 30 + (this.extraSourceCount * 10),
            vx: 0, vy: 0
        };
        this.sources.push(newSource);

        const container = document.getElementById('extraSources');
        const sourceDiv = document.createElement('div');
        sourceDiv.className = 'source-controls';
        sourceDiv.id = `source${sourceIndex + 1}`;
        sourceDiv.innerHTML = `
            <h4>声源 ${sourceIndex + 1} <button class="delete-btn" onclick="app.removeSource(${sourceIndex}, this)">删除</button></h4>
            <div class="control-group">
                <label>频率 (Hz)<span class="value-display" id="freq${sourceIndex + 1}Val">440</span></label>
                <input type="range" id="frequency${sourceIndex + 1}" min="20" max="2000" value="440">
            </div>
            <div class="control-group">
                <label>振幅<span class="value-display" id="amp${sourceIndex + 1}Val">1.0</span></label>
                <input type="range" id="amplitude${sourceIndex + 1}" min="0.1" max="2" value="1" step="0.1">
            </div>
            <div class="control-group">
                <label>相位 (弧度)<span class="value-display" id="phase${sourceIndex + 1}Val">0.0</span></label>
                <input type="range" id="phase${sourceIndex + 1}" min="0" max="6.28" value="0" step="0.01">
            </div>
            <div class="control-group">
                <label>X 位置 (%)<span class="value-display" id="x${sourceIndex + 1}Val">50</span></label>
                <input type="range" id="x${sourceIndex + 1}" min="0" max="100" value="50">
            </div>
            <div class="control-group">
                <label>Y 位置 (%)<span class="value-display" id="y${sourceIndex + 1}Val">50</span></label>
                <input type="range" id="y${sourceIndex + 1}" min="0" max="100" value="50">
            </div>
            <div class="control-group">
                <label>移动速度 X<span class="value-display" id="vx${sourceIndex + 1}Val">0</span></label>
                <input type="range" id="vx${sourceIndex + 1}" min="-5" max="5" value="0" step="0.1">
            </div>
            <div class="control-group">
                <label>移动速度 Y<span class="value-display" id="vy${sourceIndex + 1}Val">0</span></label>
                <input type="range" id="vy${sourceIndex + 1}" min="-5" max="5" value="0" step="0.1">
            </div>
        `;
        container.appendChild(sourceDiv);
        this.setupSourceControls(sourceIndex + 1, sourceIndex);
    }

    removeSource(index, button) {
        this.sources.splice(index, 1);
        const sourceDiv = button.closest('.source-controls');
        sourceDiv.remove();
        this.extraSourceCount--;
    }

    calculateWaveAmplitude(x, y, sources = this.sources) {
        let totalAmplitude = 0;
        for (const source of sources) {
            const clampedX = Math.max(0, Math.min(100, source.x));
            const clampedY = Math.max(0, Math.min(100, source.y));
            const sourceX = (clampedX / 100) * this.canvas.width;
            const sourceY = (clampedY / 100) * this.canvas.height;

            const dx = x - sourceX;
            const dy = y - sourceY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            const wavelength = this.speedOfSound / source.frequency;
            const waveNumber = 2 * Math.PI / wavelength;
            const angularFrequency = 2 * Math.PI * source.frequency;

            const attenuation = 1 / (1 + distance * 0.01);
            const phase = waveNumber * distance - angularFrequency * this.time + source.phase;
            const wave = source.amplitude * Math.cos(phase) * attenuation;

            totalAmplitude += wave;
        }
        return totalAmplitude;
    }

    render3D() {
        const { viewAngle, waveHeight, lightIntensity } = this.config3D;
        const angleRad = (viewAngle * Math.PI) / 180;
        const scale = 3;
        const rows = Math.floor(this.canvas.height / scale);
        const cols = Math.floor(this.canvas.width / scale);

        this.ctx.fillStyle = '#05051a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const lightDir = { x: -0.5, y: -0.5, z: 0.7 };
        const lightLen = Math.sqrt(lightDir.x * lightDir.x + lightDir.y * lightDir.y + lightDir.z * lightDir.z);
        lightDir.x /= lightLen;
        lightDir.y /= lightLen;
        lightDir.z /= lightLen;

        for (let row = rows - 1; row >= 0; row--) {
            for (let col = 0; col < cols; col++) {
                const x = col * scale;
                const y = row * scale;
                const amplitude = this.calculateWaveAmplitude(x, y);

                const height = amplitude * waveHeight;
                const screenX = x - height * 0.25;
                const screenY = y - height * Math.sin(angleRad);

                const ampX = this.calculateWaveAmplitude(x + scale, y);
                const ampY = this.calculateWaveAmplitude(x, y + scale);
                
                const dx = (ampX - amplitude) * waveHeight;
                const dy = (ampY - amplitude) * waveHeight;
                
                const normalX = -dx * 0.1;
                const normalY = -dy * 0.1;
                const normalZ = 1;
                const nLen = Math.sqrt(normalX * normalX + normalY * normalY + normalZ * normalZ);
                
                const dot = (normalX * lightDir.x + normalY * lightDir.y + normalZ * lightDir.z) / nLen;
                const diffuse = Math.max(0, dot);
                const specular = Math.pow(Math.max(0, dot), 32) * 0.5;
                const ambient = 0.3;
                const light = (ambient + diffuse * 0.7 + specular) * lightIntensity;

                const normalizedAmp = (amplitude + this.sources.length) / (2 * this.sources.length);
                const hue = 200 + normalizedAmp * 40;
                const saturation = 70 + normalizedAmp * 30;
                const lightness = 20 + light * 40;

                const rgb = this.hslToRgb(hue / 360, saturation / 100, Math.min(1, lightness / 100));
                
                this.ctx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
                this.ctx.fillRect(screenX, screenY, scale + 1, scale + 1);
            }
        }

        this.draw3DSourceMarkers();
    }

    hslToRgb(h, s, l) {
        let r, g, b;
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    }

    draw3DSourceMarkers() {
        if (!document.getElementById('showSources').checked) return;

        const { viewAngle, waveHeight } = this.config3D;
        const angleRad = (viewAngle * Math.PI) / 180;

        for (let i = 0; i < this.sources.length; i++) {
            const source = this.sources[i];
            const x = (source.x / 100) * this.canvas.width;
            const y = (source.y / 100) * this.canvas.height;
            const amplitude = this.calculateWaveAmplitude(x, y);
            const height = amplitude * waveHeight;
            const screenX = x - height * 0.25;
            const screenY = y - height * Math.sin(angleRad);

            this.ctx.save();
            this.ctx.shadowColor = '#ff6b6b';
            this.ctx.shadowBlur = 15;
            this.ctx.fillStyle = '#ff6b6b';
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;

            this.ctx.beginPath();
            this.ctx.moveTo(screenX, screenY - 15);
            this.ctx.lineTo(screenX - 10, screenY);
            this.ctx.lineTo(screenX + 10, screenY);
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.stroke();

            this.ctx.shadowBlur = 0;
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 11px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`${i + 1}`, screenX, screenY + 15);
            this.ctx.restore();
        }
    }

    render2D() {
        const scale = 2;
        const superSample = 2;
        for (let py = 0; py < this.canvas.height; py += scale) {
            for (let px = 0; px < this.canvas.width; px += scale) {
                let totalAmplitude = 0;
                for (let sy = 0; sy < superSample; sy++) {
                    for (let sx = 0; sx < superSample; sx++) {
                        const sampleX = px + (sx / superSample) * scale;
                        const sampleY = py + (sy / superSample) * scale;
                        totalAmplitude += this.calculateWaveAmplitude(sampleX, sampleY);
                    }
                }
                const amplitude = totalAmplitude / (superSample * superSample);
                const normalizedAmplitude = (amplitude + this.sources.length) / (2 * this.sources.length);
                const intensity = Math.max(0, Math.min(255, Math.floor(normalizedAmplitude * 255)));

                const r = Math.floor(intensity * 0.1);
                const g = Math.floor(intensity * 0.5);
                const b = intensity;

                this.ctx.fillStyle = `rgb(${r},${g},${b})`;
                this.ctx.fillRect(px, py, scale, scale);
            }
        }
    }

    drawAnnotations() {
        if (!this.annotationConfig.showAnnotations) return;

        if (this.annotationConfig.showInterferenceType) {
            this.drawInterferencePatterns();
        }

        this.findAndDrawNodesAndAntinodes();

        if (this.audioConfig.enabled) {
            this.drawListenerPosition();
        }
    }

    findAndDrawNodesAndAntinodes() {
        const gridSize = 25;
        const nodes = [];
        const antinodes = [];

        for (let y = gridSize; y < this.canvas.height - gridSize; y += gridSize) {
            for (let x = gridSize; x < this.canvas.width - gridSize; x += gridSize) {
                const amplitude = this.calculateWaveAmplitude(x, y);
                const absAmplitude = Math.abs(amplitude);
                const maxAmplitude = this.sources.length;

                let isLocalExtremum = true;
                for (let dy = -1; dy <= 1 && isLocalExtremum; dy++) {
                    for (let dx = -1; dx <= 1 && isLocalExtremum; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const neighborAmp = this.calculateWaveAmplitude(x + dx * 5, y + dy * 5);
                        if (absAmplitude < Math.abs(neighborAmp)) {
                            isLocalExtremum = false;
                        }
                    }
                }

                if (isLocalExtremum) {
                    if (absAmplitude > maxAmplitude * 0.7) {
                        antinodes.push({ x, y, amplitude });
                    } else if (absAmplitude < maxAmplitude * 0.2) {
                        nodes.push({ x, y, amplitude });
                    }
                }
            }
        }

        const filteredNodes = this.filterDensePoints(nodes, 60);
        const filteredAntinodes = this.filterDensePoints(antinodes, 60);

        filteredNodes.forEach(point => {
            this.drawAnnotation(point.x, point.y, '波节', '#ff4757', '○', 'destructive');
        });

        filteredAntinodes.forEach(point => {
            const type = point.amplitude > 0 ? 'constructive_pos' : 'constructive_neg';
            this.drawAnnotation(point.x, point.y, '波腹', '#00ff88', '▲', type);
        });
    }

    filterDensePoints(points, minDistance) {
        const filtered = [];
        points.forEach(point => {
            const tooClose = filtered.some(fp => {
                const dx = fp.x - point.x;
                const dy = fp.y - point.y;
                return Math.sqrt(dx * dx + dy * dy) < minDistance;
            });
            if (!tooClose) {
                filtered.push(point);
            }
        });
        return filtered;
    }

    drawAnnotation(x, y, label, color, symbol, type) {
        this.ctx.save();
        this.ctx.shadowColor = color;
        this.ctx.shadowBlur = 8;
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        this.ctx.beginPath();
        this.ctx.arc(x, y, 12, 0, Math.PI * 2);
        this.ctx.globalAlpha = 0.3;
        this.ctx.fill();
        this.ctx.globalAlpha = 1;
        this.ctx.stroke();

        this.ctx.font = 'bold 16px Arial';
        this.ctx.fillStyle = color;
        this.ctx.fillText(symbol, x, y);

        this.ctx.shadowBlur = 0;
        this.ctx.font = 'bold 11px Arial';
        this.ctx.fillStyle = 'rgba(0,0,0,0.85)';
        this.ctx.fillRect(x - 30, y - 35, 60, 18);
        this.ctx.fillStyle = color;
        this.ctx.fillText(label, x, y - 26);

        if (this.annotationConfig.showInterferenceType) {
            this.ctx.font = '9px Arial';
            this.ctx.fillStyle = 'rgba(255,255,255,0.8)';
            let typeLabel = '';
            if (type === 'destructive') typeLabel = '相消干涉';
            else if (type === 'constructive_pos') typeLabel = '相长(+)';
            else if (type === 'constructive_neg') typeLabel = '相长(-)';
            this.ctx.fillText(typeLabel, x, y + 22);
        }

        this.ctx.restore();
    }

    drawInterferencePatterns() {
        if (this.sources.length < 2) return;

        const step = 8;
        this.ctx.globalAlpha = 0.15;

        for (let y = 0; y < this.canvas.height; y += step) {
            for (let x = 0; x < this.canvas.width; x += step) {
                const amplitude = this.calculateWaveAmplitude(x, y);
                const normalized = (amplitude + this.sources.length) / (2 * this.sources.length);

                if (normalized > 0.7) {
                    this.ctx.fillStyle = '#00ff88';
                    this.ctx.fillRect(x, y, step, step);
                } else if (normalized < 0.3) {
                    this.ctx.fillStyle = '#ff4757';
                    this.ctx.fillRect(x, y, step, step);
                }
            }
        }

        this.ctx.globalAlpha = 1;
        this.drawInterferenceExplanation();
    }

    drawInterferenceExplanation() {
        const source1 = this.sources[0];
        const source2 = this.sources[1];
        const x1 = (source1.x / 100) * this.canvas.width;
        const y1 = (source1.y / 100) * this.canvas.height;
        const x2 = (source2.x / 100) * this.canvas.width;
        const y2 = (source2.y / 100) * this.canvas.height;

        const midX = (x1 + x2) / 2;
        const midY = Math.min(y1, y2) - 50;

        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([5, 3]);

        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();

        this.ctx.setLineDash([]);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(midX - 100, midY - 60, 200, 50);

        this.ctx.font = '11px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = '#00ff88';
        this.ctx.fillText('● 绿色区域 = 相长干涉 (振幅增强)', midX, midY - 42);
        this.ctx.fillStyle = '#ff4757';
        this.ctx.fillText('● 红色区域 = 相消干涉 (振幅减弱)', midX, midY - 28);
        this.ctx.fillStyle = '#00d4ff';
        this.ctx.fillText(`声源间距: ${Math.round(Math.sqrt(Math.pow(x2-x1,2) + Math.pow(y2-y1,2)))}px`, midX, midY - 14);

        this.ctx.restore();
    }

    drawListenerPosition() {
        const x = (this.audioConfig.listenX / 100) * this.canvas.width;
        const y = (this.audioConfig.listenY / 100) * this.canvas.height;

        this.ctx.save();
        this.ctx.fillStyle = '#ffd700';
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;

        this.ctx.beginPath();
        this.ctx.arc(x, y, 12, 0, Math.PI * 2);
        this.ctx.stroke();

        this.ctx.fillStyle = '#ffd700';
        this.ctx.font = '16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('👂', x, y + 5);

        this.ctx.restore();
    }

    drawSources() {
        if (!document.getElementById('showSources').checked) return;

        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;

        for (let i = 0; i < this.sources.length; i++) {
            const source = this.sources[i];
            const x = (source.x / 100) * this.canvas.width;
            const y = (source.y / 100) * this.canvas.height;

            this.ctx.beginPath();
            this.ctx.arc(x, y, 10, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`${i + 1}`, x, y + 4);
            this.ctx.fillStyle = '#ff6b6b';
        }
    }

    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = this.audioConfig.masterVolume;
            
            this.convolver = this.audioContext.createConvolver();
            this.createReverbImpulse();
            
            this.compressor = this.audioContext.createDynamicsCompressor();
            this.compressor.threshold.value = -24;
            this.compressor.knee.value = 30;
            this.compressor.ratio.value = 12;
            this.compressor.attack.value = 0.003;
            this.compressor.release.value = 0.25;
            
            this.masterGain.connect(this.compressor);
            this.compressor.connect(this.convolver);
            this.convolver.connect(this.audioContext.destination);
            
            this.recreateOscillators();
        } catch (e) {
            console.error('音频初始化失败:', e);
        }
    }

    createReverbImpulse() {
        const sampleRate = this.audioContext.sampleRate;
        const length = sampleRate * 2;
        const impulse = this.audioContext.createBuffer(2, length, sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const channelData = impulse.getChannelData(channel);
            for (let i = 0; i < length; i++) {
                const decay = Math.pow(1 - i / length, 2);
                channelData[i] = (Math.random() * 2 - 1) * decay * 0.1;
            }
        }
        this.convolver.buffer = impulse;
    }

    recreateOscillators() {
        if (!this.audioContext) return;

        this.oscillators.forEach(osc => {
            try { osc.stop(); } catch (e) {}
        });
        this.oscillators = [];
        this.gainNodes = [];
        this.pannerNodes = [];
        this.delayNodes = [];
        this.lfos = [];
        this.lfoGains = [];

        this.sources.forEach((source, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            const panner = this.audioContext.createStereoPanner();
            const delay = this.audioContext.createDelay(1);
            const lfo = this.audioContext.createOscillator();
            const lfoGain = this.audioContext.createGain();

            osc.frequency.value = source.frequency;
            osc.type = 'sine';
            gain.gain.value = 0;
            delay.delayTime.value = 0;

            lfo.frequency.value = 0.1 + Math.random() * 0.2;
            lfoGain.gain.value = 0.02;
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            lfo.start();

            osc.connect(gain);
            gain.connect(delay);
            delay.connect(panner);
            panner.connect(this.masterGain);

            if (this.audioConfig.isPlaying) {
                osc.start();
            }

            this.oscillators.push(osc);
            this.gainNodes.push(gain);
            this.pannerNodes.push(panner);
            this.delayNodes.push(delay);
            this.lfos.push(lfo);
            this.lfoGains.push(lfoGain);
        });
    }

    toggleAudio() {
        if (!this.audioContext) {
            this.initAudio();
        }

        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        this.audioConfig.isPlaying = !this.audioConfig.isPlaying;

        if (this.audioConfig.isPlaying) {
            this.recreateOscillators();
            this.oscillators.forEach(osc => {
                try { osc.start(); } catch (e) {}
            });
        } else {
            this.oscillators.forEach(osc => {
                try { osc.stop(); } catch (e) {}
            });
            this.lfos.forEach(lfo => {
                try { lfo.stop(); } catch (e) {}
            });
        }
    }

    updateAudioVolume() {
        if (this.masterGain) {
            this.masterGain.gain.value = this.audioConfig.masterVolume;
        }
    }

    calculateDopplerShift(source, listenerX, listenerY) {
        const dx = source.vx;
        const dy = source.vy;
        const speed = Math.sqrt(dx * dx + dy * dy);
        if (speed < 0.01) return source.frequency;

        const sourcePosX = (source.x / 100) * this.canvas.width;
        const sourcePosY = (source.y / 100) * this.canvas.height;
        const toListenerX = listenerX - sourcePosX;
        const toListenerY = listenerY - sourcePosY;
        const dist = Math.sqrt(toListenerX * toListenerX + toListenerY * toListenerY);
        
        if (dist < 1) return source.frequency;

        const speedOfSound = 34300;
        const sourceSpeedTowardsListener = (dx * toListenerX + dy * toListenerY) / dist;
        const dopplerFactor = speedOfSound / (speedOfSound - sourceSpeedTowardsListener);
        
        return source.frequency * Math.max(0.5, Math.min(2, dopplerFactor));
    }

    updateAudioFrequency() {
        this.sources.forEach((source, i) => {
            if (this.oscillators[i]) {
                this.oscillators[i].frequency.value = source.frequency;
            }
        });
    }

    updateAudioPan() {
        if (!this.audioContext || !this.audioConfig.enabled) return;

        const listenX = (this.audioConfig.listenX / 100) * this.canvas.width;
        const listenY = (this.audioConfig.listenY / 100) * this.canvas.height;

        this.sources.forEach((source, i) => {
            const sourceX = (source.x / 100) * this.canvas.width;
            const sourceY = (source.y / 100) * this.canvas.height;

            const dx = sourceX - listenX;
            const dy = sourceY - listenY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            const pan = Math.max(-1, Math.min(1, dx / (this.canvas.width * 0.5)));
            const attenuation = Math.max(0.01, 1 / (1 + distance * 0.02));
            const earDelay = Math.abs(dx) / 34300;

            const dopplerFreq = this.calculateDopplerShift(source, listenX, listenY);
            const normalizedAmp = this.calculateWaveAmplitude(listenX, listenY);
            const interferenceFactor = (normalizedAmp + this.sources.length) / (2 * this.sources.length);

            if (this.oscillators[i]) {
                this.oscillators[i].frequency.setValueAtTime(
                    dopplerFreq,
                    this.audioContext.currentTime
                );
            }

            if (this.pannerNodes[i]) {
                this.pannerNodes[i].pan.setValueAtTime(pan, this.audioContext.currentTime);
            }
            if (this.gainNodes[i]) {
                const finalGain = attenuation * source.amplitude * 0.3 * (0.5 + interferenceFactor * 0.5);
                this.gainNodes[i].gain.setValueAtTime(finalGain, this.audioContext.currentTime);
            }
            if (this.delayNodes[i]) {
                this.delayNodes[i].delayTime.setValueAtTime(earDelay, this.audioContext.currentTime);
            }
        });
    }

    updateSourcePositions() {
        for (let i = 0; i < this.sources.length; i++) {
            const source = this.sources[i];
            source.x += source.vx * 0.1;
            source.y += source.vy * 0.1;

            if (source.x < 0 || source.x > 100) {
                source.vx = -source.vx;
                source.x = Math.max(0, Math.min(100, source.x));
            }
            if (source.y < 0 || source.y > 100) {
                source.vy = -source.vy;
                source.y = Math.max(0, Math.min(100, source.y));
            }
        }
        this.updateAudioPan();
    }

    animate() {
        if (!this.isPaused) {
            this.time += 0.001;
            this.updateSourcePositions();

            if (this.config3D.enabled) {
                this.render3D();
            } else {
                this.render2D();
            }

            this.drawSources();
            this.drawAnnotations();
            this.updateAudioPan();
        }
        requestAnimationFrame(() => this.animate());
    }

    showSaveModal() {
        document.getElementById('saveModal').style.display = 'flex';
        document.getElementById('presetName').focus();
    }

    hideSaveModal() {
        document.getElementById('saveModal').style.display = 'none';
        document.getElementById('presetName').value = '';
        document.getElementById('saveError').style.display = 'none';
    }

    async savePreset() {
        const name = document.getElementById('presetName').value.trim();
        const errorElement = document.getElementById('saveError');
        
        if (!name) {
            errorElement.textContent = '请输入预设名称';
            errorElement.style.display = 'block';
            return;
        }

        errorElement.style.display = 'none';

        const presetData = {
            name: name,
            sources: JSON.parse(JSON.stringify(this.sources))
        };

        try {
            const response = await fetch('/api/presets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(presetData)
            });

            if (response.ok) {
                this.hideSaveModal();
                this.loadPresets();
            } else {
                const error = await response.json();
                errorElement.textContent = error.error || '保存失败';
                errorElement.style.display = 'block';
            }
        } catch (error) {
            console.error('保存预设错误:', error);
            errorElement.textContent = '保存失败，请检查服务器是否运行';
            errorElement.style.display = 'block';
        }
    }

    async loadPresets() {
        try {
            const response = await fetch('/api/presets');
            const presets = await response.json();
            this.renderPresetList(presets);
        } catch (error) {
            console.error('加载预设错误:', error);
        }
    }

    renderPresetList(presets) {
        const container = document.getElementById('presetList');
        container.innerHTML = presets.map(preset => `
            <div class="preset-item">
                <span onclick="app.loadPreset(${preset.id})">${preset.name}</span>
                <button class="delete-btn" onclick="app.deletePreset(${preset.id})">删除</button>
            </div>
        `).join('');
    }

    async loadPreset(id) {
        try {
            const response = await fetch(`/api/presets/${id}`);
            const preset = await response.json();
            const sources = JSON.parse(preset.sources);

            while (this.sources.length > 2) {
                this.sources.pop();
            }
            document.getElementById('extraSources').innerHTML = '';
            this.extraSourceCount = 0;

            if (sources[0]) {
                this.sources[0] = sources[0];
                this.updateSourceUI(1, this.sources[0]);
            }
            if (sources[1]) {
                this.sources[1] = sources[1];
                this.updateSourceUI(2, this.sources[1]);
            }

            for (let i = 2; i < sources.length; i++) {
                this.sources.push(sources[i]);
                this.addExtraSourceFromPreset(i + 1, sources[i]);
            }

            this.recreateOscillators();
        } catch (error) {
            console.error('加载预设错误:', error);
            alert('加载失败');
        }
    }

    updateSourceUI(index, source) {
        document.getElementById(`frequency${index}`).value = source.frequency;
        document.getElementById(`freq${index}Val`).textContent = source.frequency;
        document.getElementById(`amplitude${index}`).value = source.amplitude;
        document.getElementById(`amp${index}Val`).textContent = source.amplitude;
        document.getElementById(`phase${index}`).value = source.phase;
        document.getElementById(`phase${index}Val`).textContent = source.phase.toFixed(2);
        document.getElementById(`x${index}`).value = source.x;
        document.getElementById(`x${index}Val`).textContent = source.x.toFixed(0);
        document.getElementById(`y${index}`).value = source.y;
        document.getElementById(`y${index}Val`).textContent = source.y.toFixed(0);
        document.getElementById(`vx${index}`).value = source.vx;
        document.getElementById(`vx${index}Val`).textContent = source.vx;
        document.getElementById(`vy${index}`).value = source.vy;
        document.getElementById(`vy${index}Val`).textContent = source.vy;
    }

    addExtraSourceFromPreset(index, source) {
        this.extraSourceCount++;
        const container = document.getElementById('extraSources');
        const sourceDiv = document.createElement('div');
        sourceDiv.className = 'source-controls';
        sourceDiv.id = `source${index}`;
        sourceDiv.innerHTML = `
            <h4>声源 ${index} <button class="delete-btn" onclick="app.removeSource(${index - 1}, this)">删除</button></h4>
            <div class="control-group">
                <label>频率 (Hz)<span class="value-display" id="freq${index}Val">${source.frequency}</span></label>
                <input type="range" id="frequency${index}" min="20" max="2000" value="${source.frequency}">
            </div>
            <div class="control-group">
                <label>振幅<span class="value-display" id="amp${index}Val">${source.amplitude}</span></label>
                <input type="range" id="amplitude${index}" min="0.1" max="2" value="${source.amplitude}" step="0.1">
            </div>
            <div class="control-group">
                <label>相位 (弧度)<span class="value-display" id="phase${index}Val">${source.phase.toFixed(2)}</span></label>
                <input type="range" id="phase${index}" min="0" max="6.28" value="${source.phase}" step="0.01">
            </div>
            <div class="control-group">
                <label>X 位置 (%)<span class="value-display" id="x${index}Val">${source.x.toFixed(0)}</span></label>
                <input type="range" id="x${index}" min="0" max="100" value="${source.x}">
            </div>
            <div class="control-group">
                <label>Y 位置 (%)<span class="value-display" id="y${index}Val">${source.y.toFixed(0)}</span></label>
                <input type="range" id="y${index}" min="0" max="100" value="${source.y}">
            </div>
            <div class="control-group">
                <label>移动速度 X<span class="value-display" id="vx${index}Val">${source.vx}</span></label>
                <input type="range" id="vx${index}" min="-5" max="5" value="${source.vx}" step="0.1">
            </div>
            <div class="control-group">
                <label>移动速度 Y<span class="value-display" id="vy${index}Val">${source.vy}</span></label>
                <input type="range" id="vy${index}" min="-5" max="5" value="${source.vy}" step="0.1">
            </div>
        `;
        container.appendChild(sourceDiv);
        this.setupSourceControls(index, index - 1);
    }

    async deletePreset(id) {
        if (!confirm('确定要删除这个预设吗？')) return;
        try {
            await fetch(`/api/presets/${id}`, { method: 'DELETE' });
            this.loadPresets();
        } catch (error) {
            console.error('删除预设错误:', error);
            alert('删除失败');
        }
    }
}

const app = new SoundWaveInterference();
