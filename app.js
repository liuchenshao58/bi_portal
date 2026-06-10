const STORAGE_KEY = "bi-admin-mvp-state-v1";

const enums = {
  publishStatus: ["草稿", "已发布", "停用"],
  resourcePlatforms: ["Quick BI", "DataV", "FineBI", "观远", "内部 H5", "其他"],
  openTypes: ["iframe", "新窗口", "当前页"],
  embedTypes: ["直接 URL", "拼接 token", "SSO 透传"],
  businessLines: ["电商", "供应链", "财务", "增长", "客服"],
  menuTypes: ["目录", "报表页", "外链"],
  moduleTypes: ["业务分组", "推荐分组", "快捷入口分组"]
};

const app = {
  mode: "admin",
  adminTab: "workspace",
  portalView: "home",
  activeNavId: "nav_dashboard",
  activeReportId: null,
  searchKeyword: "",
  currentUserId: "u_admin",
  state: loadState()
};

function seedState() {
  const now = new Date().toISOString();
  return {
    users: [
      { id: "u_admin", name: "平台管理员", userCode: "admin", roleIds: ["role_platform"], status: "启用" },
      { id: "u_biz", name: "电商业务管理员", userCode: "biz_ecom", roleIds: ["role_biz_ecom"], status: "启用" },
      { id: "u_ops", name: "运营用户", userCode: "ops", roleIds: ["role_ops"], status: "启用" },
      { id: "u_viewer", name: "普通查看用户", userCode: "viewer", roleIds: ["role_ecom_viewer"], status: "启用" },
      { id: "u_empty", name: "无权限用户", userCode: "empty", roleIds: [], status: "启用" }
    ],
    roles: [
      {
        id: "role_platform",
        name: "平台管理员",
        roleCode: "platform_admin",
        description: "维护全局配置、权限、发布规则和审计。",
        status: "启用",
        permissions: {
          ops: ["admin:view", "nav:manage", "menu:manage", "resource:manage", "resource:publish", "portal:manage", "role:manage", "analytics:view"],
          navIds: ["nav_dashboard", "nav_ecommerce", "nav_finance"],
          menuIds: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade", "m_supply", "m_finance", "m_profit"],
          resourceIds: ["r_search_overview", "r_trade_monitor", "r_supply_health", "r_profit_report", "r_growth_funnel"],
          groupIds: ["g_ecom_core", "g_ops_hot"]
        }
      },
      {
        id: "role_biz_ecom",
        name: "电商业务管理员",
        roleCode: "ecommerce_manager",
        description: "管理电商业务线资源和菜单，并具备发布权限。",
        status: "启用",
        permissions: {
          ops: ["admin:view", "menu:manage", "resource:manage", "resource:publish", "analytics:view"],
          navIds: ["nav_dashboard", "nav_ecommerce"],
          menuIds: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade"],
          resourceIds: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"],
          groupIds: ["g_ecom_core", "g_ops_hot"]
        }
      },
      {
        id: "role_ops",
        name: "运营用户",
        roleCode: "portal_operator",
        description: "维护门户首页、推荐位和运营分析。",
        status: "启用",
        permissions: {
          ops: ["admin:view", "portal:manage", "analytics:view"],
          navIds: ["nav_dashboard", "nav_ecommerce"],
          menuIds: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade"],
          resourceIds: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"],
          groupIds: ["g_ecom_core", "g_ops_hot"]
        }
      },
      {
        id: "role_ecom_viewer",
        name: "电商分析查看角色",
        roleCode: "ecommerce_viewer",
        description: "可查看电商和增长相关报表。",
        status: "启用",
        permissions: {
          ops: [],
          navIds: ["nav_dashboard", "nav_ecommerce"],
          menuIds: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade"],
          resourceIds: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"],
          groupIds: ["g_ecom_core", "g_ops_hot"]
        }
      }
    ],
    navs: [
      { id: "nav_dashboard", name: "看板", navCode: "dashboard", icon: "▦", sort: 10, status: "启用", default: true, landing: "门户首页", updatedAt: now },
      { id: "nav_ecommerce", name: "电商", navCode: "ecommerce", icon: "◇", sort: 20, status: "启用", default: false, landing: "门户首页", updatedAt: now },
      { id: "nav_finance", name: "财务", navCode: "finance", icon: "￥", sort: 30, status: "启用", default: false, landing: "门户首页", updatedAt: now }
    ],
    menus: [
      { id: "m_dashboard", navId: "nav_dashboard", parentId: null, name: "核心看板", menuCode: "dashboard_core", type: "目录", resourceId: "", externalUrl: "", sort: 10, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "电商", owner: "数据平台", description: "跨业务核心入口" },
      { id: "m_ecom", navId: "nav_ecommerce", parentId: null, name: "电商经营", menuCode: "ecom_ops", type: "目录", resourceId: "", externalUrl: "", sort: 10, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "电商", owner: "张三", description: "电商业务域" },
      { id: "m_ecom_search", navId: "nav_ecommerce", parentId: "m_ecom", name: "搜索分析", menuCode: "search_analysis", type: "报表页", resourceId: "r_search_overview", externalUrl: "", sort: 10, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "电商", owner: "张三", description: "搜索核心指标" },
      { id: "m_ecom_trade", navId: "nav_ecommerce", parentId: "m_ecom", name: "交易监控", menuCode: "trade_monitor", type: "报表页", resourceId: "r_trade_monitor", externalUrl: "", sort: 20, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "电商", owner: "李四", description: "订单与成交监控" },
      { id: "m_supply", navId: "nav_dashboard", parentId: "m_dashboard", name: "履约健康度", menuCode: "supply_health", type: "报表页", resourceId: "r_supply_health", externalUrl: "", sort: 30, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "供应链", owner: "王五", description: "履约风险追踪" },
      { id: "m_finance", navId: "nav_finance", parentId: null, name: "财务分析", menuCode: "finance_analysis", type: "目录", resourceId: "", externalUrl: "", sort: 10, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "财务", owner: "赵六", description: "财务经营域" },
      { id: "m_profit", navId: "nav_finance", parentId: "m_finance", name: "利润日报", menuCode: "profit_daily", type: "报表页", resourceId: "r_profit_report", externalUrl: "", sort: 10, status: "启用", showInMenu: true, searchable: true, showInHome: true, businessLine: "财务", owner: "赵六", description: "利润趋势" }
    ],
    resources: [
      {
        id: "r_search_overview",
        name: "搜索总览看板",
        resourceCode: "search_overview",
        description: "展示搜索流量、转化率、搜索词和无结果趋势。",
        platform: "Quick BI",
        url: "https://example.com/reports/search-overview",
        openType: "iframe",
        embedType: "直接 URL",
        authConfig: "",
        fixedParams: "tenant=default",
        dynamicParams: "userId -> uid",
        tags: ["搜索", "转化", "电商"],
        businessLine: "电商",
        owner: "张三",
        publishStatus: "已发布",
        searchable: true,
        favoritable: true,
        countHot: true,
        sort: 10,
        createdAt: now,
        updatedAt: now,
        publishedAt: now
      },
      {
        id: "r_trade_monitor",
        name: "交易实时监控",
        resourceCode: "trade_monitor",
        description: "监控订单量、GMV、支付成功率和异常波动。",
        platform: "DataV",
        url: "https://example.com/reports/trade-monitor",
        openType: "新窗口",
        embedType: "SSO 透传",
        authConfig: "sso-client: datav-prod",
        fixedParams: "",
        dynamicParams: "roleCode -> role",
        tags: ["交易", "实时", "GMV"],
        businessLine: "电商",
        owner: "李四",
        publishStatus: "已发布",
        searchable: true,
        favoritable: true,
        countHot: true,
        sort: 20,
        createdAt: now,
        updatedAt: now,
        publishedAt: now
      },
      {
        id: "r_supply_health",
        name: "履约健康度",
        resourceCode: "supply_health",
        description: "按区域和仓库追踪履约时效、积压和告警。",
        platform: "FineBI",
        url: "https://example.com/reports/supply-health",
        openType: "iframe",
        embedType: "拼接 token",
        authConfig: "tokenName=access_token",
        fixedParams: "lang=zh-CN",
        dynamicParams: "orgId -> org",
        tags: ["供应链", "履约", "告警"],
        businessLine: "供应链",
        owner: "王五",
        publishStatus: "已发布",
        searchable: true,
        favoritable: true,
        countHot: true,
        sort: 30,
        createdAt: now,
        updatedAt: now,
        publishedAt: now
      },
      {
        id: "r_profit_report",
        name: "利润日报",
        resourceCode: "profit_report",
        description: "经营利润、费用和毛利趋势日报。",
        platform: "观远",
        url: "https://example.com/reports/profit",
        openType: "iframe",
        embedType: "直接 URL",
        authConfig: "",
        fixedParams: "",
        dynamicParams: "",
        tags: ["财务", "利润"],
        businessLine: "财务",
        owner: "赵六",
        publishStatus: "已发布",
        searchable: true,
        favoritable: true,
        countHot: true,
        sort: 40,
        createdAt: now,
        updatedAt: now,
        publishedAt: now
      },
      {
        id: "r_growth_funnel",
        name: "增长漏斗诊断",
        resourceCode: "growth_funnel",
        description: "拉新、激活、留存和复购漏斗诊断。",
        platform: "内部 H5",
        url: "https://example.com/reports/growth-funnel",
        openType: "当前页",
        embedType: "直接 URL",
        authConfig: "",
        fixedParams: "",
        dynamicParams: "",
        tags: ["增长", "漏斗"],
        businessLine: "增长",
        owner: "周七",
        publishStatus: "草稿",
        searchable: true,
        favoritable: true,
        countHot: true,
        sort: 50,
        createdAt: now,
        updatedAt: now,
        publishedAt: ""
      }
    ],
    groups: [
      { id: "g_ecom_core", name: "电商核心看板", groupCode: "ecommerce_core", type: "业务分组", navId: "nav_ecommerce", resourceIds: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"], sort: 10, limit: 8, status: "启用", visibleRoleIds: ["role_ecom_viewer", "role_biz_ecom", "role_ops", "role_platform"] },
      { id: "g_ops_hot", name: "运营重点入口", groupCode: "ops_hot", type: "推荐分组", navId: "nav_dashboard", resourceIds: ["r_search_overview", "r_supply_health", "r_trade_monitor"], sort: 20, limit: 6, status: "启用", visibleRoleIds: [] }
    ],
    recommendations: [
      { id: "rec_1", title: "本周核心经营看板", resourceId: "r_search_overview", summary: "关注搜索转化和无结果词趋势。", position: "首页首屏", sort: 10, startAt: "", endAt: "", status: "启用" },
      { id: "rec_2", title: "交易波动实时观察", resourceId: "r_trade_monitor", summary: "大促期间优先查看支付和订单异常。", position: "首页首屏", sort: 20, startAt: "", endAt: "", status: "启用" }
    ],
    favorites: [
      { id: "fav_1", userId: "u_viewer", resourceId: "r_search_overview", source: "首页卡片", status: "有效", createdAt: now }
    ],
    accessLogs: [
      logSeed("u_viewer", "r_search_overview", "搜索", "成功", -1),
      logSeed("u_viewer", "r_search_overview", "菜单", "成功", -2),
      logSeed("u_viewer", "r_trade_monitor", "首页推荐", "成功", -3),
      logSeed("u_admin", "r_supply_health", "菜单", "成功", -4),
      logSeed("u_empty", "r_profit_report", "分享链接", "无权限", -5)
    ],
    auditLogs: [
      { id: uid("audit"), actor: "平台管理员", action: "初始化", objectType: "系统", objectName: "BI 后台 MVP", result: "成功", createdAt: now }
    ],
    settings: {
      searchWords: ["搜索转化", "交易监控", "履约健康", "利润日报"],
      iframeTimeoutSeconds: 15
    }
  };
}

function logSeed(userId, resourceId, source, result, dayOffset) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return {
    id: uid("log"),
    userId,
    resourceId,
    source,
    openType: "iframe",
    result,
    client: "Chrome / 127.0.0.1",
    createdAt: d.toISOString()
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : seedState();
  } catch {
    return seedState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(app.state));
}

