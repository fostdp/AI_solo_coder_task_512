const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PRESETS_FILE = process.env.PRESETS_FILE || path.join(__dirname, 'presets.json');

function readPresets() {
    try {
        if (fs.existsSync(PRESETS_FILE)) {
            const data = fs.readFileSync(PRESETS_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (e) {
        console.error('读取预设文件错误:', e);
    }
    return [];
}

function writePresets(presets) {
    fs.writeFileSync(PRESETS_FILE, JSON.stringify(presets, null, 2), 'utf8');
}

app.get('/api/presets', (req, res) => {
    try {
        const presets = readPresets();
        res.json(presets.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/presets/:id', (req, res) => {
    try {
        const presets = readPresets();
        const preset = presets.find(p => p.id === parseInt(req.params.id));
        if (preset) {
            res.json(preset);
        } else {
            res.status(404).json({ error: '预设不存在' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/presets', (req, res) => {
    try {
        const { name, sources } = req.body;
        const presets = readPresets();
        
        const existingIndex = presets.findIndex(p => p.name === name);
        if (existingIndex !== -1) {
            return res.status(409).json({ 
                error: '预设名称已存在',
                code: 'NAME_EXISTS'
            });
        }
        
        const newId = presets.length > 0 ? Math.max(...presets.map(p => p.id)) + 1 : 1;
        const newPreset = {
            id: newId,
            name: name,
            sources: JSON.stringify(sources),
            created_at: new Date().toISOString()
        };
        presets.push(newPreset);
        writePresets(presets);
        res.status(201).json({ id: newId, name, sources });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/presets/:id', (req, res) => {
    try {
        const presets = readPresets();
        const index = presets.findIndex(p => p.id === parseInt(req.params.id));
        if (index !== -1) {
            presets.splice(index, 1);
            writePresets(presets);
            res.json({ message: '删除成功' });
        } else {
            res.status(404).json({ error: '预设不存在' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`声波干涉图案生成器服务运行在 http://localhost:${PORT}`);
    });
}

module.exports = app;

