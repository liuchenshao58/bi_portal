const now = "2026-05-28 13:30:00";

export const seedData = {
  users: [
    { id: "u_admin", name: "平台管理员", user_code: "admin", status: "启用" },
    { id: "u_biz", name: "电商业务管理员", user_code: "biz_ecom", status: "启用" },
    { id: "u_ops", name: "运营用户", user_code: "ops", status: "启用" },
    { id: "u_viewer", name: "普通查看用户", user_code: "viewer", status: "启用" },
    { id: "u_empty", name: "无权限用户", user_code: "empty", status: "启用" }
  ],
  roles: [
    {
      id: "role_platform",
      name: "平台管理员",
      role_code: "platform_admin",
      description: "维护全局配置、权限、发布规则和审计。",
      status: "启用",
      ops: ["admin:view", "nav:manage", "menu:manage", "resource:manage", "resource:publish", "portal:manage", "role:manage", "analytics:view"],
      nav_ids: ["nav_dashboard", "nav_ecommerce", "nav_finance"],
      menu_ids: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade", "m_supply", "m_finance", "m_profit"],
      resource_ids: ["r_search_overview", "r_trade_monitor", "r_supply_health", "r_profit_report", "r_growth_funnel"],
      group_ids: ["g_ecom_core", "g_ops_hot"]
    },
    {
      id: "role_biz_ecom",
      name: "电商业务管理员",
      role_code: "ecommerce_manager",
      description: "管理电商业务线资源和菜单，并具备发布权限。",
      status: "启用",
      ops: ["admin:view", "menu:manage", "resource:manage", "resource:publish", "analytics:view"],
      nav_ids: ["nav_dashboard", "nav_ecommerce"],
      menu_ids: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade"],
      resource_ids: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"],
      group_ids: ["g_ecom_core", "g_ops_hot"]
    },
    {
      id: "role_ops",
      name: "运营用户",
      role_code: "portal_operator",
      description: "维护门户首页、推荐位和运营分析。",
      status: "启用",
      ops: ["admin:view", "portal:manage", "analytics:view"],
      nav_ids: ["nav_dashboard", "nav_ecommerce"],
      menu_ids: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade"],
      resource_ids: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"],
      group_ids: ["g_ecom_core", "g_ops_hot"]
    },
    {
      id: "role_ecom_viewer",
      name: "电商分析查看角色",
      role_code: "ecommerce_viewer",
      description: "可查看电商和增长相关报表。",
      status: "启用",
      ops: [],
      nav_ids: ["nav_dashboard", "nav_ecommerce"],
      menu_ids: ["m_dashboard", "m_ecom", "m_ecom_search", "m_ecom_trade"],
      resource_ids: ["r_search_overview", "r_trade_monitor", "r_growth_funnel"],
      group_ids: ["g_ecom_core", "g_ops_hot"]
    }
  ],
  user_roles: [
    { user_id: "u_admin", role_id: "role_platform" },
    { user_id: "u_biz", role_id: "role_biz_ecom" },
    { user_id: "u_ops", role_id: "role_ops" },
    { user_id: "u_viewer", role_id: "role_ecom_viewer" }
  ],
  navs: [
    { id: "nav_dashboard", name: "看板", nav_code: "dashboard", icon: "▦", sort: 10, status: "启用", is_default: 1, landing: "门户首页" },
    { id: "nav_ecommerce", name: "电商", nav_code: "ecommerce", icon: "◇", sort: 20, status: "启用", is_default: 0, landing: "门户首页" },
    { id: "nav_finance", name: "财务", nav_code: "finance", icon: "￥", sort: 30, status: "启用", is_default: 0, landing: "门户首页" }
  ],
  resources: [
    resource("r_search_overview", "搜索总览看板", "search_overview", "展示搜索流量、转化率、搜索词和无结果趋势。", "Quick BI", "https://example.com/reports/search-overview", "iframe", "直接 URL", "", "tenant=default", "userId -> uid", ["搜索", "转化", "电商"], "电商", "张三", "已发布", 10),
    resource("r_trade_monitor", "交易实时监控", "trade_monitor", "监控订单量、GMV、支付成功率和异常波动。", "DataV", "https://example.com/reports/trade-monitor", "新窗口", "SSO 透传", "sso-client: datav-prod", "", "roleCode -> role", ["交易", "实时", "GMV"], "电商", "李四", "已发布", 20),
    resource("r_supply_health", "履约健康度", "supply_health", "按区域和仓库追踪履约时效、积压和告警。", "FineBI", "https://example.com/reports/supply-health", "iframe", "拼接 token", "tokenName=access_token", "lang=zh-CN", "orgId -> org", ["供应链", "履约", "告警"], "供应链", "王五", "已发布", 30),
    resource("r_profit_report", "利润日报", "profit_report", "经营利润、费用和毛利趋势日报。", "观远", "https://example.com/reports/profit", "iframe", "直接 URL", "", "", "", ["财务", "利润"], "财务", "赵六", "已发布", 40),
    resource("r_growth_funnel", "增长漏斗诊断", "growth_funnel", "拉新、激活、留存和复购漏斗诊断。", "内部 H5", "https://example.com/reports/growth-funnel", "当前页", "直接 URL", "", "", "", ["增长", "漏斗"], "增长", "周七", "草稿", 50)
  ],
  menus: [
    menu("m_dashboard", "nav_dashboard", null, "核心看板", "dashboard_core", "目录", null, "", 10, "启用", "电商", "数据平台", "跨业务核心入口"),
    menu("m_ecom", "nav_ecommerce", null, "电商经营", "ecom_ops", "目录", null, "", 10, "启用", "电商", "张三", "电商业务域"),
    menu("m_ecom_search", "nav_ecommerce", "m_ecom", "搜索分析", "search_analysis", "报表页", "r_search_overview", "", 10, "启用", "电商", "张三", "搜索核心指标"),
    menu("m_ecom_trade", "nav_ecommerce", "m_ecom", "交易监控", "trade_monitor", "报表页", "r_trade_monitor", "", 20, "启用", "电商", "李四", "订单与成交监控"),
    menu("m_supply", "nav_dashboard", "m_dashboard", "履约健康度", "supply_health", "报表页", "r_supply_health", "", 30, "启用", "供应链", "王五", "履约风险追踪"),
    menu("m_finance", "nav_finance", null, "财务分析", "finance_analysis", "目录", null, "", 10, "启用", "财务", "赵六", "财务经营域"),
    menu("m_profit", "nav_finance", "m_finance", "利润日报", "profit_daily", "报表页", "r_profit_report", "", 10, "启用", "财务", "赵六", "利润趋势")
  ],
  portal_groups: [
    { id: "g_ecom_core", name: "电商核心看板", group_code: "ecommerce_core", type: "业务分组", nav_id: "nav_ecommerce", sort: 10, display_limit: 8, status: "启用", visible_role_ids: ["role_ecom_viewer", "role_biz_ecom", "role_ops", "role_platform"] },
    { id: "g_ops_hot", name: "运营重点入口", group_code: "ops_hot", type: "推荐分组", nav_id: "nav_dashboard", sort: 20, display_limit: 6, status: "启用", visible_role_ids: [] }
  ],
  portal_group_resources: [
    { group_id: "g_ecom_core", resource_id: "r_search_overview", sort: 10 },
    { group_id: "g_ecom_core", resource_id: "r_trade_monitor", sort: 20 },
    { group_id: "g_ecom_core", resource_id: "r_growth_funnel", sort: 30 },
    { group_id: "g_ops_hot", resource_id: "r_search_overview", sort: 10 },
    { group_id: "g_ops_hot", resource_id: "r_supply_health", sort: 20 },
    { group_id: "g_ops_hot", resource_id: "r_trade_monitor", sort: 30 }
  ],
  recommendations: [
    { id: "rec_1", title: "本周核心经营看板", resource_id: "r_search_overview", summary: "关注搜索转化和无结果词趋势。", position: "首页首屏", sort: 10, start_at: null, end_at: null, status: "启用" },
    { id: "rec_2", title: "交易波动实时观察", resource_id: "r_trade_monitor", summary: "大促期间优先查看支付和订单异常。", position: "首页首屏", sort: 20, start_at: null, end_at: null, status: "启用" }
  ],
  favorites: [
    { id: "fav_1", user_id: "u_viewer", resource_id: "r_search_overview", source: "首页卡片", status: "有效", created_at: now }
  ],
  access_logs: [
    access("log_1", "u_viewer", "r_search_overview", "搜索", "iframe", "成功", "Chrome", "2026-05-27 09:00:00"),
    access("log_2", "u_viewer", "r_search_overview", "菜单", "iframe", "成功", "Chrome", "2026-05-26 09:00:00"),
    access("log_3", "u_viewer", "r_trade_monitor", "首页推荐", "新窗口", "成功", "Chrome", "2026-05-25 09:00:00"),
    access("log_4", "u_admin", "r_supply_health", "菜单", "iframe", "成功", "Chrome", "2026-05-24 09:00:00"),
    access("log_5", "u_empty", "r_profit_report", "分享链接", "iframe", "无权限", "Chrome", "2026-05-23 09:00:00")
  ],
  audit_logs: [
    { id: "audit_1", actor: "平台管理员", action: "初始化", object_type: "系统", object_name: "BI 后台", result: "成功", created_at: now }
  ],
  settings: [
    { setting_key: "searchWords", setting_value: JSON.stringify(["搜索转化", "交易监控", "履约健康", "利润日报"]) },
    { setting_key: "iframeTimeoutSeconds", setting_value: JSON.stringify(15) }
  ]
};

function resource(id, name, resource_code, description, platform, url, open_type, embed_type, auth_config, fixed_params, dynamic_params, tags, business_line, owner, publish_status, sort) {
  return {
    id,
    name,
    resource_code,
    description,
    platform,
    url,
    open_type,
    embed_type,
    auth_config,
    fixed_params,
    dynamic_params,
    tags,
    business_line,
    owner,
    publish_status,
    searchable: 1,
    favoritable: 1,
    count_hot: 1,
    sort,
    created_at: now,
    updated_at: now,
    published_at: publish_status === "已发布" ? now : null
  };
}

function menu(id, nav_id, parent_id, name, menu_code, type, resource_id, external_url, sort, status, business_line, owner, description) {
  return {
    id,
    nav_id,
    parent_id,
    name,
    menu_code,
    type,
    resource_id,
    external_url,
    sort,
    status,
    show_in_menu: 1,
    searchable: 1,
    show_in_home: 1,
    business_line,
    owner,
    description
  };
}

function access(id, user_id, resource_id, source, open_type, result, client, created_at) {
  return { id, user_id, resource_id, source, open_type, result, client, created_at };
}