function resetState() {
  app.state = seedState();
  app.currentUserId = "u_admin";
  app.activeReportId = null;
  app.portalView = "home";
  saveState();
  render();
  toast("已恢复示例数据");
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function currentUser() {
  return app.state.users.find((u) => u.id === app.currentUserId) || app.state.users[0];
}

function activeRoles(user = currentUser()) {
  return app.state.roles.filter((role) => user.roleIds.includes(role.id) && role.status === "启用");
}

function permissionSet(user = currentUser()) {
  const set = { ops: new Set(), navIds: new Set(), menuIds: new Set(), resourceIds: new Set(), groupIds: new Set() };
  activeRoles(user).forEach((role) => {
    Object.entries(role.permissions).forEach(([key, values]) => values.forEach((value) => set[key].add(value)));
  });
  return set;
}

function hasOp(op) {
  return permissionSet().ops.has(op);
}

function canAccessResource(resource, user = currentUser()) {
  if (!resource || resource.publishStatus !== "已发布") return false;
  return permissionSet(user).resourceIds.has(resource.id);
}

function isUrlLike(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol);
  } catch {
    return /^internal:\/\//.test(url);
  }
}

function publicUrl(resource) {
  if (!resource) return "";
  const url = resource.url;
  const params = [];
  if (resource.fixedParams) params.push(resource.fixedParams);
  if (resource.embedType === "拼接 token") params.push("token=server_generated_token");
  if (!params.length || !isUrlLike(url)) return url;
  const joiner = url.includes("?") ? "&" : "?";
  return `${url}${joiner}${params.join("&")}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function fmtDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function statusClass(status) {
  if (["已发布", "启用", "成功", "有效"].includes(status)) return "published";
  if (["草稿"].includes(status)) return "draft";
  if (["停用", "无权限", "配置异常", "加载失败", "取消"].includes(status)) return "disabled";
  return "";
}

function audit(action, objectType, objectName, result = "成功") {
  app.state.auditLogs.unshift({
    id: uid("audit"),
    actor: currentUser().name,
    action,
    objectType,
    objectName,
    result,
    createdAt: new Date().toISOString()
  });
}

function recordAccess(resource, source, result) {
  app.state.accessLogs.unshift({
    id: uid("log"),
    userId: currentUser().id,
    resourceId: resource?.id || "",
    source,
    openType: resource?.openType || "-",
    result,
    client: "本地浏览器",
    createdAt: new Date().toISOString()
  });
  saveState();
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 2400);
}

function visibleNavs(user = currentUser()) {
  const perms = permissionSet(user);
  return app.state.navs
    .filter((nav) => nav.status === "启用" && perms.navIds.has(nav.id))
    .sort((a, b) => a.sort - b.sort);
}

function menuLevel(menu) {
  let level = 1;
  let cursor = menu;
  while (cursor?.parentId) {
    level += 1;
    cursor = app.state.menus.find((item) => item.id === cursor.parentId);
  }
  return level;
}

function menuHasDisabledParent(menu) {
  let cursor = menu;
  while (cursor?.parentId) {
    cursor = app.state.menus.find((item) => item.id === cursor.parentId);
    if (cursor?.status !== "启用") return true;
  }
  return false;
}

function visibleMenus(navId = app.activeNavId, user = currentUser()) {
  const perms = permissionSet(user);
  return app.state.menus
    .filter((menu) => menu.navId === navId && menu.status === "启用" && menu.showInMenu && !menuHasDisabledParent(menu))
    .filter((menu) => perms.menuIds.has(menu.id))
    .filter((menu) => {
      if (menu.type !== "报表页") return true;
      return canAccessResource(app.state.resources.find((r) => r.id === menu.resourceId), user);
    })
    .sort((a, b) => a.sort - b.sort);
}

function visibleResources(user = currentUser()) {
  return app.state.resources.filter((resource) => canAccessResource(resource, user));
}

function searchResources(keyword, user = currentUser()) {
  const q = keyword.trim().toLowerCase();
  if (!q) return [];
  const menus = visibleMenus(app.activeNavId, user);
  return visibleResources(user)
    .filter((resource) => resource.searchable)
    .map((resource) => {
      const menuNames = menus.filter((m) => m.resourceId === resource.id).map((m) => m.name).join(" ");
      const exact = resource.name.toLowerCase() === q ? 100 : 0;
      const name = resource.name.toLowerCase().includes(q) ? 60 : 0;
      const tag = resource.tags.join(" ").toLowerCase().includes(q) ? 40 : 0;
      const biz = resource.businessLine.toLowerCase().includes(q) ? 30 : 0;
      const desc = `${resource.description} ${menuNames}`.toLowerCase().includes(q) ? 15 : 0;
      const favorite = isFavorite(resource.id, user.id) ? 12 : 0;
      const hot = hotScore(resource.id) * 2;
      return { resource, score: exact + name + tag + biz + desc + favorite + hot };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.resource.sort - b.resource.sort)
    .map((item) => item.resource);
}

function isFavorite(resourceId, userId = currentUser().id) {
  return app.state.favorites.some((fav) => fav.userId === userId && fav.resourceId === resourceId && fav.status === "有效");
}

function hotScore(resourceId, days = 7) {
  const min = Date.now() - days * 24 * 60 * 60 * 1000;
  return app.state.accessLogs.filter((log) => log.resourceId === resourceId && log.result === "成功" && new Date(log.createdAt).getTime() >= min).length;
}

function resourceStats() {
  const resources = app.state.resources;
  return {
    total: resources.length,
    published: resources.filter((r) => r.publishStatus === "已发布").length,
    draft: resources.filter((r) => r.publishStatus === "草稿").length,
    disabled: resources.filter((r) => r.publishStatus === "停用").length,
    menus: app.state.menus.length,
    enabledMenus: app.state.menus.filter((m) => m.status === "启用").length,
    unboundMenus: app.state.menus.filter((m) => m.type === "报表页" && !m.resourceId).length,
    access7: app.state.accessLogs.filter((log) => new Date(log.createdAt).getTime() >= Date.now() - 7 * 86400000).length
  };
}

function render() {
  document.getElementById("app").innerHTML = `
    <div class="app-shell">
      ${renderTopbar()}
      <main class="main">
        ${app.mode === "admin" ? renderAdminSidebar() : ""}
        <section class="content">${app.mode === "admin" ? renderAdminContent() : renderPortal()}</section>
      </main>
    </div>
  `;
  bindGlobalEvents();
}

function renderTopbar() {
  const users = app.state.users.map((user) => `<option value="${user.id}" ${user.id === app.currentUserId ? "selected" : ""}>${escapeHtml(user.name)}</option>`).join("");
  return `
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark">BI</div>
        <div>
          <h1>BI 后台与数据门户</h1>
          <span>配置、授权、运营、审计一体化 MVP</span>
        </div>
      </div>
      <div class="mode-switch" aria-label="模式切换">
        <button data-mode="admin" class="${app.mode === "admin" ? "active" : ""}">后台</button>
        <button data-mode="portal" class="${app.mode === "portal" ? "active" : ""}">门户</button>
      </div>
      <div class="top-actions">
        <select class="user-select" data-user-select>${users}</select>
        <button class="btn" data-reset>恢复示例数据</button>
      </div>
    </header>
  `;
}

function renderAdminSidebar() {
  const tabs = [
    ["workspace", "▥", "工作台", "概览"],
    ["resources", "▤", "报表管理", "资源"],
    ["menus", "☰", "菜单管理", "树"],
    ["portal-config", "◇", "门户管理", "首页"],
    ["roles", "◎", "权限管理", "RBAC"],
    ["analytics", "▧", "运营分析", "日志"]
  ];
  return `
    <aside class="sidebar">
      <p class="sidebar-title">后台模块</p>
      <nav class="side-nav">
        ${tabs.map(([id, icon, label, hint]) => `
          <button data-admin-tab="${id}" class="${app.adminTab === id ? "active" : ""}">
            <span>${icon}</span><span>${label}</span><small>${hint}</small>
          </button>
        `).join("")}
      </nav>
    </aside>
  `;
}

function renderAdminContent() {
  if (!hasOp("admin:view")) return emptyState("当前用户没有后台访问权限。切换到平台管理员、业务管理员或运营用户可继续体验。");
  const views = {
    workspace: renderWorkspace,
    resources: renderResourcesAdmin,
    menus: renderMenusAdmin,
    "portal-config": renderPortalConfig,
    roles: renderRolesAdmin,
    analytics: renderAnalytics
  };
  return views[app.adminTab]();
}

function renderWorkspace() {
  const stats = resourceStats();
  const latest = [...app.state.resources].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5);
  const byBiz = groupCount(app.state.resources, "businessLine");
  return `
    <div class="page-head">
      <div>
        <h2>工作台</h2>
        <p>快速查看报表治理、菜单配置和最近访问情况。</p>
      </div>
    </div>
    <div class="grid cols-4">
      ${stat("报表总数", stats.total, `${stats.published} 已发布 / ${stats.draft} 草稿`)}
      ${stat("停用报表", stats.disabled, "直达访问会被阻断")}
      ${stat("菜单总数", stats.menus, `${stats.enabledMenus} 个启用`)}
      ${stat("最近 7 天访问", stats.access7, "含成功与异常访问")}
    </div>
    <div class="grid cols-2" style="margin-top:16px">
      <section class="card panel">
        <h3>业务线资源分布</h3>
        ${renderBars(byBiz)}
      </section>
      <section class="card panel">
        <h3>最近更新报表</h3>
        ${renderSimpleList(latest.map((r) => [r.name, `${r.businessLine} · ${r.publishStatus} · ${fmtDate(r.updatedAt)}`]))}
      </section>
    </div>
    <div class="grid cols-2" style="margin-top:16px">
      <section class="card panel">
        <h3>配置异常</h3>
        ${renderSimpleList(app.state.resources.filter((r) => r.publishStatus === "已发布" && !isUrlLike(r.url)).map((r) => [r.name, "URL 不合法"])) || emptyState("暂无异常配置")}
      </section>
      <section class="card panel">
        <h3>审计摘录</h3>
        ${renderSimpleList(app.state.auditLogs.slice(0, 5).map((log) => [log.action, `${log.actor} · ${log.objectType} · ${fmtDate(log.createdAt)}`]))}
      </section>
    </div>
  `;
}

function stat(label, value, hint) {
  return `<section class="card stat-card"><span class="label">${label}</span><strong>${value}</strong><small>${hint}</small></section>`;
}

function renderResourcesAdmin() {
  const canManage = hasOp("resource:manage");
  const rows = app.state.resources.map((r) => {
    const refs = referenceLocations(r.id);
    return `
      <tr>
        <td><strong>${escapeHtml(r.name)}</strong><br><span class="muted">${escapeHtml(r.resourceCode)}</span></td>
        <td>${r.platform}<br><span class="muted">${r.businessLine}</span></td>
        <td><span class="status ${statusClass(r.publishStatus)}">${r.publishStatus}</span></td>
        <td>${r.openType}<br><span class="muted">${r.embedType}</span></td>
        <td>${r.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join(" ")}</td>
        <td>${refs || "<span class='muted'>未引用</span>"}</td>
        <td class="nowrap">
          <button class="btn" data-preview-resource="${r.id}">预览</button>
          ${canManage ? `<button class="btn" data-edit-resource="${r.id}">编辑</button>` : ""}
          ${hasOp("resource:publish") && r.publishStatus !== "已发布" ? `<button class="btn ok" data-publish-resource="${r.id}">发布</button>` : ""}
          ${hasOp("resource:publish") && r.publishStatus === "已发布" ? `<button class="btn danger" data-disable-resource="${r.id}">停用</button>` : ""}
          ${canManage ? `<button class="btn" data-copy-resource="${r.id}">复制</button>` : ""}
          ${canManage ? `<button class="btn danger" data-delete-resource="${r.id}">删除</button>` : ""}
        </td>
      </tr>
    `;
  }).join("");
  return `
    <div class="page-head">
      <div>
        <h2>报表管理</h2>
        <p>维护第三方 BI 和内部 H5 资源，执行草稿、发布、停用流转。</p>
      </div>
      ${canManage ? `<button class="btn primary" data-new-resource>新增报表</button>` : ""}
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>资源</th><th>来源 / 业务线</th><th>状态</th><th>打开 / 嵌入</th><th>标签</th><th>引用</th><th>操作</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function referenceLocations(resourceId) {
  const refs = [];
  app.state.menus.filter((m) => m.resourceId === resourceId).forEach((m) => refs.push(`菜单:${m.name}`));
  app.state.groups.filter((g) => g.resourceIds.includes(resourceId)).forEach((g) => refs.push(`分组:${g.name}`));
  app.state.recommendations.filter((r) => r.resourceId === resourceId).forEach((r) => refs.push(`推荐:${r.title}`));
  return refs.map((ref) => `<span class="tag">${escapeHtml(ref)}</span>`).join(" ");
}

function renderMenusAdmin() {
  const canManage = hasOp("menu:manage");
  const rows = app.state.menus
    .sort((a, b) => a.navId.localeCompare(b.navId) || a.sort - b.sort)
    .map((m) => {
      const nav = app.state.navs.find((n) => n.id === m.navId);
      const resource = app.state.resources.find((r) => r.id === m.resourceId);
      return `
        <tr>
          <td>${"&nbsp;".repeat((menuLevel(m) - 1) * 4)}<strong>${escapeHtml(m.name)}</strong><br><span class="muted">${escapeHtml(m.menuCode)}</span></td>
          <td>${nav?.name || "-"}<br><span class="muted">${m.businessLine}</span></td>
          <td>${menuLevel(m)} 级<br><span class="muted">${m.type}</span></td>
          <td>${resource ? escapeHtml(resource.name) : (m.externalUrl || "<span class='muted'>未绑定</span>")}</td>
          <td><span class="status ${statusClass(m.status)}">${m.status}</span></td>
          <td class="nowrap">
            ${canManage ? `<button class="btn" data-edit-menu="${m.id}">编辑</button>` : ""}
            ${canManage ? `<button class="btn ${m.status === "启用" ? "danger" : "ok"}" data-toggle-menu="${m.id}">${m.status === "启用" ? "停用" : "启用"}</button>` : ""}
            ${canManage ? `<button class="btn danger" data-delete-menu="${m.id}">删除</button>` : ""}
          </td>
        </tr>
      `;
    }).join("");
  return `
    <div class="page-head">
      <div>
        <h2>菜单管理</h2>
        <p>MVP 仅支持三级菜单；父级停用后子菜单在门户端整体隐藏。</p>
      </div>
      ${canManage ? `<button class="btn primary" data-new-menu>新增菜单</button>` : ""}
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>菜单</th><th>导航 / 业务线</th><th>层级 / 类型</th><th>目标</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderPortalConfig() {
  const canManage = hasOp("portal:manage");
  const modules = app.state.groups.map((g) => `
    <tr>
      <td><strong>${escapeHtml(g.name)}</strong><br><span class="muted">${escapeHtml(g.groupCode)}</span></td>
      <td>${g.type}</td>
      <td>${app.state.navs.find((n) => n.id === g.navId)?.name || "全局"}</td>
      <td>${g.resourceIds.map((id) => app.state.resources.find((r) => r.id === id)?.name).filter(Boolean).join("、") || "-"}</td>
      <td><span class="status ${statusClass(g.status)}">${g.status}</span></td>
      <td>${canManage ? `<button class="btn" data-edit-group="${g.id}">编辑</button>` : "-"}</td>
    </tr>
  `).join("");
  const recs = app.state.recommendations.map((rec) => {
    const r = app.state.resources.find((resource) => resource.id === rec.resourceId);
    return `
      <tr>
        <td><strong>${escapeHtml(rec.title)}</strong><br><span class="muted">${escapeHtml(rec.summary)}</span></td>
        <td>${r?.name || "-"}</td>
        <td>${rec.position}</td>
        <td><span class="status ${statusClass(rec.status)}">${rec.status}</span></td>
        <td>${canManage ? `<button class="btn" data-edit-recommendation="${rec.id}">编辑</button>` : "-"}</td>
      </tr>
    `;
  }).join("");
  return `
    <div class="page-head">
      <div>
        <h2>门户管理</h2>
        <p>配置首页模块、业务分组、推荐位和搜索推荐词，所有内容仍会按资源权限过滤。</p>
      </div>
    </div>
    <div class="grid cols-2">
      <section class="card panel">
        <h3>搜索推荐词</h3>
        <form class="toolbar" data-search-words-form>
          <input class="input" name="words" value="${escapeHtml(app.state.settings.searchWords.join("，"))}" ${canManage ? "" : "disabled"} />
          ${canManage ? `<button class="btn primary">保存</button>` : ""}
        </form>
      </section>
      <section class="card panel">
        <h3>iframe 超时</h3>
        <form class="toolbar" data-timeout-form>
          <input class="input" type="number" min="3" max="60" name="timeout" value="${app.state.settings.iframeTimeoutSeconds}" ${canManage ? "" : "disabled"} />
          ${canManage ? `<button class="btn primary">保存</button>` : ""}
        </form>
      </section>
    </div>
    <div class="grid" style="margin-top:16px">
      <section>
        <div class="page-head"><h2>首页分组</h2>${canManage ? `<button class="btn primary" data-new-group>新增分组</button>` : ""}</div>
        <div class="table-wrap"><table><thead><tr><th>分组</th><th>类型</th><th>导航</th><th>资源</th><th>状态</th><th>操作</th></tr></thead><tbody>${modules}</tbody></table></div>
      </section>
      <section>
        <div class="page-head"><h2>推荐位</h2>${canManage ? `<button class="btn primary" data-new-recommendation>新增推荐</button>` : ""}</div>
        <div class="table-wrap"><table><thead><tr><th>推荐</th><th>资源</th><th>位置</th><th>状态</th><th>操作</th></tr></thead><tbody>${recs}</tbody></table></div>
      </section>
    </div>
  `;
}

function renderRolesAdmin() {
  if (!hasOp("role:manage")) return emptyState("当前用户没有角色权限管理能力。");
  const rows = app.state.roles.map((role) => `
    <tr>
      <td><strong>${escapeHtml(role.name)}</strong><br><span class="muted">${escapeHtml(role.roleCode)}</span></td>
      <td>${escapeHtml(role.description)}</td>
      <td><span class="status ${statusClass(role.status)}">${role.status}</span></td>
      <td>${role.permissions.navIds.length} 导航 / ${role.permissions.menuIds.length} 菜单 / ${role.permissions.resourceIds.length} 报表</td>
      <td><button class="btn" data-edit-role="${role.id}">编辑授权</button></td>
    </tr>
  `).join("");
  return `
    <div class="page-head">
      <div>
        <h2>权限管理</h2>
        <p>角色授权控制导航可见、菜单可见、报表访问与后台操作权限。</p>
      </div>
      <button class="btn primary" data-new-role>新增角色</button>
    </div>
    <div class="table-wrap">
      <table><thead><tr><th>角色</th><th>描述</th><th>状态</th><th>授权范围</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table>
    </div>
  `;
}

function renderAnalytics() {
  if (!hasOp("analytics:view")) return emptyState("当前用户没有运营分析查看权限。");
  const hot = hotResources();
  const rows = app.state.accessLogs.slice(0, 80).map((log) => {
    const user = app.state.users.find((u) => u.id === log.userId);
    const resource = app.state.resources.find((r) => r.id === log.resourceId);
    return `
      <tr>
        <td>${user?.name || "-"}</td>
        <td>${resource?.name || "-"}</td>
        <td>${log.source}</td>
        <td><span class="status ${statusClass(log.result)}">${log.result}</span></td>
        <td>${fmtDate(log.createdAt)}</td>
      </tr>
    `;
  }).join("");
  return `
    <div class="page-head">
      <div>
        <h2>运营分析</h2>
        <p>查看访问日志、热门报表和异常访问，为资源治理提供依据。</p>
      </div>
    </div>
    <div class="grid cols-2">
      <section class="card panel"><h3>热门报表 Top 10</h3>${renderBars(Object.fromEntries(hot.map((item) => [item.resource.name, item.count])))}</section>
      <section class="card panel"><h3>异常访问</h3>${renderSimpleList(app.state.accessLogs.filter((log) => log.result !== "成功").slice(0, 8).map((log) => [log.result, `${app.state.resources.find((r) => r.id === log.resourceId)?.name || "-"} · ${fmtDate(log.createdAt)}`])) || emptyState("暂无异常访问")}</section>
    </div>
    <div class="table-wrap" style="margin-top:16px">
      <table><thead><tr><th>用户</th><th>报表</th><th>入口</th><th>结果</th><th>时间</th></tr></thead><tbody>${rows}</tbody></table>
    </div>
  `;
}

function renderPortal() {
  const navs = visibleNavs();
  if (!navs.length) return emptyState("当前用户没有任何导航权限，请联系管理员授权。");
  if (!navs.some((nav) => nav.id === app.activeNavId)) app.activeNavId = navs[0].id;
  const activeNav = navs.find((nav) => nav.id === app.activeNavId);
  return `
    <div class="nav-tabs">
      ${navs.map((nav) => `<button data-portal-nav="${nav.id}" class="${nav.id === app.activeNavId ? "active" : ""}">${nav.icon} ${escapeHtml(nav.name)}</button>`).join("")}
    </div>
    <div class="portal-layout">
      <aside class="portal-aside card panel">
        <h3>${escapeHtml(activeNav?.name || "门户")}菜单</h3>
        ${renderMenuTree()}
      </aside>
      <section>
        ${app.portalView === "report" && app.activeReportId ? renderReportView(app.activeReportId) : renderPortalHome()}
      </section>
    </div>
  `;
}

function renderPortalHome() {
  const results = app.searchKeyword ? searchResources(app.searchKeyword) : [];
  const resources = visibleResources();
  const favoriteResources = app.state.favorites
    .filter((fav) => fav.userId === currentUser().id && fav.status === "有效")
    .map((fav) => app.state.resources.find((resource) => resource.id === fav.resourceId))
    .filter((resource) => canAccessResource(resource));
  const recent = recentResources();
  const frequent = frequentResources();
  const hot = hotResources().map((item) => item.resource).filter((resource) => canAccessResource(resource));
  const latest = [...resources].sort((a, b) => new Date(b.publishedAt || b.updatedAt) - new Date(a.publishedAt || a.updatedAt)).slice(0, 6);
  return `
    <section class="portal-search">
      <h2>找到可信、可访问、可复用的报表</h2>
      <form class="search-box" data-portal-search>
        <input name="keyword" placeholder="搜索报表名称、标签、业务线或菜单" value="${escapeHtml(app.searchKeyword)}" />
        <button class="btn primary">搜索</button>
      </form>
      <p>推荐词：${app.state.settings.searchWords.map((word) => `<button class="btn ghost" data-search-word="${escapeHtml(word)}">${escapeHtml(word)}</button>`).join(" ")}</p>
    </section>
    ${app.searchKeyword ? renderSearchSection(results) : ""}
    ${!resources.length ? emptyState("当前用户没有可访问报表，请联系管理员授权。") : `
      <div class="grid cols-3">
        ${renderRecommendationCards()}
      </div>
      <div class="grid cols-2" style="margin-top:16px">
        ${renderResourceSection("我的收藏", favoriteResources, "收藏夹里暂时没有可展示报表。")}
        ${renderResourceSection("最近访问", recent, "成功访问报表后会出现在这里。")}
      </div>
      <div class="grid cols-2" style="margin-top:16px">
        ${renderResourceSection("常用报表", frequent, "最近 30 天访问次数较高的报表会出现在这里。")}
        ${renderResourceSection("热门报表", hot, "最近 7 天暂无热门访问数据。")}
      </div>
      <div class="grid cols-2" style="margin-top:16px">
        ${renderResourceSection("最新报表", latest, "暂无最新报表。")}
        ${renderPortalGroups()}
      </div>
    `}
  `;
}

function renderSearchSection(results) {
  return `
    <section class="card panel" style="margin-bottom:16px">
      <h3>搜索结果：${escapeHtml(app.searchKeyword)}</h3>
      ${results.length ? `<div class="grid cols-3">${results.map((r) => resourceCard(r, "搜索")).join("")}</div>` : emptyState("未找到相关报表，可尝试推荐搜索词或联系管理员。")}
    </section>
  `;
}

function renderRecommendationCards() {
  const now = Date.now();
  const recs = app.state.recommendations
    .filter((rec) => rec.status === "启用")
    .filter((rec) => (!rec.startAt || new Date(rec.startAt).getTime() <= now) && (!rec.endAt || new Date(rec.endAt).getTime() >= now))
    .map((rec) => ({ rec, resource: app.state.resources.find((r) => r.id === rec.resourceId) }))
    .filter(({ resource }) => canAccessResource(resource))
    .sort((a, b) => a.rec.sort - b.rec.sort)
    .slice(0, 3);
  if (!recs.length) return `<section class="card panel">${emptyState("暂无推荐位内容。")}</section>`;
  return recs.map(({ rec, resource }) => `
    <section class="card resource-card">
      <div class="resource-visual"></div>
      <div>
        <h4>${escapeHtml(rec.title)}</h4>
        <p>${escapeHtml(rec.summary || resource.description)}</p>
      </div>
      <div class="card-actions">
        <button class="btn primary" data-open-report="${resource.id}" data-source="首页推荐">打开</button>
        <button class="btn" data-toggle-fav="${resource.id}">${isFavorite(resource.id) ? "取消收藏" : "收藏"}</button>
      </div>
    </section>
  `).join("");
}

function renderResourceSection(title, resources, emptyText) {
  return `
    <section class="card panel">
      <h3>${title}</h3>
      ${resources.length ? `<div class="grid">${resources.slice(0, 4).map((r) => compactResource(r, title)).join("")}</div>` : emptyState(emptyText)}
    </section>
  `;
}

function renderPortalGroups() {
  const userRoles = activeRoles().map((role) => role.id);
  const perms = permissionSet();
  const groups = app.state.groups
    .filter((g) => g.status === "启用" && (!g.navId || g.navId === app.activeNavId))
    .filter((g) => perms.groupIds.has(g.id))
    .filter((g) => !g.visibleRoleIds.length || g.visibleRoleIds.some((roleId) => userRoles.includes(roleId)))
    .sort((a, b) => a.sort - b.sort);
  if (!groups.length) return `<section class="card panel"><h3>业务分组</h3>${emptyState("暂无可见业务分组。")}</section>`;
  return groups.map((group) => {
    const resources = group.resourceIds.map((id) => app.state.resources.find((r) => r.id === id)).filter((r) => canAccessResource(r)).slice(0, group.limit);
    return `
      <section class="card panel">
        <h3>${escapeHtml(group.name)}</h3>
        ${resources.length ? `<div class="grid">${resources.map((r) => compactResource(r, "业务分组")).join("")}</div>` : emptyState("该分组暂无可展示内容。")}
      </section>
    `;
  }).join("");
}

function compactResource(resource, source) {
  return `
    <div class="resource-card" style="min-height:auto">
      <div>
        <h4>${escapeHtml(resource.name)}</h4>
        <p>${escapeHtml(resource.businessLine)} · ${escapeHtml(resource.platform)} · ${escapeHtml(resource.description)}</p>
      </div>
      <div class="card-actions">
        <button class="btn primary" data-open-report="${resource.id}" data-source="${escapeHtml(source)}">打开</button>
        <button class="btn" data-toggle-fav="${resource.id}">${isFavorite(resource.id) ? "取消收藏" : "收藏"}</button>
      </div>
    </div>
  `;
}

function resourceCard(resource, source) {
  return `
    <article class="card resource-card">
      <div class="resource-visual"></div>
      <div>
        <h4>${escapeHtml(resource.name)}</h4>
        <p>${escapeHtml(resource.description)}</p>
      </div>
      <div>${resource.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join(" ")}</div>
      <div class="card-actions">
        <button class="btn primary" data-open-report="${resource.id}" data-source="${escapeHtml(source)}">打开</button>
        <button class="btn" data-toggle-fav="${resource.id}">${isFavorite(resource.id) ? "取消收藏" : "收藏"}</button>
      </div>
    </article>
  `;
}

function renderMenuTree() {
  const menus = visibleMenus();
  const roots = menus.filter((m) => !m.parentId);
  if (!roots.length) return emptyState("当前导航下没有可见菜单。");
  const draw = (menu) => {
    const children = menus.filter((m) => m.parentId === menu.id);
    return `
      <div class="tree-node">
        <button class="tree-btn ${app.activeReportId === menu.resourceId ? "active" : ""}" data-menu-open="${menu.id}">
          <span>${children.length ? "▸" : "•"}</span><span>${escapeHtml(menu.name)}</span>
        </button>
        ${children.length ? `<div class="tree-children">${children.map(draw).join("")}</div>` : ""}
      </div>
    `;
  };
  return `<div class="menu-tree">${roots.map(draw).join("")}</div>`;
}

function renderReportView(resourceId) {
  const resource = app.state.resources.find((r) => r.id === resourceId);
  if (!resource) return emptyState("报表不存在。");
  if (resource.publishStatus === "停用") return reportException("该报表已停用", "请返回首页或联系负责人。");
  if (resource.publishStatus !== "已发布") return reportException("该报表暂不可访问", "草稿资源不会对门户用户开放。");
  if (!canAccessResource(resource)) return reportException("暂无权限访问该报表", "请申请权限或联系管理员。");
  if (!isUrlLike(resource.url)) return reportException("报表配置异常", "URL 不合法，请联系管理员处理。");
  const fav = isFavorite(resource.id);
  return `
    <section class="report-view">
      <div class="page-head">
        <div>
          <h2>${escapeHtml(resource.name)}</h2>
          <p>${escapeHtml(resource.businessLine)} · ${escapeHtml(resource.platform)} · 更新于 ${fmtDate(resource.updatedAt)}</p>
        </div>
        <div class="toolbar">
          <button class="btn" data-copy-share="${resource.id}">复制站内链接</button>
          <button class="btn" data-toggle-fav="${resource.id}">${fav ? "取消收藏" : "收藏"}</button>
          <button class="btn" data-portal-home>返回首页</button>
        </div>
      </div>
      ${renderReportContent(resource)}
    </section>
  `;
}

function renderReportContent(resource) {
  const url = publicUrl(resource);
  if (resource.openType === "新窗口") {
    return `
      <section class="card panel">
        <h3>新窗口打开</h3>
        <p class="muted">该报表配置为新窗口打开，适用于不支持 iframe 或需要完整第三方体验的报表。</p>
        <button class="btn primary" data-open-real-url="${resource.id}">打开第三方报表</button>
      </section>
    `;
  }
  if (resource.openType === "当前页") {
    return `
      <section class="card panel">
        <h3>当前页跳转</h3>
        <p class="muted">该报表配置为当前页跳转。为了保留门户上下文，MVP 先提供显式跳转入口。</p>
        <button class="btn primary" data-open-real-url="${resource.id}">继续访问</button>
      </section>
    `;
  }
  return `
    <div class="report-frame" data-frame-wrap>
      <iframe src="${escapeHtml(url)}" title="${escapeHtml(resource.name)}" loading="lazy"></iframe>
      <div class="frame-state" data-frame-loading>
        <div>
          <h3>正在加载报表</h3>
          <p class="muted">若第三方拒绝嵌入或加载超时，可使用新窗口打开。</p>
          <button class="btn" data-open-real-url="${resource.id}">新窗口打开</button>
        </div>
      </div>
    </div>
  `;
}

function reportException(title, text) {
  return `<section class="card panel">${emptyState(`<strong>${title}</strong><br>${text}`)}<button class="btn" data-portal-home>返回首页</button></section>`;
}

function recentResources() {
  const seen = new Set();
  return app.state.accessLogs
    .filter((log) => log.userId === currentUser().id && log.result === "成功")
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((log) => app.state.resources.find((r) => r.id === log.resourceId))
    .filter((resource) => {
      if (!canAccessResource(resource) || seen.has(resource.id)) return false;
      seen.add(resource.id);
      return true;
    })
    .slice(0, 10);
}

function frequentResources() {
  const min = Date.now() - 30 * 86400000;
  const map = new Map();
  app.state.accessLogs
    .filter((log) => log.userId === currentUser().id && log.result === "成功" && new Date(log.createdAt).getTime() >= min)
    .forEach((log) => {
      const item = map.get(log.resourceId) || { count: 0, last: 0 };
      item.count += 1;
      item.last = Math.max(item.last, new Date(log.createdAt).getTime());
      map.set(log.resourceId, item);
    });
  return [...map.entries()]
    .map(([resourceId, meta]) => ({ resource: app.state.resources.find((r) => r.id === resourceId), ...meta }))
    .filter((item) => canAccessResource(item.resource) && item.resource.countHot)
    .sort((a, b) => b.count - a.count || b.last - a.last)
    .map((item) => item.resource)
    .slice(0, 10);
}

function hotResources() {
  const min = Date.now() - 7 * 86400000;
  const map = new Map();
  app.state.accessLogs
    .filter((log) => log.result === "成功" && new Date(log.createdAt).getTime() >= min)
    .forEach((log) => {
      const item = map.get(log.resourceId) || { count: 0, users: new Set(), last: 0 };
      item.count += 1;
      item.users.add(log.userId);
      item.last = Math.max(item.last, new Date(log.createdAt).getTime());
      map.set(log.resourceId, item);
    });
  return [...map.entries()]
    .map(([resourceId, meta]) => ({ resource: app.state.resources.find((r) => r.id === resourceId), count: meta.count, users: meta.users.size, last: meta.last }))
    .filter((item) => item.resource?.publishStatus === "已发布" && item.resource.countHot)
    .sort((a, b) => b.count - a.count || b.users - a.users || b.last - a.last)
    .slice(0, 10);
}

function groupCount(items, field) {
  return items.reduce((acc, item) => {
    acc[item[field]] = (acc[item[field]] || 0) + 1;
    return acc;
  }, {});
}

function renderBars(map) {
  const entries = Object.entries(map);
  if (!entries.length) return emptyState("暂无数据");
  const max = Math.max(...entries.map(([, value]) => value), 1);
  return `<div class="chart-row">${entries.map(([label, value]) => `
    <div class="bar">
      <span>${escapeHtml(label)}</span>
      <div class="bar-track"><div class="bar-fill" style="--w:${Math.max(8, (value / max) * 100)}%"></div></div>
      <strong>${value}</strong>
    </div>
  `).join("")}</div>`;
}

function renderSimpleList(items) {
  if (!items.length) return "";
  return `<div class="grid">${items.map(([title, meta]) => `<div><strong>${escapeHtml(title)}</strong><br><span class="muted">${escapeHtml(meta)}</span></div>`).join("")}</div>`;
}

function emptyState(text) {
  return `<div class="empty">${text}</div>`;
}

function bindGlobalEvents() {
  document.querySelectorAll("[data-mode]").forEach((btn) => btn.addEventListener("click", () => {
    app.mode = btn.dataset.mode;
    if (app.mode === "portal") app.portalView = "home";
    render();
  }));
  document.querySelector("[data-user-select]")?.addEventListener("change", (event) => {
    app.currentUserId = event.target.value;
    app.activeReportId = null;
    app.portalView = "home";
    render();
  });
  document.querySelector("[data-reset]")?.addEventListener("click", resetState);
  document.querySelectorAll("[data-admin-tab]").forEach((btn) => btn.addEventListener("click", () => {
    app.adminTab = btn.dataset.adminTab;
    render();
  }));
  document.querySelectorAll("[data-portal-nav]").forEach((btn) => btn.addEventListener("click", () => {
    app.activeNavId = btn.dataset.portalNav;
    app.portalView = "home";
    app.activeReportId = null;
    render();
  }));
  document.querySelector("[data-portal-search]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    app.searchKeyword = new FormData(event.currentTarget).get("keyword").trim();
    app.portalView = "home";
    render();
  });
  document.querySelectorAll("[data-search-word]").forEach((btn) => btn.addEventListener("click", () => {
    app.searchKeyword = btn.dataset.searchWord;
    render();
  }));
  document.querySelectorAll("[data-open-report]").forEach((btn) => btn.addEventListener("click", () => openReport(btn.dataset.openReport, btn.dataset.source || "门户")));
  document.querySelectorAll("[data-menu-open]").forEach((btn) => btn.addEventListener("click", () => openMenu(btn.dataset.menuOpen)));
  document.querySelectorAll("[data-toggle-fav]").forEach((btn) => btn.addEventListener("click", () => toggleFavorite(btn.dataset.toggleFav)));
  document.querySelectorAll("[data-copy-share]").forEach((btn) => btn.addEventListener("click", () => copyShare(btn.dataset.copyShare)));
  document.querySelectorAll("[data-open-real-url]").forEach((btn) => btn.addEventListener("click", () => openRealUrl(btn.dataset.openRealUrl)));
  document.querySelector("[data-portal-home]")?.addEventListener("click", () => {
    app.portalView = "home";
    app.activeReportId = null;
    render();
  });
  bindAdminEvents();
  setupIframeTimeout();
}

function navigateFromHash() {
  const match = decodeURIComponent(location.hash || "").match(/^#report=([a-zA-Z0-9_,-]+)/);
  if (!match) return false;
  const resource = app.state.resources.find((item) => item.resourceCode === match[1]);
  app.mode = "portal";
  if (!resource) {
    app.portalView = "home";
    app.activeReportId = null;
    toast("分享链接中的报表不存在");
    render();
    return true;
  }
  openReport(resource.id, "分享链接");
  return true;
}

function bindAdminEvents() {
  document.querySelector("[data-new-resource]")?.addEventListener("click", () => openResourceModal());
  document.querySelectorAll("[data-edit-resource]").forEach((btn) => btn.addEventListener("click", () => openResourceModal(btn.dataset.editResource)));
  document.querySelectorAll("[data-preview-resource]").forEach((btn) => btn.addEventListener("click", () => previewResource(btn.dataset.previewResource)));
  document.querySelectorAll("[data-publish-resource]").forEach((btn) => btn.addEventListener("click", () => publishResource(btn.dataset.publishResource)));
  document.querySelectorAll("[data-disable-resource]").forEach((btn) => btn.addEventListener("click", () => disableResource(btn.dataset.disableResource)));
  document.querySelectorAll("[data-copy-resource]").forEach((btn) => btn.addEventListener("click", () => copyResource(btn.dataset.copyResource)));
  document.querySelectorAll("[data-delete-resource]").forEach((btn) => btn.addEventListener("click", () => deleteResource(btn.dataset.deleteResource)));
  document.querySelector("[data-new-menu]")?.addEventListener("click", () => openMenuModal());
  document.querySelectorAll("[data-edit-menu]").forEach((btn) => btn.addEventListener("click", () => openMenuModal(btn.dataset.editMenu)));
  document.querySelectorAll("[data-toggle-menu]").forEach((btn) => btn.addEventListener("click", () => toggleMenu(btn.dataset.toggleMenu)));
  document.querySelectorAll("[data-delete-menu]").forEach((btn) => btn.addEventListener("click", () => deleteMenu(btn.dataset.deleteMenu)));
  document.querySelector("[data-search-words-form]")?.addEventListener("submit", saveSearchWords);
  document.querySelector("[data-timeout-form]")?.addEventListener("submit", saveTimeout);
  document.querySelector("[data-new-group]")?.addEventListener("click", () => openGroupModal());
  document.querySelectorAll("[data-edit-group]").forEach((btn) => btn.addEventListener("click", () => openGroupModal(btn.dataset.editGroup)));
  document.querySelector("[data-new-recommendation]")?.addEventListener("click", () => openRecommendationModal());
  document.querySelectorAll("[data-edit-recommendation]").forEach((btn) => btn.addEventListener("click", () => openRecommendationModal(btn.dataset.editRecommendation)));
  document.querySelector("[data-new-role]")?.addEventListener("click", () => openRoleModal());
  document.querySelectorAll("[data-edit-role]").forEach((btn) => btn.addEventListener("click", () => openRoleModal(btn.dataset.editRole)));
}

function openReport(resourceId, source) {
  const resource = app.state.resources.find((r) => r.id === resourceId);
  if (!resource) return;
  let result = "成功";
  if (resource.publishStatus === "停用") result = "已停用";
  else if (resource.publishStatus !== "已发布") result = "未发布";
  else if (!canAccessResource(resource)) result = "无权限";
  else if (!isUrlLike(resource.url)) result = "配置异常";
  recordAccess(resource, source, result);
  app.activeReportId = resourceId;
  app.portalView = "report";
  render();
}

function openMenu(menuId) {
  const menu = app.state.menus.find((m) => m.id === menuId);
  if (!menu) return;
  if (menu.type === "目录") return toast("目录菜单用于展开聚合，已保持在当前视图。");
  if (menu.type === "外链" && menu.externalUrl) return window.open(menu.externalUrl, "_blank", "noopener");
  if (menu.resourceId) return openReport(menu.resourceId, "菜单");
  toast("菜单没有绑定有效目标");
}

function toggleFavorite(resourceId) {
  const resource = app.state.resources.find((r) => r.id === resourceId);
  if (!resource?.favoritable || !canAccessResource(resource)) return toast("当前报表不可收藏");
  const fav = app.state.favorites.find((item) => item.userId === currentUser().id && item.resourceId === resourceId);
  if (fav) {
    fav.status = fav.status === "有效" ? "取消" : "有效";
  } else {
    app.state.favorites.push({ id: uid("fav"), userId: currentUser().id, resourceId, source: app.portalView === "report" ? "报表页" : "首页卡片", status: "有效", createdAt: new Date().toISOString() });
  }
  saveState();
  render();
  toast(isFavorite(resourceId) ? "已收藏" : "已取消收藏");
}

async function copyShare(resourceId) {
  const resource = app.state.resources.find((r) => r.id === resourceId);
  if (!canAccessResource(resource)) return toast("无权限复制该报表链接");
  const link = `${location.origin}${location.pathname}#report=${resource.resourceCode}`;
  try {
    await navigator.clipboard.writeText(link);
    toast("已复制站内分享链接");
  } catch {
    toast(link);
  }
}

function openRealUrl(resourceId) {
  const resource = app.state.resources.find((r) => r.id === resourceId);
  if (!canAccessResource(resource) || !isUrlLike(resource.url)) return toast("无法打开报表");
  window.open(publicUrl(resource), "_blank", "noopener");
}

function setupIframeTimeout() {
  const loading = document.querySelector("[data-frame-loading]");
  if (!loading) return;
  setTimeout(() => {
    if (document.body.contains(loading)) {
      loading.querySelector("h3").textContent = "报表加载超时";
      loading.querySelector("p").textContent = "第三方页面可能拒绝嵌入，建议重试或新窗口打开。";
    }
  }, app.state.settings.iframeTimeoutSeconds * 1000);
  document.querySelector(".report-frame iframe")?.addEventListener("load", () => {
    loading.remove();
  });
}

function openModal(title, bodyHtml, onSubmit) {
  const tpl = document.getElementById("modal-template").content.cloneNode(true);
  tpl.querySelector("[data-modal-title]").textContent = title;
  tpl.querySelector("[data-modal-body]").innerHTML = bodyHtml;
  const node = tpl.querySelector(".modal-backdrop");
  node.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", () => node.remove()));
  node.addEventListener("click", (event) => {
    if (event.target === node) node.remove();
  });
  const form = node.querySelector("form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      onSubmit(new FormData(form), node);
    });
  }
  document.body.appendChild(node);
}

