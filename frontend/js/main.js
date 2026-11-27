/* =========================================================
 * 知乎新闻 · 前端逻辑（纯原生 JavaScript，无任何第三方库）
 * 作者：王乐
 * 日期：2026-11-27
 * ========================================================= */

/* ── 本地 mock 数据（Supabase 未配置或接口失败时兜底） ── */
var WL_MOCK = {
  categories: [
    { id: 1, name: "科技", icon: "💻" },
    { id: 2, name: "财经", icon: "💰" },
    { id: 3, name: "娱乐", icon: "🎬" },
    { id: 4, name: "体育", icon: "⚽" },
    { id: 5, name: "社会", icon: "📰" },
    { id: 6, name: "游戏", icon: "🎮" },
    { id: 7, name: "美食", icon: "🍜" },
    { id: 8, name: "教育", icon: "📚" }
  ],
  articles: [
    { id: 1, title: "GPT-6 发布在即，国内大模型如何接招", summary: "OpenAI 下一代模型预计下月发布，国内厂商加速追赶。", cover_url: "", author: "科技观察家", category_id: 1, like_count: 3821, comment_count: 523, publish_at: "2小时前" },
    { id: 2, title: "A股三大指数集体收涨，北向资金净流入超百亿", summary: "沪指站上 3400 点，创业板指大涨 2.3%，医药板块领涨。", cover_url: "", author: "财经小王", category_id: 2, like_count: 2156, comment_count: 318, publish_at: "4小时前" },
    { id: 3, title: "某顶流疑似隐婚生子，粉丝炸锅工作室沉默", summary: "狗仔拍到某知名男星与神秘女子带娃外出照片。", cover_url: "", author: "娱乐八姐", category_id: 3, like_count: 5678, comment_count: 892, publish_at: "6小时前" },
    { id: 4, title: "国足 2-1 逆转亚洲劲旅，球迷泪洒现场", summary: "武磊第 87 分钟绝杀，完成惊天大逆转。", cover_url: "", author: "体育老炮", category_id: 4, like_count: 8932, comment_count: 1205, publish_at: "8小时前" },
    { id: 5, title: "社区团购模式再起波澜，头部平台被约谈", summary: "市场监管总局行政指导三家头部平台。", cover_url: "", author: "社会观察员", category_id: 5, like_count: 1023, comment_count: 156, publish_at: "12小时前" },
    { id: 6, title: "《黑神话：悟空》DLC 首曝截图，明年春季发售", summary: "新增 Boss 牛魔王，预计明年三月上线。", cover_url: "", author: "游戏宅阿萌", category_id: 6, like_count: 4521, comment_count: 678, publish_at: "昨天" },
    { id: 7, title: "地道的老北京炸酱面，在家也能做出店味", summary: "黄豆酱与甜面酱比例 3:1，必须用五花肉丁。", cover_url: "", author: "美食家老王", category_id: 7, like_count: 2876, comment_count: 401, publish_at: "昨天" },
    { id: 8, title: "985 毕业生分享考公经验：笔试 165 分的秘密", summary: "行测各模块答题技巧与时间分配表。", cover_url: "", author: "上岸上岸上岸", category_id: 8, like_count: 6723, comment_count: 934, publish_at: "2天前" }
  ],
  comments: [
    { id: 1, article_id: 1, author: "路人甲", content: "国内大模型应用层进步快，但底层算力还是卡脖子。", like_count: 432 },
    { id: 2, article_id: 2, author: "韭菜小王", content: "昨天刚割肉今天就涨，A股专治各种不服。", like_count: 287 },
    { id: 3, article_id: 3, author: "理智吃瓜", content: "追星但也得有自己的生活，明星也是人。", like_count: 521 },
    { id: 4, article_id: 4, author: "足球迷", content: "武磊那个头球太漂亮了！国足终于硬气一回！", like_count: 892 },
    { id: 5, article_id: 5, author: "小区团长", content: "被约谈也好，之前补贴太狠把小店挤死了。", like_count: 156 },
    { id: 6, article_id: 6, author: "单机爱好者", content: "等了一年了！DLC 必入，希望加更多 boss 战。", like_count: 678 },
    { id: 7, article_id: 7, author: "厨房小白", content: "按这个方子做了，确实比我之前做的香多了！", like_count: 401 },
    { id: 8, article_id: 8, author: "备考中", content: "行测时间分配表太有用了，数量关系我也打算放弃了。", like_count: 934 }
  ]
};

