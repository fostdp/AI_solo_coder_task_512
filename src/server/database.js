const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../data/presets.db');
const db = new sqlite3.Database(dbPath);

const initDb = () => {
  db.run(`
    CREATE TABLE IF NOT EXISTS presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      config TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

const getPresetByName = (name) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM presets WHERE name = ?', [name], (err, row) => {
      if (err) reject(err);
      else resolve(row ? { ...row, config: JSON.parse(row.config) } : null);
    });
  });
};

initDb();

const getAllPresets = () => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM presets ORDER BY created_at DESC', (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map(row => ({ ...row, config: JSON.parse(row.config) })));
    });
  });
};

const getPresetById = (id) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM presets WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row ? { ...row, config: JSON.parse(row.config) } : null);
    });
  });
};

const createPreset = (name, config) => {
  return new Promise((resolve, reject) => {
    db.run('INSERT INTO presets (name, config) VALUES (?, ?)', [name, config], function(err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
};

const updatePreset = (id, name, config) => {
  return new Promise((resolve, reject) => {
    db.run('UPDATE presets SET name = ?, config = ? WHERE id = ?', [name, config, id], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

const deletePreset = (id) => {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM presets WHERE id = ?', [id], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

module.exports = {
  getAllPresets,
  getPresetById,
  createPreset,
  updatePreset,
  deletePreset
};