function openResourceModal(resourceId) {
  const r = app.state.resources.find((item) => item.id === resourceId) || {};
  openModal(resourceId ? "编辑报表资源" : "新增报表资源", `
    <form class="form-grid">
      ${input("name", "资源名称", r.name, true)}
      ${input("resourceCode", "资源编码", r.resourceCode, true, resourceId ? "readonly" : "")}
      ${select("platform", "来源平台", enums.resourcePlatforms, r.platform || "其他")}
      ${select("businessLine", "归属业务线", enums.businessLines, r.businessLine || "电商")}
      ${input("owner", "负责人", r.owner || currentUser().name, true)}
      ${select("publishStatus", "发布状态", enums.publishStatus, r.publishStatus || "草稿")}
      ${select("openType", "打开方式", enums.openTypes, r.openType || "iframe")}
      ${select("embedType", "嵌入方式", enums.embedTypes, r.embedType || "直接 URL")}
      ${input("url", "访问地址 URL", r.url, true, "", "full")}
      ${input("tags", "标签（逗号分隔）", (r.tags || []).join(","))}
      ${input("fixedParams", "固定参数", r.fixedParams)}
      ${input("dynamicParams", "动态参数映射", r.dynamicParams)}
      ${textarea("description", "资源描述", r.description, "full")}
      <div class="form-field"><label><input type="checkbox" name="searchable" ${r.searchable !== false ? "checked" : ""}> 允许搜索</label></div>
      <div class="form-field"><label><input type="checkbox" name="favoritable" ${r.favoritable !== false ? "checked" : ""}> 允许收藏</label></div>
      <div class="form-field"><label><input type="checkbox" name="countHot" ${r.countHot !== false ? "checked" : ""}> 参与热门统计</label></div>
      <div class="form-actions"><button class="btn" type="button" data-close-modal>取消</button><button class="btn primary">保存</button></div>
    </form>
  `, (data, modal) => {
    const resource = resourceId ? app.state.resources.find((item) => item.id === resourceId) : { id: uid("r"), createdAt: new Date().toISOString(), publishedAt: "" };
    const code = data.get("resourceCode").trim();
    if (!data.get("name").trim() || !code || !data.get("url").trim()) return toast("请填写必填项");
    if (!resourceId && app.state.resources.some((item) => item.resourceCode === code)) return toast("资源编码已存在");
    if (data.get("publishStatus") === "已发布" && !isUrlLike(data.get("url").trim())) return toast("URL 不合法，不能发布");
    Object.assign(resource, {
      name: data.get("name").trim(),
      resourceCode: code,
      platform: data.get("platform"),
      businessLine: data.get("businessLine"),
      owner: data.get("owner").trim(),
      publishStatus: data.get("publishStatus"),
      openType: data.get("openType"),
      embedType: data.get("embedType"),
      url: data.get("url").trim(),
      tags: data.get("tags").split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
      fixedParams: data.get("fixedParams").trim(),
      dynamicParams: data.get("dynamicParams").trim(),
      description: data.get("description").trim(),
      searchable: data.has("searchable"),
      favoritable: data.has("favoritable"),
      countHot: data.has("countHot"),
      sort: resource.sort || app.state.resources.length * 10 + 10,
      updatedAt: new Date().toISOString()
    });
    if (resource.publishStatus === "已发布" && !resource.publishedAt) resource.publishedAt = new Date().toISOString();
    if (!resourceId) app.state.resources.push(resource);
    audit(resourceId ? "编辑报表" : "新建报表", "报表资源", resource.name);
    saveState();
    modal.remove();
    render();
  });
}

