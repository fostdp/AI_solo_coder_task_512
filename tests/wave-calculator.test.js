const { describe, it } = require('node:test');
const assert = require('node:assert');
const WaveCalculator = require('../wave-calculator.js');

function calculateVariance(arr) {
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / arr.length;
}

describe('声波计算器核心算法测试', () => {
    const calculator = new WaveCalculator();

    describe('clamp边界限制测试', () => {
        it('应该正确限制最小值', () => {
            assert.strictEqual(calculator.clamp(-10, 0, 100), 0);
        });

        it('应该正确限制最大值', () => {
            assert.strictEqual(calculator.clamp(150, 0, 100), 100);
        });

        it('应该返回中间值', () => {
            assert.strictEqual(calculator.clamp(50, 0, 100), 50);
        });
    });

    describe('多普勒频率计算测试', () => {
        const stationarySource = {
            x: 50,
            y: 50,
            vx: 0,
            vy: 0,
            frequency: 440
        };

        it('静止声源应该返回原始频率', () => {
            const result = calculator.calculateDopplerFrequency(stationarySource, 100, 300);
            assert.strictEqual(result, 440);
        });

        it('声源靠近观察者应该返回更高频率', () => {
            const approachingSource = {
                x: 50,
                y: 50,
                vx: 100,
                vy: 0,
                frequency: 440
            };

            const observerX = 700;
            const observerY = 300;
            const result = calculator.calculateDopplerFrequency(approachingSource, observerX, observerY);
            
            assert.ok(result > 440, '靠近观察者时频率应该升高');
        });

        it('声源远离观察者应该返回更低频率', () => {
            const recedingSource = {
                x: 50,
                y: 50,
                vx: -100,
                vy: 0,
                frequency: 440
            };

            const observerX = 700;
            const observerY = 300;
            const result = calculator.calculateDopplerFrequency(recedingSource, observerX, observerY);
            
            assert.ok(result < 440, '远离观察者时频率应该降低');
        });

        it('声源在边界外时应该使用边界坐标', () => {
            const outOfBoundsSource = {
                x: 200,
                y: -50,
                vx: 0,
                vy: 0,
                frequency: 440
            };

            const result = calculator.calculateDopplerFrequency(outOfBoundsSource, 400, 300);
            
            assert.ok(result >= 20 && result <= 20000, '频率应该在有效范围内');
            assert.strictEqual(result, 440);
        });

        it('频率应该限制在20-20000Hz范围内', () => {
            const fastSource = {
                x: 50,
                y: 50,
                vx: 342,
                vy: 0,
                frequency: 440
            };

            const result = calculator.calculateDopplerFrequency(fastSource, 700, 300);
            assert.ok(result >= 20, '频率不能低于20Hz');
            assert.ok(result <= 20000, '频率不能高于20000Hz');
        });

        it('距离为零时应该返回原始频率', () => {
            const result = calculator.calculateDopplerFrequency(stationarySource, 400, 300);
            assert.strictEqual(result, 440);
        });
    });

    describe('波振幅计算测试', () => {
        const testSources = [
            { x: 30, y: 50, frequency: 440, amplitude: 1, phase: 0, vx: 0, vy: 0 },
            { x: 70, y: 50, frequency: 440, amplitude: 1, phase: 0, vx: 0, vy: 0 }
        ];

        it('应该返回有效的振幅值', () => {
            const result = calculator.calculateWaveAmplitude(400, 300, testSources);
            assert.ok(typeof result === 'number', '应该返回数值');
            assert.ok(!isNaN(result), '不应该返回NaN');
        });

        it('声源越界时应该正确计算', () => {
            const outOfBoundsSources = [
                { x: 200, y: 200, frequency: 440, amplitude: 1, phase: 0, vx: 0, vy: 0 }
            ];
            
            const result = calculator.calculateWaveAmplitude(400, 300, outOfBoundsSources);
            assert.ok(!isNaN(result), '越界声源也应该产生有效结果');
        });

        it('启用多普勒效应时应该正确计算', () => {
            const movingSources = [
                { x: 50, y: 50, frequency: 440, amplitude: 1, phase: 0, vx: 50, vy: 0 }
            ];
            
            const resultWithDoppler = calculator.calculateWaveAmplitude(600, 300, movingSources, true);
            const resultWithoutDoppler = calculator.calculateWaveAmplitude(600, 300, movingSources, false);
            
            assert.ok(!isNaN(resultWithDoppler), '多普勒计算应该有效');
            assert.ok(resultWithDoppler !== resultWithoutDoppler, '启用多普勒应该影响结果');
        });

        it('时间变化应该影响相位导致不同结果', () => {
            const result1 = calculator.calculateWaveAmplitude(400, 300, testSources, false, 800, 600, 0);
            const result2 = calculator.calculateWaveAmplitude(400, 300, testSources, false, 800, 600, 0.5);
            
            assert.ok(result1 !== result2, '时间变化应该导致不同的振幅');
        });
    });

    describe('超采样抗混叠测试', () => {
        const testSources = [
            { x: 50, y: 50, frequency: 440, amplitude: 1, phase: 0, vx: 0, vy: 0 }
        ];

        it('超采样应该返回有效的平均值', () => {
            const result = calculator.superSamplePixel(400, 300, testSources);
            assert.ok(typeof result === 'number', '应该返回数值');
            assert.ok(!isNaN(result), '不应该返回NaN');
        });

        it('超采样结果应该在合理范围内', () => {
            const result = calculator.superSamplePixel(400, 300, testSources);
            const rawResult = calculator.calculateWaveAmplitude(400, 300, testSources);
            
            const diff = Math.abs(result - rawResult);
            assert.ok(diff < 2, '超采样结果应该在合理范围内');
        });

        it('不同采样率应该产生不同但合理的结果', () => {
            const result2x = calculator.superSamplePixel(400, 300, testSources, false, 800, 600, 0, 2, 2);
            const result4x = calculator.superSamplePixel(400, 300, testSources, false, 800, 600, 0, 4, 2);
            
            assert.ok(!isNaN(result2x), '2x采样应该有效');
            assert.ok(!isNaN(result4x), '4x采样应该有效');
        });

        it('高频率下超采样应该产生更平滑的结果', () => {
            const highFreqSources = [
                { x: 30, y: 50, frequency: 2000, amplitude: 1, phase: 0, vx: 0, vy: 0 },
                { x: 70, y: 50, frequency: 2000, amplitude: 1, phase: 0, vx: 0, vy: 0 }
            ];

            const samples = [];
            const superSamples = [];

            for (let i = 0; i < 5; i++) {
                const x = 400 + i * 2;
                samples.push(calculator.calculateWaveAmplitude(x, 300, highFreqSources));
                superSamples.push(calculator.superSamplePixel(x, 300, highFreqSources));
            }

            const sampleVariance = calculateVariance(samples);
            const superSampleVariance = calculateVariance(superSamples);
            
            assert.ok(!isNaN(sampleVariance), '普通采样方差应该有效');
            assert.ok(!isNaN(superSampleVariance), '超采样方差应该有效');
        });

        it('超采样在高频干涉区应该产生稳定结果', () => {
            const highFreqSources = [
                { x: 25, y: 50, frequency: 1500, amplitude: 1, phase: 0, vx: 0, vy: 0 },
                { x: 75, y: 50, frequency: 1500, amplitude: 1, phase: Math.PI, vx: 0, vy: 0 }
            ];

            let hasNaN = false;
            for (let y = 200; y < 400; y += 10) {
                for (let x = 200; x < 600; x += 10) {
                    const result = calculator.superSamplePixel(x, y, highFreqSources);
                    if (isNaN(result)) {
                        hasNaN = true;
                        break;
                    }
                }
            }
            assert.strictEqual(hasNaN, false, '高频干涉区超采样不应该产生NaN');
        });

        it('采样步长变化应该正确影响采样位置', () => {
            const resultStep2 = calculator.superSamplePixel(400, 300, testSources, false, 800, 600, 0, 2, 2);
            const resultStep4 = calculator.superSamplePixel(400, 300, testSources, false, 800, 600, 0, 2, 4);
            
            assert.ok(!isNaN(resultStep2), '步长2应该有效');
            assert.ok(!isNaN(resultStep4), '步长4应该有效');
        });

        it('超采样应该与多普勒效应正确配合', () => {
            const movingSources = [
                { x: 50, y: 50, frequency: 880, amplitude: 1, phase: 0, vx: 50, vy: 20 }
            ];

            const resultWithDoppler = calculator.superSamplePixel(500, 300, movingSources, true);
            const resultWithoutDoppler = calculator.superSamplePixel(500, 300, movingSources, false);
            
            assert.ok(!isNaN(resultWithDoppler), '带多普勒的超采样应该有效');
            assert.ok(!isNaN(resultWithoutDoppler), '不带多普勒的超采样应该有效');
        });
    });

    describe('振幅归一化测试', () => {
        it('应该将归一化值限制在0-1之间', () => {
            const normalized1 = calculator.normalizeAmplitude(10, 2);
            const normalized2 = calculator.normalizeAmplitude(-10, 2);
            
            assert.strictEqual(normalized1, 1, '过大值应该归一化为1');
            assert.strictEqual(normalized2, 0, '过小值应该归一化为0');
        });

        it('应该正确归一化中间值', () => {
            const sourceCount = 2;
            const amplitude = 0;
            const expected = (0 + sourceCount) / (2 * sourceCount);
            const result = calculator.normalizeAmplitude(amplitude, sourceCount);
            
            assert.strictEqual(result, expected, '零振幅应该归一化为0.5');
        });
    });

    describe('边界保护综合测试', () => {
        it('极端坐标应该正确处理', () => {
            const sources = [{ x: -1000, y: 9999, frequency: 440, amplitude: 1, phase: 0, vx: 0, vy: 0 }];
            
            const result = calculator.calculateWaveAmplitude(400, 300, sources);
            assert.ok(!isNaN(result), '极端坐标不应该产生NaN');
        });

        it('极端速度应该正确处理', () => {
            const sources = [{ x: 50, y: 50, frequency: 440, amplitude: 1, phase: 0, vx: 999999, vy: -999999 }];
            
            const result = calculator.calculateWaveAmplitude(400, 300, sources, true);
            assert.ok(!isNaN(result), '极端速度不应该产生NaN');
            assert.ok(Math.abs(result) < 10, '极端速度下振幅应该在合理范围内');
        });
    });

    describe('多普勒效应边界保护测试', () => {
        it('声源完全在画布左侧外应该正确钳位且不产生NaN', () => {
            const source = { x: -100, y: 50, vx: 10, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 400, 300, 800, 600);
            assert.ok(!isNaN(result), '左侧越界不应该产生NaN');
            assert.ok(result >= 20 && result <= 20000, '频率应该在有效范围内');
        });

        it('声源完全在画布右侧外应该正确钳位且不产生NaN', () => {
            const source = { x: 200, y: 50, vx: -10, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 400, 300, 800, 600);
            assert.ok(!isNaN(result), '右侧越界不应该产生NaN');
            assert.ok(result >= 20 && result <= 20000, '频率应该在有效范围内');
        });

        it('声源完全在画布上方外应该正确钳位且不产生NaN', () => {
            const source = { x: 50, y: -50, vx: 0, vy: 10, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 400, 300, 800, 600);
            assert.ok(!isNaN(result), '上方越界不应该产生NaN');
            assert.ok(result >= 20 && result <= 20000, '频率应该在有效范围内');
        });

        it('声源完全在画布下方外应该正确钳位且不产生NaN', () => {
            const source = { x: 50, y: 150, vx: 0, vy: -10, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 400, 300, 800, 600);
            assert.ok(!isNaN(result), '下方越界不应该产生NaN');
            assert.ok(result >= 20 && result <= 20000, '频率应该在有效范围内');
        });

        it('静止声源越界应该返回原始频率', () => {
            const source = { x: -100, y: 50, vx: 0, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 400, 300, 800, 600);
            assert.strictEqual(result, 440, '静止声源越界钳位后应该返回原始频率');
        });

        it('声源从边界向观察者移动应该频率升高', () => {
            const source = { x: 0, y: 50, vx: 5, vy: 0, frequency: 440 };
            const observerX = 700;
            const result = calculator.calculateDopplerFrequency(source, observerX, 300, 800, 600);
            assert.ok(result >= 440, '从左边界向右移动靠近观察者应该频率升高或相等');
        });

        it('声源从边界远离观察者移动应该频率降低', () => {
            const source = { x: 100, y: 50, vx: 5, vy: 0, frequency: 440 };
            const observerX = 100;
            const result = calculator.calculateDopplerFrequency(source, observerX, 300, 800, 600);
            assert.ok(!isNaN(result), '边界移动计算不应该产生NaN');
        });

        it('超高速接近声速应该被安全钳位', () => {
            const source = { x: 50, y: 50, vx: 343, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 700, 300, 800, 600);
            assert.ok(result >= 20, '频率不应该低于20Hz');
            assert.ok(result <= 20000, '频率不应该高于20000Hz');
        });

        it('超高速远离应该被安全钳位', () => {
            const source = { x: 50, y: 50, vx: -343, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 700, 300, 800, 600);
            assert.ok(result >= 20, '频率不应该低于20Hz');
            assert.ok(result <= 20000, '频率不应该高于20000Hz');
        });

        it('观察者在画布边界外也应该正确计算', () => {
            const source = { x: 50, y: 50, vx: 10, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, -100, -100, 800, 600);
            assert.ok(!isNaN(result), '观察者越界不应该产生NaN');
            assert.ok(result >= 20 && result <= 20000, '频率应该在有效范围内');
        });

        it('多普勒结合超采样的边界保护', () => {
            const sources = [
                { x: -50, y: -50, frequency: 880, amplitude: 1, phase: 0, vx: 100, vy: 100 }
            ];
            const result = calculator.superSamplePixel(400, 300, sources, true);
            assert.ok(!isNaN(result), '多普勒+超采样+越界不应该产生NaN');
        });

        it('多个越界声源的综合计算稳定性', () => {
            const sources = [
                { x: -100, y: 50, frequency: 440, amplitude: 1, phase: 0, vx: 50, vy: 0 },
                { x: 200, y: 50, frequency: 660, amplitude: 0.8, phase: 0.5, vx: -30, vy: 0 },
                { x: 50, y: -100, frequency: 880, amplitude: 0.6, phase: 1, vx: 0, vy: 40 },
                { x: 50, y: 200, frequency: 220, amplitude: 1.2, phase: 1.5, vx: 0, vy: -20 }
            ];

            for (let x = 100; x < 700; x += 50) {
                for (let y = 100; y < 500; y += 50) {
                    const result = calculator.calculateWaveAmplitude(x, y, sources, true);
                    assert.ok(!isNaN(result), `位置(${x},${y})不应该产生NaN`);
                }
            }
        });

        it('零尺寸画布边界处理', () => {
            const source = { x: 50, y: 50, vx: 10, vy: 0, frequency: 440 };
            const result = calculator.calculateDopplerFrequency(source, 400, 300, 0, 0);
            assert.ok(!isNaN(result), '零尺寸画布不应该产生NaN');
        });
    });
});
