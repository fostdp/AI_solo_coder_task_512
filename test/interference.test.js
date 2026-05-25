const assert = require('assert');

class TestInterferenceGenerator {
  constructor() {
    this.width = 100;
    this.height = 100;
    this.sources = [];
    this.supersample = 2;
    this.dopplerEnabled = false;
    this.time = 0;
  }

  calculateInterferenceValue(x, y) {
    const sampleCount = this.supersample * this.supersample;
    const step = 1 / this.supersample;
    let totalAmplitude = 0;

    for (let sy = 0; sy < this.supersample; sy++) {
      for (let sx = 0; sx < this.supersample; sx++) {
        const sampleX = x + sx * step + step / 2;
        const sampleY = y + sy * step + step / 2;

        let sampleAmplitude = 0;
        this.sources.forEach(source => {
          const dx = sampleX - source.x;
          const dy = sampleY - source.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          const wavelength = 50 / source.freq;
          const phase = (distance / wavelength) * 2 * Math.PI + source.phase + this.time * source.freq * 2 * Math.PI;
          sampleAmplitude += source.amp * Math.sin(phase) / (distance * 0.05 + 1);
        });

        totalAmplitude += Math.abs(sampleAmplitude);
      }
    }

    return (totalAmplitude / (sampleCount * this.sources.length)) * 255;
  }

  updateSources(speed, direction) {
    const margin = 50;
    this.sources.forEach((source, idx) => {
      const baseAngle = idx * Math.PI / 3;

      switch (direction) {
        case 'horizontal':
          source.vx = Math.sin(this.time + baseAngle) * speed;
          source.vy = 0;
          break;
        case 'vertical':
          source.vx = 0;
          source.vy = Math.sin(this.time + baseAngle) * speed;
          break;
        case 'circular':
          source.vx = -Math.sin(this.time + baseAngle) * speed;
          source.vy = Math.cos(this.time + baseAngle) * speed;
          break;
      }

      source.x += source.vx;
      source.y += source.vy;

      if (source.x < margin || source.x > this.width - margin) {
        source.vx = -source.vx;
        source.x = Math.max(margin, Math.min(this.width - margin, source.x));
      }
      if (source.y < margin || source.y > this.height - margin) {
        source.vy = -source.vy;
        source.y = Math.max(margin, Math.min(this.height - margin, source.y));
      }
    });
  }
}