function publishResource(id) {
  const resource = app.state.resources.find((r) => r.id === id);
  if (!isUrlLike(resource.url)) return toast("URL 不合法，不能发布");
  resource.publishStatus = "已发布";
  resource.publishedAt = new Date().toISOString();
  resource.updatedAt = new Date().toISOString();
  audit("发布报表", "报表资源", resource.name);
  saveState();
  render();
}

function disableResource(id) {
  const resource = app.state.resources.find((r) => r.id === id);
  if (!confirm(`确认停用「${resource.name}」？门户搜索、首页和直达访问将立即失效。`)) return;
  resource.publishStatus = "停用";
  resource.updatedAt = new Date().toISOString();
  audit("停用报表", "报表资源", resource.name);
  saveState();
  render();
}

function copyResource(id) {
  const source = app.state.resources.find((r) => r.id === id);
  const clone = { ...source, id: uid("r"), name: `${source.name} 副本`, resourceCode: `${source.resourceCode}_copy_${Date.now().toString(36).slice(-3)}`, publishStatus: "草稿", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), publishedAt: "" };
  app.state.resources.push(clone);
  audit("复制报表", "报表资源", clone.name);
  saveState();
  render();
}

function deleteResource(id) {
  const resource = app.state.resources.find((r) => r.id === id);
  const refs = referenceLocations(id);
  if (refs) return toast("资源存在引用，不能删除");
  if (!confirm(`确认删除「${resource.name}」？`)) return;
  app.state.resources = app.state.resources.filter((r) => r.id !== id);
  audit("删除报表", "报表资源", resource.name);
  saveState();
  render();
}

