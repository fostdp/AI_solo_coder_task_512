const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

app.get('/api/presets', async (req, res) => {
  try {
    const presets = await db.getAllPresets();
    res.json(presets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/presets/:id', async (req, res) => {
  try {
    const preset = await db.getPresetById(req.params.id);
    if (preset) {
      res.json(preset);
    } else {
      res.status(404).json({ error: 'Preset not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/presets', async (req, res) => {
  try {
    const { name, config } = req.body;
    
    const existingPreset = await db.getPresetByName(name);
    if (existingPreset) {
      return res.status(409).json({ error: '预设名称已存在' });
    }
    
    const id = await db.createPreset(name, JSON.stringify(config));
    res.json({ id, name, config });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      res.status(409).json({ error: '预设名称已存在' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.put('/api/presets/:id', async (req, res) => {
  try {
    const { name, config } = req.body;
    await db.updatePreset(req.params.id, name, JSON.stringify(config));
    res.json({ id: req.params.id, name, config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/presets/:id', async (req, res) => {
  try {
    await db.deletePreset(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
