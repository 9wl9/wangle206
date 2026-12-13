/* 姓名：王乐 学号：24002120206 日期：2026-12-09 */
const wangFs = require('node:fs');
const wangPath = require('node:path');
const wangSeedVersion = 3;

function wangReadData(wangRoot, wangName) {
  return JSON.parse(wangFs.readFileSync(wangPath.join(wangRoot, 'backend', 'seed-data', wangName), 'utf8'));
}

function wangInsertTemplates(wangDb, wangTemplates) {
  const wangInsert = wangDb.prepare(`
    INSERT OR IGNORE INTO wang_templates
      (id,title,subtitle,image,alt,category,category_label,size,status,metadata_json,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)
  `);
  const wangNow = new Date().toISOString();
  for (const wangItem of wangTemplates) {
    const {
      id: wangId,
      title: wangTitle,
      subtitle: wangSubtitle = '',
      image: wangImage,
      alt: wangAlt = '',
      category: wangCategory,
      categoryLabel: wangLabel = '',
      size: wangSize = '竖版 1080 × 1440',
      ...wangMetadata
    } = wangItem;
    wangInsert.run(
      wangId,
      wangTitle,
      wangSubtitle,
      wangImage,
      wangAlt,
      wangCategory,
      wangLabel,
      wangSize,
      'published',
      JSON.stringify(wangMetadata),
      wangNow
    );
  }
}

function wangInsertAssets(wangDb, wangAssets) {
  const wangInsert = wangDb.prepare(
    'INSERT OR IGNORE INTO wang_assets(id,name,category,category_label,image,alt,updated_at) VALUES(?,?,?,?,?,?,?)'
  );
  const wangNow = new Date().toISOString();
  for (const wangItem of wangAssets) {
    wangInsert.run(
      wangItem.id,
      wangItem.name,
      wangItem.category,
      wangItem.categoryLabel,
      wangItem.image,
      wangItem.alt || '',
      wangNow
    );
  }
}

function wangSeedOriginal(wangDb, wangRoot) {
  const wangTemplates = wangReadData(wangRoot, 'templates.json').templates;
  const wangAssets = wangReadData(wangRoot, 'assets.json').assets;
  const wangCategories = new Map();
  for (const [wangItems, wangType] of [
    [wangTemplates, 'template'],
    [wangAssets, 'asset'],
  ]) {
    for (const wangItem of wangItems) {
      if (!wangCategories.has(wangItem.category)) {
        wangCategories.set(wangItem.category, { name: wangItem.categoryLabel, type: wangType });
      }
    }
  }
  const wangInsertCategory = wangDb.prepare(
    'INSERT OR IGNORE INTO wang_categories(id,name,description,type) VALUES(?,?,?,?)'
  );
  for (const [wangId, wangItem] of wangCategories) {
    wangInsertCategory.run(wangId, wangItem.name, `${wangItem.name}分类`, wangItem.type);
  }
  wangInsertTemplates(wangDb, wangTemplates);
  wangInsertAssets(
    wangDb,
    wangAssets.map((wangItem, wangIndex) => ({ ...wangItem, id: `asset-${wangIndex + 1}` }))
  );
}

function wangSeed(wangDb, wangRoot) {
  const wangVersionQuery = wangDb.prepare("SELECT value FROM wang_meta WHERE key='seed_version'");
  if (Number(wangVersionQuery.get()?.value) >= wangSeedVersion) return;

  wangDb.exec('BEGIN IMMEDIATE');
  try {
    const wangVersion = Number(wangVersionQuery.get()?.value || 0);
    if (wangVersion < 1) wangSeedOriginal(wangDb, wangRoot);
    const wangCategoryQuery = wangDb.prepare('SELECT name FROM wang_categories WHERE id=?');
    const wangExistingCategory = (wangItem) => wangCategoryQuery.get(wangItem.category);
    if (wangVersion < 2) {
      const wangLibrary = wangReadData(wangRoot, 'template-library-v2.json').templates;
      // Existing category and template edits are kept. A deleted category stays deleted.
      wangInsertTemplates(wangDb, wangLibrary.filter(wangExistingCategory));
    }
    if (wangVersion < 3) {
      const wangSamples = wangReadData(wangRoot, 'dashboard-samples-v3.json');
      const wangSamplesForExistingCategories = (wangItems) =>
        wangItems.flatMap((wangItem) => {
          const wangCategory = wangExistingCategory(wangItem);
          return wangCategory ? [{ ...wangItem, categoryLabel: wangCategory.name }] : [];
        });
      wangInsertTemplates(wangDb, wangSamplesForExistingCategories(wangSamples.templates));
      wangInsertAssets(wangDb, wangSamplesForExistingCategories(wangSamples.assets));
    }
    if (wangVersion < wangSeedVersion) {
      wangDb
        .prepare(
          `
        INSERT INTO wang_meta(key,value) VALUES('seed_version',?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value
      `
        )
        .run(String(wangSeedVersion));
    }
    wangDb.exec('COMMIT');
  } catch (wangError) {
    wangDb.exec('ROLLBACK');
    throw wangError;
  }
}

module.exports = { wangSeed };