function previewResource(id) {
  const resource = app.state.resources.find((r) => r.id === id);
  openModal("报表预览", renderReportContent(resource), () => {});
  setupIframeTimeout();
}

function openMenuModal(menuId) {
  const m = app.state.menus.find((item) => item.id === menuId) || {};
  const parentOptions = app.state.menus.filter((item) => item.id !== menuId && menuLevel(item) < 3);
  openModal(menuId ? "编辑菜单" : "新增菜单", `
    <form class="form-grid">
      ${input("name", "菜单名称", m.name, true)}
      ${input("menuCode", "菜单编码", m.menuCode, true)}
      ${select("navId", "所属导航", app.state.navs.map((n) => [n.id, n.name]), m.navId || app.activeNavId)}
      ${select("parentId", "父级菜单", [["", "无"]].concat(parentOptions.map((item) => [item.id, item.name])), m.parentId || "")}
      ${select("type", "菜单类型", enums.menuTypes, m.type || "目录")}
      ${select("resourceId", "绑定报表", [["", "无"]].concat(app.state.resources.filter((r) => r.publishStatus === "已发布").map((r) => [r.id, r.name])), m.resourceId || "")}
      ${input("externalUrl", "外链 URL", m.externalUrl)}
      ${select("businessLine", "归属业务线", enums.businessLines, m.businessLine || "电商")}
      ${input("owner", "负责人", m.owner || currentUser().name)}
      ${input("sort", "排序值", m.sort || 100, true)}
      ${select("status", "状态", ["启用", "停用"], m.status || "启用")}
      ${textarea("description", "描述", m.description, "full")}
      <div class="form-field"><label><input type="checkbox" name="showInMenu" ${m.showInMenu !== false ? "checked" : ""}> 左侧展示</label></div>
      <div class="form-field"><label><input type="checkbox" name="searchable" ${m.searchable !== false ? "checked" : ""}> 允许搜索命中</label></div>
      <div class="form-field"><label><input type="checkbox" name="showInHome" ${m.showInHome !== false ? "checked" : ""}> 首页分组展示</label></div>
      <div class="form-actions"><button class="btn" type="button" data-close-modal>取消</button><button class="btn primary">保存</button></div>
    </form>
  `, (data, modal) => {
    const parentId = data.get("parentId") || null;
    const parent = app.state.menus.find((item) => item.id === parentId);
    if (parent && menuLevel(parent) >= 3) return toast("MVP 仅支持三级菜单");
    if (data.get("type") === "报表页" && !data.get("resourceId")) return toast("报表页菜单必须绑定已发布报表");
    if (data.get("type") === "外链" && !data.get("resourceId") && !isUrlLike(data.get("externalUrl"))) return toast("外链菜单必须配置合法 URL 或绑定资源");
    const menu = menuId ? app.state.menus.find((item) => item.id === menuId) : { id: uid("m") };
    Object.assign(menu, {
      name: data.get("name").trim(),
      menuCode: data.get("menuCode").trim(),
      navId: data.get("navId"),
      parentId,
      type: data.get("type"),
      resourceId: data.get("resourceId"),
      externalUrl: data.get("externalUrl").trim(),
      businessLine: data.get("businessLine"),
      owner: data.get("owner").trim(),
      sort: Number(data.get("sort")) || 100,
      status: data.get("status"),
      description: data.get("description").trim(),
      showInMenu: data.has("showInMenu"),
      searchable: data.has("searchable"),
      showInHome: data.has("showInHome")
    });
    if (!menuId) app.state.menus.push(menu);
    audit(menuId ? "编辑菜单" : "新建菜单", "菜单", menu.name);
    saveState();
    modal.remove();
    render();
  });
}