/* ── 从 localStorage 读 Supabase 配置 ── */
function wl_getCfg() {
  try { var s = localStorage.getItem("wl_supabase_cfg"); return s ? JSON.parse(s) : null; }
  catch (e) { return null; }
}
/* ── 保存当前输入到 localStorage ── */
function wl_saveCfg() {
  var url = document.getElementById("wlUrl").value.trim();
  var key = document.getElementById("wlKey").value.trim();
  if (url && key) localStorage.setItem("wl_supabase_cfg", JSON.stringify({ url: url, key: key }));
}
/* ── 清空配置 ── */
function wl_resetCfg() {
  document.getElementById("wlUrl").value = "";
  document.getElementById("wlKey").value = "";
  localStorage.removeItem("wl_supabase_cfg");
  document.getElementById("wlWarn").style.display = "none";
  wl_loadAll();
}

/* ── fetch 单个表：优先 Supabase，失败回退 mock ── */
function wl_fetch(table, mockKey) {
  var cfg = wl_getCfg();
  document.getElementById("wlUrl").value = cfg ? cfg.url : "";
  document.getElementById("wlKey").value = cfg ? cfg.key : "";

  if (cfg && cfg.url && cfg.key) {
    var base = cfg.url.replace(/\/$/, "");
    return fetch(base + "/rest/v1/" + table + "?select=*", {
      headers: { "apikey": cfg.key, "Authorization": "Bearer " + cfg.key }
    })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (d) { if (!Array.isArray(d)) throw new Error("非数组"); return { data: d, source: "supabase" }; })
    .catch(function (e) {
      console.warn("[Supabase] " + table + " 失败，回退 mock:", e.message);
      return { data: WL_MOCK[mockKey], source: "mock", error: e.message };
    });
  }
  return Promise.resolve({ data: WL_MOCK[mockKey], source: "mock", error: null });
}

/* ── 一次性拉三张表 ── */
function wl_loadAll() {
  wl_saveCfg();
  document.getElementById("wlWarn").style.display = "none";
  Promise.all([
    wl_fetch("zhihu_categories", "categories"),
    wl_fetch("zhihu_articles",    "articles"),
    wl_fetch("zhihu_comments",    "comments")
  ]).then(function (res) {
    wlState.categories = res[0].data;
    wlState.articles    = res[1].data;
    wlState.comments   = res[2].data;
    var anyMock = res.some(function (r) { return r.source === "mock"; });
    if (anyMock) {
      document.getElementById("wlWarn").style.display = "block";
      document.getElementById("wlWarn").innerHTML =
        "⚠️ 当前使用 <b>本地模拟数据</b>。接 Supabase：打开项目 → Settings → API → 填 Project URL 和 anon public key 到上方。";
    }
    wl_updateStatus(res);
    wl_renderTabs();
    wl_renderList();
  });
}

/* ── 全局状态 ── */
var wlState = {
  categories: [],
  articles: [],
  comments: [],
  activeCat: null
};

/* ── 更新状态条 ── */
function wl_updateStatus(res) {
  var items = [
    { id: "cat",  label: "分类",   key: "categories" },
    { id: "art",  label: "文章",   key: "articles" },
    { id: "cmt",  label: "评论",   key: "comments" }
  ];
  items.forEach(function (it, i) {
    var el = document.getElementById("wlStatus-" + it.id);
    var count = document.getElementById("wlCount-" + it.id);
    var src = res[i].source;
    el.className = "status-item " + src;
    el.title = src === "supabase" ? "Supabase 云端" : "本地 mock";
    count.textContent = res[i].data.length + "条 · " + (src === "supabase" ? "云端" : "mock");
  });
}

