/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — 从种子数据生成目录导出 */
const wangFs = require('node:fs');
const wangPath = require('node:path');
const { DatabaseSync: wangDatabase } = require('node:sqlite');
const { wangSeed } = require('./seed');

const wangRoot = wangPath.join(__dirname, '..');
const wangOffline = process.argv.includes('--offline');
const wangDb = new wangDatabase(':memory:');
try {
  wangDb.exec(wangFs.readFileSync(wangPath.join(__dirname, 'schema.sql'), 'utf8'));
  wangSeed(wangDb, wangRoot);
  const wangCategoryFields = wangOffline ? 'id, name, type' : 'id, name';
  const wangCategories = wangDb
    .prepare(
      `
    SELECT ${wangCategoryFields} FROM wang_categories
    WHERE id IN (SELECT category FROM wang_templates WHERE status='published') ORDER BY rowid
  `
    )
    .all();
  const wangTemplates = wangDb
    .prepare(
      `
    SELECT id, title, subtitle, image, alt, category, category_label AS categoryLabel, size, metadata_json
      FROM wang_templates WHERE status='published' ORDER BY rowid
  `
    )
    .all()
    .map(({ metadata_json: wangMetadata, ...wangItem }) => {
      const wangMeta = JSON.parse(wangMetadata);
      if (!wangOffline) return { ...wangItem, ...wangMeta };
      // 离线目录仅包含公开展示字段，不从运行数据库读取数据。
      for (const wangField of ['badge', 'kicker', 'summary', 'guide', 'use']) {
        if (typeof wangMeta[wangField] === 'string') wangItem[wangField] = wangMeta[wangField];
      }
      if (wangMeta.design) {
        wangItem.design = Object.fromEntries(
          ['style', 'accent', 'ink']
            .filter((wangField) => typeof wangMeta.design[wangField] === 'string')
            .map((wangField) => [wangField, wangMeta.design[wangField]])
        );
      }
      return wangItem;
    });
  const wangAssetCategories = wangDb
    .prepare(`SELECT ${wangCategoryFields} FROM wang_categories WHERE type IN ('asset','all') ORDER BY rowid`)
    .all();
  const wangAssets = wangDb
    .prepare(
      `
    SELECT id, name, category, category_label AS categoryLabel, image, alt FROM wang_assets ORDER BY rowid
  `
    )
    .all();
  for (const wangItem of [...wangTemplates, ...wangAssets]) {
    const wangImagePath = wangPath.join(wangRoot, 'frontend', 'images', `photo-${wangItem.image}.jpg`);
    if (!wangFs.existsSync(wangImagePath)) throw new Error(`条目缺少图片: ${wangItem.id}`);
  }
  if (wangOffline) {
    const wangScripts = wangPath.join(wangRoot, 'frontend', 'js', 'offline');
    wangFs.mkdirSync(wangScripts, { recursive: true });
    const wangImageDir = wangPath.join(wangRoot, 'frontend', 'images');
    const wangImages = Object.fromEntries(
      wangFs
        .readdirSync(wangImageDir)
        .sort()
        .filter((wangName) => /^photo-\d+\.jpg$/.test(wangName))
        .map((wangName) => [
          wangName,
          `data:image/jpeg;base64,${wangFs.readFileSync(wangPath.join(wangImageDir, wangName)).toString('base64')}`,
        ])
    );
    const wangCatalog = {
      categories: [
        ...new Map(
          [...wangCategories, ...wangAssetCategories].map((wangItem) => [wangItem.id, wangItem])
        ).values(),
      ],
      templates: wangTemplates,
      assets: wangAssets,
    };
    for (const [wangFile, wangVariable, wangData] of [
      ['wang-offline-catalog.js', 'wangOfflineCatalog', wangCatalog],
      ['wang-offline-images.js', 'wangOfflineImages', wangImages],
    ]) {
      const wangHeader =
        '/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — 从项目公开素材生成，供直接打开 HTML 时使用。 */';
      wangFs.writeFileSync(
        wangPath.join(wangScripts, wangFile),
        `${wangHeader}\nwindow.${wangVariable} = Object.freeze(${JSON.stringify(wangData, null, 2)});\n`,
        'utf8'
      );
    }
    console.log(
      `离线目录已生成：${wangTemplates.length} 个模板、${wangAssets.length} 个素材、${Object.keys(wangImages).length} 张本地图。`
    );
  } else {
    const wangDirectory = wangPath.join(__dirname, 'exports');
    wangFs.mkdirSync(wangDirectory, { recursive: true });
    const wangDestination = wangPath.join(wangDirectory, 'template-catalog.json');
    const wangData = {
      categories: wangCategories,
      items: wangTemplates,
      assetCategories: wangAssetCategories,
      assets: wangAssets,
    };
    wangFs.writeFileSync(wangDestination, JSON.stringify(wangData, null, 2) + '\n', 'utf8');
    console.log(
      `已导出 ${wangTemplates.length} 个模板和 ${wangAssets.length} 个素材至 ${wangDestination}；该文件不作为前端静态资源。`
    );
  }
} finally {
  wangDb.close();
}