function toggleMenu(id) {
  const menu = app.state.menus.find((m) => m.id === id);
  if (menu.status === "启用" && !confirm(`确认停用「${menu.name}」？其子菜单在门户端会一并隐藏。`)) return;
  menu.status = menu.status === "启用" ? "停用" : "启用";
  audit(menu.status === "启用" ? "启用菜单" : "停用菜单", "菜单", menu.name);
  saveState();
  render();
}

function deleteMenu(id) {
  const menu = app.state.menus.find((m) => m.id === id);
  if (app.state.menus.some((m) => m.parentId === id)) return toast("存在子菜单，不能直接删除");
  if (!confirm(`确认删除「${menu.name}」？`)) return;
  app.state.menus = app.state.menus.filter((m) => m.id !== id);
  audit("删除菜单", "菜单", menu.name);
  saveState();
  render();
}

function saveSearchWords(event) {
  event.preventDefault();
  const words = new FormData(event.currentTarget).get("words").split(/[,，]/).map((word) => word.trim()).filter(Boolean);
  app.state.settings.searchWords = words;
  audit("保存搜索推荐词", "门户配置", "搜索推荐词");
  saveState();
  render();
}

function saveTimeout(event) {
  event.preventDefault();
  app.state.settings.iframeTimeoutSeconds = Number(new FormData(event.currentTarget).get("timeout")) || 15;
  audit("保存 iframe 超时", "门户配置", `${app.state.settings.iframeTimeoutSeconds} 秒`);
  saveState();
  render();
}

