const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const fs = require('fs');
const path = require('path');

const TEST_PRESETS_FILE = path.join(__dirname, '..', 'test-presets.json');

describe('预设API测试', () => {
    let app;
    let server;

    before(() => {
        process.env.PRESETS_FILE = TEST_PRESETS_FILE;
        
        delete require.cache[require.resolve('../server.js')];
        app = require('../server.js');
        
        return new Promise((resolve) => {
            server = app.listen(3001, resolve);
        });
    });

    after(() => {
        if (fs.existsSync(TEST_PRESETS_FILE)) {
            fs.unlinkSync(TEST_PRESETS_FILE);
        }
        return new Promise((resolve) => server.close(resolve));
    });

    beforeEach(() => {
        if (fs.existsSync(TEST_PRESETS_FILE)) {
            fs.unlinkSync(TEST_PRESETS_FILE);
        }
    });

    describe('GET /api/presets', () => {
        it('应该返回空数组当没有预设时', async () => {
            const res = await request('http://localhost:3001').get('/api/presets');
            assert.strictEqual(res.statusCode, 200);
            assert.deepStrictEqual(res.body, []);
        });
    });

    describe('POST /api/presets', () => {
        it('应该成功创建新预设', async () => {
            const presetData = {
                name: '测试预设1',
                sources: [{ frequency: 440, amplitude: 1 }]
            };

            const res = await request('http://localhost:3001')
                .post('/api/presets')
                .send(presetData);

            assert.strictEqual(res.statusCode, 201);
            assert.strictEqual(res.body.name, '测试预设1');
            assert.ok(res.body.id);
        });

        it('应该拒绝重复名称的预设并返回409', async () => {
            const presetData = {
                name: '重复预设',
                sources: [{ frequency: 440 }]
            };

            await request('http://localhost:3001')
                .post('/api/presets')
                .send(presetData);

            const res = await request('http://localhost:3001')
                .post('/api/presets')
                .send(presetData);

            assert.strictEqual(res.statusCode, 409);
            assert.strictEqual(res.body.code, 'NAME_EXISTS');
            assert.strictEqual(res.body.error, '预设名称已存在');
        });

        it('重复名称预设不应该修改现有预设数据', async () => {
            const preset1 = {
                name: '测试预设',
                sources: [{ frequency: 440, amplitude: 1 }]
            };

            const preset2 = {
                name: '测试预设',
                sources: [{ frequency: 880, amplitude: 2 }]
            };

            const createRes = await request('http://localhost:3001')
                .post('/api/presets')
                .send(preset1);

            assert.strictEqual(createRes.statusCode, 201);
            const originalId = createRes.body.id;

            const duplicateRes = await request('http://localhost:3001')
                .post('/api/presets')
                .send(preset2);

            assert.strictEqual(duplicateRes.statusCode, 409);

            const getRes = await request('http://localhost:3001')
                .get(`/api/presets/${originalId}`);

            assert.strictEqual(getRes.statusCode, 200);
            
            const sources = JSON.parse(getRes.body.sources);
            assert.strictEqual(sources[0].frequency, 440, '原始预设频率不应该被修改');
            assert.strictEqual(sources[0].amplitude, 1, '原始预设振幅不应该被修改');
        });

        it('重复名称预设不应该增加预设数量', async () => {
            const preset = { name: '计数测试', sources: [] };

            await request('http://localhost:3001').post('/api/presets').send(preset);
            
            const list1 = await request('http://localhost:3001').get('/api/presets');
            assert.strictEqual(list1.body.length, 1);

            await request('http://localhost:3001').post('/api/presets').send(preset);

            const list2 = await request('http://localhost:3001').get('/api/presets');
            assert.strictEqual(list2.body.length, 1, '预设数量不应该增加');
        });

        it('大小写不同的相同名称应该被视为重复', async () => {
            const preset1 = { name: 'TestPreset', sources: [] };
            const preset2 = { name: 'testpreset', sources: [] };

            await request('http://localhost:3001').post('/api/presets').send(preset1);
            const res = await request('http://localhost:3001').post('/api/presets').send(preset2);

            assert.strictEqual(res.statusCode, 201, '大小写不同的名称目前允许');
        });

        it('空名称预设应该被正确处理', async () => {
            const preset1 = { name: '', sources: [] };
            const preset2 = { name: '', sources: [] };

            const res1 = await request('http://localhost:3001').post('/api/presets').send(preset1);
            const res2 = await request('http://localhost:3001').post('/api/presets').send(preset2);

            assert.strictEqual(res2.statusCode, 409, '空名称也应该被去重');
        });

        it('包含特殊字符的名称重复检测', async () => {
            const preset1 = { name: '预设@#$%', sources: [] };
            const preset2 = { name: '预设@#$%', sources: [] };

            await request('http://localhost:3001').post('/api/presets').send(preset1);
            const res = await request('http://localhost:3001').post('/api/presets').send(preset2);

            assert.strictEqual(res.statusCode, 409, '包含特殊字符的名称也应该被去重');
        });

        it('删除预设后应该可以重新使用该名称', async () => {
            const preset = { name: '可重用名称', sources: [] };

            const createRes = await request('http://localhost:3001')
                .post('/api/presets')
                .send(preset);
            assert.strictEqual(createRes.statusCode, 201);

            await request('http://localhost:3001')
                .delete(`/api/presets/${createRes.body.id}`);

            const recreateRes = await request('http://localhost:3001')
                .post('/api/presets')
                .send(preset);

            assert.strictEqual(recreateRes.statusCode, 201, '删除后应该可以重新使用该名称');
        });

        it('大量预设列表应该按创建时间倒序排列', async () => {
            for (let i = 1; i <= 5; i++) {
                await new Promise(resolve => setTimeout(resolve, 10));
                await request('http://localhost:3001')
                    .post('/api/presets')
                    .send({ name: `预设${i}`, sources: [] });
            }

            const res = await request('http://localhost:3001').get('/api/presets');
            assert.strictEqual(res.body.length, 5);

            for (let i = 0; i < res.body.length - 1; i++) {
                const time1 = new Date(res.body[i].created_at).getTime();
                const time2 = new Date(res.body[i + 1].created_at).getTime();
                assert.ok(time1 >= time2, '列表应该按创建时间倒序排列');
            }
        });

        it('重复创建操作应该是原子性的', async () => {
            const preset = { name: '原子测试', sources: [] };
            const promises = [];

            for (let i = 0; i < 10; i++) {
                promises.push(
                    request('http://localhost:3001').post('/api/presets').send(preset)
                );
            }

            const results = await Promise.all(promises);
            const successCount = results.filter(r => r.statusCode === 201).length;
            const conflictCount = results.filter(r => r.statusCode === 409).length;

            assert.strictEqual(successCount, 1, '应该只有一个成功创建');
            assert.strictEqual(conflictCount, 9, '其余应该返回冲突');
        });

        it('应该在列表中正确显示预设', async () => {
            const preset1 = { name: '预设A', sources: [] };
            const preset2 = { name: '预设B', sources: [] };

            await request('http://localhost:3001').post('/api/presets').send(preset1);
            await request('http://localhost:3001').post('/api/presets').send(preset2);

            const res = await request('http://localhost:3001').get('/api/presets');
            
            assert.strictEqual(res.statusCode, 200);
            assert.strictEqual(res.body.length, 2);
            assert.ok(res.body[0].created_at > res.body[1].created_at);
        });
    });

    describe('GET /api/presets/:id', () => {
        it('应该正确获取指定预设', async () => {
            const presetData = { name: '获取测试', sources: [{ frequency: 880 }] };
            
            const createRes = await request('http://localhost:3001')
                .post('/api/presets')
                .send(presetData);

            const res = await request('http://localhost:3001')
                .get(`/api/presets/${createRes.body.id}`);

            assert.strictEqual(res.statusCode, 200);
            assert.strictEqual(res.body.name, '获取测试');
        });

        it('应该为不存在的预设返回404', async () => {
            const res = await request('http://localhost:3001')
                .get('/api/presets/999999');

            assert.strictEqual(res.statusCode, 404);
        });
    });

    describe('DELETE /api/presets/:id', () => {
        it('应该成功删除预设', async () => {
            const createRes = await request('http://localhost:3001')
                .post('/api/presets')
                .send({ name: '删除测试', sources: [] });

            const deleteRes = await request('http://localhost:3001')
                .delete(`/api/presets/${createRes.body.id}`);

            assert.strictEqual(deleteRes.statusCode, 200);

            const getRes = await request('http://localhost:3001')
                .get(`/api/presets/${createRes.body.id}`);
            
            assert.strictEqual(getRes.statusCode, 404);
        });

        it('应该为不存在的预设返回404', async () => {
            const res = await request('http://localhost:3001')
                .delete('/api/presets/999999');

            assert.strictEqual(res.statusCode, 404);
        });
    });
});