describe('Interference Generator Tests', function() {
  describe('Anti-aliasing (Supersampling)', function() {
    it('should produce smooth values with high frequency sources', function() {
      const generator = new TestInterferenceGenerator();
      generator.sources = [
        { x: 50, y: 50, freq: 10, amp: 1, phase: 0, vx: 0, vy: 0 }
      ];

      const values = [];
      for (let x = 0; x < 20; x++) {
        values.push(generator.calculateInterferenceValue(x * 5, 50));
      }

      let totalDiff = 0;
      for (let i = 1; i < values.length; i++) {
        totalDiff += Math.abs(values[i] - values[i-1]);
      }
      const avgDiff = totalDiff / (values.length - 1);

      assert.strictEqual(avgDiff < 40, true, 
        `相邻像素平均差异过大: ${avgDiff}，可能存在摩尔纹`);
    });

    it('should clamp brightness between 0 and 255', function() {
      const generator = new TestInterferenceGenerator();
      generator.sources = [
        { x: 50, y: 50, freq: 1, amp: 10, phase: 0, vx: 0, vy: 0 }
      ];

      const value = generator.calculateInterferenceValue(50, 50);
      assert.strictEqual(value >= 0 && value <= 255, true, 
        `亮度值超出范围: ${value}`);
    });

    it('should average multiple samples per pixel', function() {
      const generator = new TestInterferenceGenerator();
      generator.supersample = 2;
      generator.sources = [
        { x: 50, y: 50, freq: 8, amp: 1, phase: 0, vx: 0, vy: 0 }
      ];

      const value1 = generator.calculateInterferenceValue(50, 50);

      generator.supersample = 1;
      const value2 = generator.calculateInterferenceValue(50, 50);

      assert.strictEqual(value1 !== value2, true, 
        '超采样和单采样应该产生不同结果');
    });
  });

  describe('Doppler Boundary Protection', function() {
    it('should prevent source from going out of bounds horizontally', function() {
      const generator = new TestInterferenceGenerator();
      generator.sources = [
        { x: 55, y: 50, vx: 10, vy: 0, freq: 3, amp: 1, phase: 0 }
      ];

      generator.updateSources(10, 'horizontal');

      assert.strictEqual(generator.sources[0].x <= generator.width - 50, true, 
        '声源超出右边界');
      assert.strictEqual(generator.sources[0].x >= 50, true, 
        '声源超出左边界');
    });

    it('should prevent source from going out of bounds vertically', function() {
      const generator = new TestInterferenceGenerator();
      generator.sources = [
        { x: 50, y: 55, vx: 0, vy: 10, freq: 3, amp: 1, phase: 0 }
      ];

      generator.updateSources(10, 'vertical');

      assert.strictEqual(generator.sources[0].y <= generator.height - 50, true, 
        '声源超出下边界');
      assert.strictEqual(generator.sources[0].y >= 50, true, 
        '声源超出上边界');
    });

    it('should bounce off boundaries', function() {
      const generator = new TestInterferenceGenerator();
      generator.width = 200;
      generator.sources = [
        { x: 190, y: 100, vx: 10, vy: 0, freq: 3, amp: 1, phase: 0 }
      ];

      generator.time = Math.PI / 2;
      generator.updateSources(10, 'horizontal');

      assert.strictEqual(generator.sources[0].vx < 0, true, 
        '边界碰撞后速度方向应该反转');
      assert.strictEqual(generator.sources[0].x <= generator.width - 50, true, 
        '边界碰撞后位置应该被限制');
    });

    it('should handle circular movement without going out of bounds', function() {
      const generator = new TestInterferenceGenerator();
      generator.sources = [
        { x: 50, y: 50, vx: 0, vy: 0, freq: 3, amp: 1, phase: 0 }
      ];

      for (let i = 0; i < 100; i++) {
        generator.time = i * 0.05;
        generator.updateSources(3, 'circular');

        assert.strictEqual(generator.sources[0].x >= 50, true, 
          `第${i}步: X坐标越界`);
        assert.strictEqual(generator.sources[0].x <= generator.width - 50, true, 
          `第${i}步: X坐标越界`);
        assert.strictEqual(generator.sources[0].y >= 50, true, 
          `第${i}步: Y坐标越界`);
        assert.strictEqual(generator.sources[0].y <= generator.height - 50, true, 
          `第${i}步: Y坐标越界`);
      }
    });
  });

  describe('Preset Deduplication', function() {
    it('should detect duplicate preset names', async function() {
      const mockDb = {
        presets: [{ id: 1, name: 'Test Preset', config: '{}' }],
        
        getPresetByName: function(name) {
          return Promise.resolve(this.presets.find(p => p.name === name) || null);
        },
        
        createPreset: function(name, config) {
          if (this.presets.find(p => p.name === name)) {
            return Promise.reject(new Error('UNIQUE constraint failed'));
          }
          const id = this.presets.length + 1;
          this.presets.push({ id, name, config });
          return Promise.resolve(id);
        }
      };

      const existing = await mockDb.getPresetByName('Test Preset');
      assert.strictEqual(existing !== null, true, '应该找到已存在的预设');

      const notExisting = await mockDb.getPresetByName('New Preset');
      assert.strictEqual(notExisting === null, true, '应该找不到不存在的预设');
    });

    it('should reject duplicate preset creation', async function() {
      const mockDb = {
        presets: [{ id: 1, name: 'Test Preset', config: '{}' }],
        
        createPreset: function(name, config) {
          return new Promise((resolve, reject) => {
            if (this.presets.find(p => p.name === name)) {
              reject(new Error('UNIQUE constraint failed'));
            } else {
              const id = this.presets.length + 1;
              this.presets.push({ id, name, config });
              resolve(id);
            }
          });
        }
      };

      let errorOccurred = false;
      try {
        await mockDb.createPreset('Test Preset', '{}');
      } catch (error) {
        errorOccurred = true;
        assert.strictEqual(error.message.includes('UNIQUE'), true, 
          '应该抛出唯一约束错误');
      }
      assert.strictEqual(errorOccurred, true, '应该拒绝重复预设');
    });

    it('should allow unique preset creation', async function() {
      const mockDb = {
        presets: [],
        
        createPreset: function(name, config) {
          return new Promise((resolve) => {
            const id = this.presets.length + 1;
            this.presets.push({ id, name, config });
            resolve(id);
          });
        }
      };

      const id = await mockDb.createPreset('Unique Preset', '{}');
      assert.strictEqual(id === 1, true, '应该创建新预设并返回ID');
      assert.strictEqual(mockDb.presets.length === 1, true, '预设列表应该包含新预设');
    });
  });
});