function openGroupModal(groupId) {
  const g = app.state.groups.find((item) => item.id === groupId) || {};
  openModal(groupId ? "编辑首页分组" : "新增首页分组", `
    <form class="form-grid">
      ${input("name", "分组名称", g.name, true)}
      ${input("groupCode", "分组编码", g.groupCode, true)}
      ${select("type", "分组类型", enums.moduleTypes, g.type || "业务分组")}
      ${select("navId", "适用导航", [["", "全局"]].concat(app.state.navs.map((n) => [n.id, n.name])), g.navId || "")}
      ${input("sort", "排序值", g.sort || 100, true)}
      ${input("limit", "展示数量", g.limit || 8, true)}
      ${select("status", "状态", ["启用", "停用"], g.status || "启用")}
      <div class="form-field full"><label>展示资源</label>${checkGrid("resourceIds", app.state.resources.filter((r) => r.publishStatus === "已发布"), g.resourceIds || [])}</div>
      <div class="form-actions"><button class="btn" type="button" data-close-modal>取消</button><button class="btn primary">保存</button></div>
    </form>
  `, (data, modal) => {
    const group = groupId ? app.state.groups.find((item) => item.id === groupId) : { id: uid("g"), visibleRoleIds: [] };
    Object.assign(group, {
      name: data.get("name").trim(),
      groupCode: data.get("groupCode").trim(),
      type: data.get("type"),
      navId: data.get("navId"),
      sort: Number(data.get("sort")) || 100,
      limit: Number(data.get("limit")) || 8,
      status: data.get("status"),
      resourceIds: data.getAll("resourceIds")
    });
    if (!groupId) app.state.groups.push(group);
    audit(groupId ? "编辑首页分组" : "新增首页分组", "门户分组", group.name);
    saveState();
    modal.remove();
    render();
  });
}