/* ── 渲染分类 Tabs ── */
function wl_renderTabs() {
  var tabs = document.getElementById("wlTabs");
  var html = '<div class="tab active" onclick="wl_filter(null)">全部</div>';
  wlState.categories.forEach(function (c) {
    html += '<div class="tab" onclick="wl_filter(' + c.id + ')">' + (c.icon || "") + " " + c.name + '</div>';
  });
  tabs.innerHTML = html;
}

/* ── 按分类过滤 ── */
function wl_filter(catId) {
  wlState.activeCat = catId;
  // 更新 active 样式
  document.querySelectorAll(".tab").forEach(function (t, i) {
    t.classList.toggle("active", (i === 0 && catId === null) || (i > 0 && wlState.categories[i - 1].id === catId));
  });
  wl_renderList();
}

/* ── 渲染文章列表 ── */
function wl_renderList() {
  var list = document.getElementById("wlList");
  var catMap = {};
  wlState.categories.forEach(function (c) { catMap[c.id] = c; });

  var filtered = wlState.activeCat === null
    ? wlState.articles
    : wlState.articles.filter(function (a) { return a.category_id === wlState.activeCat; });

  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty">暂无相关新闻</div>';
    return;
  }

  var html = filtered.map(function (a) {
    var cat = catMap[a.category_id];
    var cover = a.cover_url || "";
    var coverHtml = cover
      ? '<img class="card-cover" src="' + cover + '" alt="" onerror="this.style.display=\'none\'">'
      : '<div class="card-cover" style="display:flex;align-items:center;justify-content:center;font-size:32px;color:#ccc;">📰</div>';
    return '<div class="card" onclick="wl_openArticle(' + a.id + ')">' +
      coverHtml +
      '<div class="card-body">' +
        '<div class="card-title">' + a.title + '</div>' +
        '<div class="card-summary">' + (a.summary || "") + '</div>' +
        '<div class="card-meta">' +
          (cat ? '<span class="cat-tag">' + (cat.icon || "") + " " + cat.name + '</span>' : '') +
          '<span class="author">@' + (a.author || "匿名") + '</span>' +
          '<span>👍 ' + (a.like_count || 0) + '</span>' +
          '<span>💬 ' + (a.comment_count || 0) + '</span>' +
          '<span>' + (a.publish_at || "") + '</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join("");
  list.innerHTML = html;
}

/* ── 点开文章（评论弹窗） ── */
function wl_openArticle(articleId) {
  var article = wlState.articles.find(function (a) { return a.id === articleId; });
  var comments = wlState.comments.filter(function (c) { return c.article_id === articleId; });

  if (!article) return;

  var cat = wlState.categories.find(function (c) { return c.id === article.category_id; });
  var articleHtml = '<div class="article-preview">' +
    '<h4>' + article.title + '</h4>' +
    '<p>@' + (article.author || "") + ' · ' + (cat ? cat.name : "") + ' · 👍' + (article.like_count || 0) + '</p>' +
  '</div>';

  var commentsHtml = comments.length === 0
    ? '<div class="empty">暂无评论</div>'
    : comments.map(function (c) {
        return '<div class="comment-item">' +
          '<div class="comment-head">' +
            '<span class="name">' + (c.author || "") + '</span>' +
            '<span>👍 ' + (c.like_count || 0) + '</span>' +
          '</div>' +
          '<div class="comment-content">' + c.content + '</div>' +
        '</div>';
      }).join("");

  document.getElementById("wlModalTitle").textContent = "评论区（" + comments.length + " 条）";
  document.getElementById("wlModalBody").innerHTML = articleHtml + commentsHtml;
  document.getElementById("wlModal").classList.add("show");
}

/* ── 关闭弹窗 ── */
function wl_closeModal() {
  document.getElementById("wlModal").classList.remove("show");
}

/* ── 点击遮罩也能关 ── */
document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("wlModal").addEventListener("click", function (e) {
    if (e.target.id === "wlModal") wl_closeModal();
  });
});

/* 页面加载时自动拉一次 */
wl_loadAll();
