const path = require('node:path');
const { guestOwner, requireVisitor } = require('./visitor-session');

const { models } = require(process.env.PXID_CONFIG_CATALOG || path.join(__dirname, '../app/configurator/catalog.js'));
const bagSides = { left:'左侧', right:'右侧', both:'两侧' };
const record = row => ({ ...JSON.parse(row.payload), id:row.id, savedAt:row.created_at });

function readOwnedConfiguration(db, req, visitor, id) {
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const row = db.prepare(`SELECT id, payload, created_at FROM configuration_saves
    WHERE id = ? AND visitor IN (?, ?)`).get(id,visitor,guestOwner(req) || visitor);
  return row ? record(row) : null;
}

function normalizePlan(model, choices, bagSide) {
  if (typeof model !== 'string' || !Object.hasOwn(models, model)
      || !choices || typeof choices !== 'object' || Array.isArray(choices)
      || typeof bagSide !== 'string' || !Object.hasOwn(bagSides, bagSide)) return null;

  const groups = Object.values(models[model].groups).flat().filter(group => group.mode !== 'ref');
  if (Object.keys(choices).length !== groups.length) return null;
  const selections = {};
  const lines = [];

  for (const group of groups) {
    const selection = choices[group.id];
    const ids = group.mode === 'one' ? [selection] : selection;
    if (!Array.isArray(ids) || ids.length > group.entries.length) return null;
    const options = group.entries.filter(item => ids.includes(item.id));
    if (options.length !== ids.length) return null;
    selections[group.id] = group.mode === 'one' ? options[0].id : options.map(item => item.id);
    if (options.length) {
      const labels = options.map(item => item.id === 'bag' ? item.label + '（' + bagSides[bagSide] + '）' : item.label);
      lines.push([group.label, labels.join('、')]);
    }
  }

  if (model === 'P5' && selections.parts.includes('bag') && !selections.parts.includes('rear')) return null;
  return { model, selections, bagSide, lines };
}

module.exports = function mountConfigurations(app, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS configuration_saves (
      id INTEGER PRIMARY KEY,
      visitor TEXT NOT NULL,
      model TEXT NOT NULL,
      save_key TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (visitor, save_key)
    );
    CREATE INDEX IF NOT EXISTS idx_configurations_visitor_model
      ON configuration_saves(visitor, model, id DESC);
  `);

  const readLatest = db.prepare(`
    SELECT id, payload, created_at FROM configuration_saves
    WHERE visitor = ? AND id IN (
      SELECT MAX(id) FROM configuration_saves WHERE visitor = ? GROUP BY model
    ) ORDER BY id DESC
  `);
  const readByModel = db.prepare(`
    SELECT id, payload, created_at FROM configuration_saves
    WHERE visitor = ? AND model = ? ORDER BY id DESC
  `);
  const findSave = db.prepare('SELECT id, payload, created_at FROM configuration_saves WHERE visitor=? AND save_key=?');
  const writeSave = db.prepare('INSERT INTO configuration_saves (visitor, model, save_key, payload, created_at) VALUES (?, ?, ?, ?, ?)');

  const save = db.transaction((visitor, key, plan) => {
    const payload = JSON.stringify(plan);
    const previous = findSave.get(visitor, key);
    if (previous) return previous.payload === payload ? record(previous) : null;
    const savedAt = Date.now();
    const saved = writeSave.run(visitor, plan.model, key, payload, savedAt);
    return { ...plan, id:Number(saved.lastInsertRowid), savedAt };
  });

  app.use('/configurations', requireVisitor);

  app.get('/configurations', (req, res) => {
    const visitor = res.locals.h5Visitor;
    const { model } = req.query;
    if (model !== undefined) {
      if (typeof model !== 'string' || !Object.hasOwn(models,model)) {
        return res.status(400).json({ ok:false, error:'找不到该定制车型' });
      }
      return res.json({ ok:true, plans:readByModel.all(visitor,model).map(record) });
    }
    res.json({ ok:true, plans:readLatest.all(visitor, visitor).map(record) });
  });

  app.get('/configurations/:id', (req, res) => {
    const plan = readOwnedConfiguration(db,req,res.locals.h5Visitor,Number(req.params.id));
    if (!plan) return res.status(404).json({ ok:false, error:'找不到这份定制方案' });
    res.json({ ok:true, plan });
  });

  app.post('/configurations', (req, res) => {
    const { saveKey, model, selections, bagSide } = req.body || {};
    if (!req.is('application/json') || typeof saveKey !== 'string' || !/^[a-f\d]{32}$/.test(saveKey)) {
      return res.status(400).json({ ok:false, error:'方案格式不正确，请重新选择配置' });
    }
    const plan = normalizePlan(model, selections, bagSide);
    if (!plan) return res.status(400).json({ ok:false, error:'配置与当前车型不匹配，请重新选择' });
    const saved = save.immediate(res.locals.h5Visitor, saveKey, plan);
    if (!saved) return res.status(409).json({ ok:false, error:'方案内容已变更，请重试' });
    res.json({ ok:true, plan:saved });
  });
};
module.exports.readOwnedConfiguration = readOwnedConfiguration;