function openRecommendationModal(recId) {
  const rec = app.state.recommendations.find((item) => item.id === recId) || {};
  openModal(recId ? "编辑推荐位" : "新增推荐位", `
    <form class="form-grid">
      ${input("title", "推荐标题", rec.title, true)}
      ${select("resourceId", "推荐资源", app.state.resources.filter((r) => r.publishStatus === "已发布").map((r) => [r.id, r.name]), rec.resourceId || "")}
      ${input("position", "展示位置", rec.position || "首页首屏", true)}
      ${input("sort", "排序值", rec.sort || 100, true)}
      ${input("startAt", "生效时间", rec.startAt, false, "", "", "datetime-local")}
      ${input("endAt", "失效时间", rec.endAt, false, "", "", "datetime-local")}
      ${select("status", "状态", ["启用", "停用"], rec.status || "启用")}
      ${textarea("summary", "推荐语", rec.summary, "full")}
      <div class="form-actions"><button class="btn" type="button" data-close-modal>取消</button><button class="btn primary">保存</button></div>
    </form>
  `, (data, modal) => {
    const recommendation = recId ? app.state.recommendations.find((item) => item.id === recId) : { id: uid("rec") };
    Object.assign(recommendation, {
      title: data.get("title").trim(),
      resourceId: data.get("resourceId"),
      position: data.get("position").trim(),
      sort: Number(data.get("sort")) || 100,
      startAt: data.get("startAt"),
      endAt: data.get("endAt"),
      status: data.get("status"),
      summary: data.get("summary").trim()
    });
    if (!recId) app.state.recommendations.push(recommendation);
    audit(recId ? "编辑推荐位" : "新增推荐位", "推荐位", recommendation.title);
    saveState();
    modal.remove();
    render();
  });
}

function openRoleModal(roleId) {
  const role = app.state.roles.find((item) => item.id === roleId) || { permissions: { ops: [], navIds: [], menuIds: [], resourceIds: [], groupIds: [] } };
  openModal(roleId ? "编辑角色授权" : "新增角色", `
    <form class="form-grid">
      ${input("name", "角色名称", role.name, true)}
      ${input("roleCode", "角色编码", role.roleCode, true)}
      ${select("status", "状态", ["启用", "停用"], role.status || "启用")}
      ${textarea("description", "描述", role.description, "full")}
      <div class="form-field full"><label>操作权限</label>${checkGrid("ops", [
        ["admin:view", "查看后台"], ["nav:manage", "管理导航"], ["menu:manage", "管理菜单"], ["resource:manage", "管理报表"], ["resource:publish", "发布停用报表"], ["portal:manage", "管理门户"], ["role:manage", "管理权限"], ["analytics:view", "查看运营分析"]
      ], role.permissions.ops)}</div>
      <div class="form-field full"><label>授权导航</label>${checkGrid("navIds", app.state.navs, role.permissions.navIds)}</div>
      <div class="form-field full"><label>授权菜单</label>${checkGrid("menuIds", app.state.menus, role.permissions.menuIds)}</div>
      <div class="form-field full"><label>授权报表</label>${checkGrid("resourceIds", app.state.resources, role.permissions.resourceIds)}</div>
      <div class="form-field full"><label>授权门户分组</label>${checkGrid("groupIds", app.state.groups, role.permissions.groupIds)}</div>
      <div class="form-actions"><button class="btn" type="button" data-close-modal>取消</button><button class="btn primary">保存</button></div>
    </form>
  `, (data, modal) => {
    const item = roleId ? app.state.roles.find((r) => r.id === roleId) : { id: uid("role"), permissions: {} };
    const nextRole = {
      ...item,
      name: data.get("name").trim(),
      roleCode: data.get("roleCode").trim(),
      status: data.get("status"),
      description: data.get("description").trim(),
      permissions: {
        ops: data.getAll("ops"),
        navIds: data.getAll("navIds"),
        menuIds: data.getAll("menuIds"),
        resourceIds: data.getAll("resourceIds"),
        groupIds: data.getAll("groupIds")
      }
    };
    if (!hasEffectiveRoleManager(nextRole)) return toast("至少保留一个有效平台管理员，避免系统无人可管");
    Object.assign(item, nextRole);
    if (!roleId) app.state.roles.push(item);
    audit(roleId ? "编辑角色授权" : "新增角色", "角色", item.name);
    saveState();
    modal.remove();
    render();
  });
}

function hasEffectiveRoleManager(nextRole) {
  const roles = app.state.roles.map((role) => role.id === nextRole.id ? nextRole : role);
  if (!roles.some((role) => role.id === nextRole.id)) roles.push(nextRole);
  return app.state.users.some((user) => {
    if (user.status !== "启用") return false;
    return user.roleIds.some((roleId) => {
      const role = roles.find((item) => item.id === roleId);
      return role?.status === "启用" && role.permissions.ops.includes("role:manage");
    });
  });
}

function input(name, label, value = "", required = false, attrs = "", cls = "", type = "text") {
  return `<div class="form-field ${cls}"><label>${label}</label><input class="input" type="${type}" name="${name}" value="${escapeHtml(value || "")}" ${required ? "required" : ""} ${attrs}></div>`;
}

function textarea(name, label, value = "", cls = "") {
  return `<div class="form-field ${cls}"><label>${label}</label><textarea class="textarea" name="${name}">${escapeHtml(value || "")}</textarea></div>`;
}

function select(name, label, options, value = "") {
  const normalized = options.map((option) => Array.isArray(option) ? option : [option, option]);
  return `<div class="form-field"><label>${label}</label><select class="select" name="${name}">${normalized.map(([val, text]) => `<option value="${escapeHtml(val)}" ${String(val) === String(value) ? "selected" : ""}>${escapeHtml(text)}</option>`).join("")}</select></div>`;
}

function checkGrid(name, items, selected = []) {
  const normalized = items.map((item) => Array.isArray(item) ? item : [item.id, item.name]);
  return `<div class="check-grid">${normalized.map(([id, label]) => `<label><input type="checkbox" name="${name}" value="${escapeHtml(id)}" ${selected.includes(id) ? "checked" : ""}> ${escapeHtml(label)}</label>`).join("")}</div>`;
}

window.addEventListener("hashchange", navigateFromHash);
if (!navigateFromHash()) render();
