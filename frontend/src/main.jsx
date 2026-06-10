import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API = import.meta.env.VITE_API_BASE || "";
const enums = {
  platforms: ["Quick BI", "DataV", "FineBI", "观远", "内部 H5", "其他"],
  openTypes: ["iframe", "新窗口", "当前页"],
  embedTypes: ["直接 URL", "拼接 token", "SSO 透传"],
  publishStatus: ["草稿", "已发布", "停用"],
  menuTypes: ["目录", "报表页", "外链"],
  businessLines: ["电商", "供应链", "财务", "增长", "客服"]
};

function App() {
  const [mode, setMode] = useState("admin");
  const [tab, setTab] = useState("workspace");
  const [userId, setUserId] = useState("u_admin");
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [activeNavId, setActiveNavId] = useState("nav_dashboard");
  const [portalReportId, setPortalReportId] = useState("");
  const [keyword, setKeyword] = useState("");

  async function refresh(nextUserId = userId) {
    setLoading(true);
    setError("");
    try {
      const data = await request(`/api/state?userId=${encodeURIComponent(nextUserId)}`);
      setState(data);
      if (!data.navs.some((nav) => nav.id === activeNavId)) {
        setActiveNavId(data.navs[0]?.id || "");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh(userId);
  }, [userId]);

  useEffect(() => {
    const code = new URLSearchParams(location.search).get("report");
    if (!code || !state) return;
    const resource = state.resources.find((item) => item.resourceCode === code);
    if (resource) {
      setMode("portal");
      openReport(resource.id, "分享链接");
    }
  }, [state]);

  async function mutate(path, options = {}) {
    const actor = encodeURIComponent(state?.currentUser?.name || "系统");
    const actorPath = `${path}${path.includes("?") ? "&" : "?"}actor=${actor}`;
    await request(actorPath, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    await refresh(userId);
  }

  async function openReport(resourceId, source = "门户") {
    await request("/api/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, resourceId, source })
    });
    setPortalReportId(resourceId);
    setMode("portal");
    await refresh(userId);
  }

  if (loading && !state) return <Shell mode={mode} setMode={setMode}><div className="empty">正在连接后端服务...</div></Shell>;
  if (error && !state) return <Shell mode={mode} setMode={setMode}><div className="empty danger">后端连接失败：{error}</div></Shell>;
  if (!state) return null;

  const ctx = {
    state,
    userId,
    setUserId,
    mode,
    setMode,
    tab,
    setTab,
    modal,
    setModal,
    activeNavId,
    setActiveNavId,
    portalReportId,
    setPortalReportId,
    keyword,
    setKeyword,
    refresh,
    mutate,
    openReport
  };

  return (
    <Shell mode={mode} setMode={setMode} users={state.users} userId={userId} setUserId={setUserId} reset={() => mutate("/api/reset", { method: "POST" })}>
      {mode === "admin" ? <Admin ctx={ctx} /> : <Portal ctx={ctx} />}
      {modal ? <Modal modal={modal} close={() => setModal(null)} /> : null}
    </Shell>
  );
}

function Shell({ children, mode, setMode, users = [], userId, setUserId, reset }) {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">BI</div>
          <div>
            <h1>BI 后台与数据门户</h1>
            <span>前后端分离 · MySQL 持久化 · Docker 发布</span>
          </div>
        </div>
        <div className="segmented">
          <button className={mode === "admin" ? "active" : ""} onClick={() => setMode("admin")}>后台</button>
          <button className={mode === "portal" ? "active" : ""} onClick={() => setMode("portal")}>门户</button>
        </div>
        {users.length ? (
          <div className="top-actions">
            <select value={userId} onChange={(event) => setUserId(event.target.value)}>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
            </select>
            <button className="btn" onClick={reset}>重置示例数据</button>
          </div>
        ) : null}
      </header>
      {children}
    </div>
  );
}

function Admin({ ctx }) {
  if (!hasOp(ctx.state, "admin:view")) {
    return <main className="content"><div className="empty">当前用户没有后台访问权限，请切换管理员或运营用户。</div></main>;
  }
  const tabs = [
    ["workspace", "工作台"],
    ["resources", "报表管理"],
    ["menus", "菜单管理"],
    ["portal", "门户管理"],
    ["roles", "权限管理"],
    ["analytics", "运营分析"]
  ];
  return (
    <main className="layout">
      <aside className="sidebar">
        {tabs.map(([id, label]) => <button key={id} className={ctx.tab === id ? "active" : ""} onClick={() => ctx.setTab(id)}>{label}</button>)}
      </aside>
      <section className="content">
        {ctx.tab === "workspace" && <Workspace state={ctx.state} />}
        {ctx.tab === "resources" && <ResourcesAdmin ctx={ctx} />}
        {ctx.tab === "menus" && <MenusAdmin ctx={ctx} />}
        {ctx.tab === "portal" && <PortalAdmin ctx={ctx} />}
        {ctx.tab === "roles" && <RolesAdmin ctx={ctx} />}
        {ctx.tab === "analytics" && <Analytics state={ctx.state} />}
      </section>
    </main>
  );
}

function Workspace({ state }) {
  const resources = state.resources;
  const stats = [
    ["报表总数", resources.length, `${count(resources, "publishStatus", "已发布")} 已发布`],
    ["草稿报表", count(resources, "publishStatus", "草稿"), "仅后台可见"],
    ["停用报表", count(resources, "publishStatus", "停用"), "门户不可访问"],
    ["菜单总数", state.menus.length, `${count(state.menus, "status", "启用")} 启用`]
  ];
  const byBiz = groupCount(resources, "businessLine");
  return (
    <>
      <PageHead title="工作台" desc="资源治理、访问趋势和配置异常概览。" />
      <div className="stats">{stats.map(([label, value, hint]) => <Stat key={label} label={label} value={value} hint={hint} />)}</div>
      <div className="grid two">
        <Panel title="业务线资源分布"><Bars data={byBiz} /></Panel>
        <Panel title="最近更新报表"><SimpleList items={[...resources].sort(byDate("updatedAt")).slice(0, 6).map((r) => [r.name, `${r.businessLine} · ${r.publishStatus}`])} /></Panel>
      </div>
      <div className="grid two">
        <Panel title="配置异常"><SimpleList empty="暂无异常" items={resources.filter((r) => r.publishStatus === "已发布" && !isUrlLike(r.url)).map((r) => [r.name, "URL 不合法"])} /></Panel>
        <Panel title="审计摘录"><SimpleList items={state.auditLogs.slice(0, 6).map((log) => [log.action, `${log.actor} · ${log.objectName}`])} /></Panel>
      </div>
    </>
  );
}

function ResourcesAdmin({ ctx }) {
  const { state } = ctx;
  return (
    <>
      <PageHead title="报表管理" desc="维护第三方 BI 和内部 H5 报表资源。">
        {hasOp(state, "resource:manage") && <button className="btn primary" onClick={() => ctx.setModal(resourceModal(ctx))}>新增报表</button>}
      </PageHead>
      <Table headers={["资源", "来源", "状态", "打开方式", "标签", "操作"]}>
        {state.resources.map((r) => (
          <tr key={r.id}>
            <td><b>{r.name}</b><br /><span>{r.resourceCode}</span></td>
            <td>{r.platform}<br /><span>{r.businessLine}</span></td>
            <td><Status value={r.publishStatus} /></td>
            <td>{r.openType}<br /><span>{r.embedType}</span></td>
            <td>{r.tags.map((tag) => <em key={tag}>{tag}</em>)}</td>
            <td className="actions">
              <button className="btn" onClick={() => ctx.setModal(previewModal(r))}>预览</button>
              {hasOp(state, "resource:manage") && <button className="btn" onClick={() => ctx.setModal(resourceModal(ctx, r))}>编辑</button>}
              {hasOp(state, "resource:publish") && r.publishStatus !== "已发布" && <button className="btn ok" onClick={() => ctx.mutate(`/api/resources/${r.id}/publish`, { method: "POST" })}>发布</button>}
              {hasOp(state, "resource:publish") && r.publishStatus === "已发布" && <button className="btn danger" onClick={() => confirmAction("确认停用该报表？") && ctx.mutate(`/api/resources/${r.id}/disable`, { method: "POST" })}>停用</button>}
              {hasOp(state, "resource:manage") && <button className="btn" onClick={() => ctx.mutate(`/api/resources/${r.id}/copy`, { method: "POST" })}>复制</button>}
              {hasOp(state, "resource:manage") && <button className="btn danger" onClick={() => confirmAction("确认删除？被引用资源会被后端阻止。") && ctx.mutate(`/api/resources/${r.id}`, { method: "DELETE" })}>删除</button>}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

function MenusAdmin({ ctx }) {
  const { state } = ctx;
  return (
    <>
      <PageHead title="菜单管理" desc="维护门户左侧菜单，MVP 限制三级。">
        {hasOp(state, "menu:manage") && <button className="btn primary" onClick={() => ctx.setModal(menuModal(ctx))}>新增菜单</button>}
      </PageHead>
      <Table headers={["菜单", "导航", "层级/类型", "目标", "状态", "操作"]}>
        {state.menus.map((m) => {
          const resource = state.resources.find((r) => r.id === m.resourceId);
          const nav = state.navs.find((n) => n.id === m.navId);
          return (
            <tr key={m.id}>
              <td style={{ paddingLeft: 14 + (menuLevel(state.menus, m) - 1) * 22 }}><b>{m.name}</b><br /><span>{m.menuCode}</span></td>
              <td>{nav?.name}<br /><span>{m.businessLine}</span></td>
              <td>{menuLevel(state.menus, m)} 级<br /><span>{m.type}</span></td>
              <td>{resource?.name || m.externalUrl || "未绑定"}</td>
              <td><Status value={m.status} /></td>
              <td className="actions">
                {hasOp(state, "menu:manage") && <button className="btn" onClick={() => ctx.setModal(menuModal(ctx, m))}>编辑</button>}
                {hasOp(state, "menu:manage") && <button className="btn" onClick={() => ctx.mutate(`/api/menus/${m.id}/toggle`, { method: "POST" })}>{m.status === "启用" ? "停用" : "启用"}</button>}
                {hasOp(state, "menu:manage") && <button className="btn danger" onClick={() => confirmAction("确认删除菜单？") && ctx.mutate(`/api/menus/${m.id}`, { method: "DELETE" })}>删除</button>}
              </td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

function PortalAdmin({ ctx }) {
  const { state } = ctx;
  return (
    <>
      <PageHead title="门户管理" desc="配置首页分组、推荐位、搜索推荐词和 iframe 超时。">
        {hasOp(state, "portal:manage") && <button className="btn primary" onClick={() => ctx.setModal(groupModal(ctx))}>新增分组</button>}
      </PageHead>
      <PageHead title="顶部导航" desc="维护门户一级业务域入口、默认落地页和启停状态。">
        {hasOp(state, "nav:manage") && <button className="btn primary" onClick={() => ctx.setModal(navModal(ctx))}>新增导航</button>}
      </PageHead>
      <Table headers={["导航", "编码", "排序", "默认", "状态", "操作"]}>
        {state.navs.map((nav) => (
          <tr key={nav.id}>
            <td><b>{nav.icon} {nav.name}</b></td>
            <td>{nav.navCode}</td>
            <td>{nav.sort}</td>
            <td>{nav.default ? "是" : "否"}</td>
            <td><Status value={nav.status} /></td>
            <td className="actions">
              {hasOp(state, "nav:manage") && <button className="btn" onClick={() => ctx.setModal(navModal(ctx, nav))}>编辑</button>}
              {hasOp(state, "nav:manage") && <button className="btn" onClick={() => ctx.mutate(`/api/navs/${nav.id}/toggle`, { method: "POST" }).catch(alertError)}>{nav.status === "启用" ? "停用" : "启用"}</button>}
              {hasOp(state, "nav:manage") && <button className="btn danger" onClick={() => confirmAction("确认删除导航？存在关联时后端会阻止。") && ctx.mutate(`/api/navs/${nav.id}`, { method: "DELETE" }).catch(alertError)}>删除</button>}
            </td>
          </tr>
        ))}
      </Table>
      <div className="grid two">
        <Panel title="搜索推荐词">
          <InlineSettings ctx={ctx} name="searchWords" value={(state.settings.searchWords || []).join("，")} parser={(v) => v.split(/[,，]/).map((x) => x.trim()).filter(Boolean)} />
        </Panel>
        <Panel title="iframe 超时秒数">
          <InlineSettings ctx={ctx} name="iframeTimeoutSeconds" value={state.settings.iframeTimeoutSeconds || 15} parser={(v) => Number(v) || 15} />
        </Panel>
      </div>
      <h3>首页分组</h3>
      <Table headers={["分组", "类型", "导航", "资源", "状态", "操作"]}>
        {state.groups.map((g) => (
          <tr key={g.id}>
            <td><b>{g.name}</b><br /><span>{g.groupCode}</span></td>
            <td>{g.type}</td>
            <td>{state.navs.find((n) => n.id === g.navId)?.name || "全局"}</td>
            <td>{g.resourceIds.map((id) => state.resources.find((r) => r.id === id)?.name).filter(Boolean).join("、")}</td>
            <td><Status value={g.status} /></td>
            <td>{hasOp(state, "portal:manage") && <button className="btn" onClick={() => ctx.setModal(groupModal(ctx, g))}>编辑</button>}</td>
          </tr>
        ))}
      </Table>
      <PageHead title="推荐位" desc="">
        {hasOp(state, "portal:manage") && <button className="btn primary" onClick={() => ctx.setModal(recommendationModal(ctx))}>新增推荐</button>}
      </PageHead>
      <Table headers={["标题", "资源", "位置", "状态", "操作"]}>
        {state.recommendations.map((rec) => (
          <tr key={rec.id}>
            <td><b>{rec.title}</b><br /><span>{rec.summary}</span></td>
            <td>{state.resources.find((r) => r.id === rec.resourceId)?.name}</td>
            <td>{rec.position}</td>
            <td><Status value={rec.status} /></td>
            <td>{hasOp(state, "portal:manage") && <button className="btn" onClick={() => ctx.setModal(recommendationModal(ctx, rec))}>编辑</button>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

function RolesAdmin({ ctx }) {
  const { state } = ctx;
  if (!hasOp(state, "role:manage")) return <div className="empty">当前用户没有权限管理能力。</div>;
  return (
    <>
      <PageHead title="权限管理" desc="角色授权控制导航、菜单、报表、门户分组与后台操作。">
        <button className="btn primary" onClick={() => ctx.setModal(roleModal(ctx))}>新增角色</button>
      </PageHead>
      <Table headers={["角色", "描述", "状态", "授权范围", "操作"]}>
        {state.roles.map((role) => (
          <tr key={role.id}>
            <td><b>{role.name}</b><br /><span>{role.roleCode}</span></td>
            <td>{role.description}</td>
            <td><Status value={role.status} /></td>
            <td>{role.permissions.navIds.length} 导航 / {role.permissions.menuIds.length} 菜单 / {role.permissions.resourceIds.length} 报表</td>
            <td><button className="btn" onClick={() => ctx.setModal(roleModal(ctx, role))}>编辑授权</button></td>
          </tr>
        ))}
      </Table>
      <PageHead title="用户角色" desc="为用户分配一个或多个角色，门户权限取角色并集。" />
      <Table headers={["用户", "账号", "状态", "角色", "操作"]}>
        {state.users.map((user) => (
          <tr key={user.id}>
            <td><b>{user.name}</b></td>
            <td>{user.userCode}</td>
            <td><Status value={user.status} /></td>
            <td>{user.roleIds.map((id) => state.roles.find((role) => role.id === id)?.name).filter(Boolean).join("、") || "无"}</td>
            <td><button className="btn" onClick={() => ctx.setModal(userRoleModal(ctx, user))}>分配角色</button></td>
          </tr>
        ))}
      </Table>
    </>
  );
}

function Analytics({ state }) {
  if (!hasOp(state, "analytics:view")) return <div className="empty">当前用户没有运营分析权限。</div>;
  const hot = hotResources(state);
  return (
    <>
      <PageHead title="运营分析" desc="访问日志、热门报表和异常访问分析。" />
      <div className="grid two">
        <Panel title="热门报表"><Bars data={Object.fromEntries(hot.map((item) => [item.resource.name, item.count]))} /></Panel>
        <Panel title="异常访问"><SimpleList empty="暂无异常" items={state.accessLogs.filter((log) => log.result !== "成功").slice(0, 8).map((log) => [log.result, state.resources.find((r) => r.id === log.resourceId)?.name || "-"])} /></Panel>
      </div>
      <Table headers={["用户", "报表", "入口", "结果", "时间"]}>
        {state.accessLogs.map((log) => (
          <tr key={log.id}>
            <td>{state.users.find((u) => u.id === log.userId)?.name}</td>
            <td>{state.resources.find((r) => r.id === log.resourceId)?.name || "-"}</td>
            <td>{log.source}</td>
            <td><Status value={log.result} /></td>
            <td>{fmt(log.createdAt)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

function Portal({ ctx }) {
  const { state } = ctx;
  const navs = state.navs.filter((nav) => nav.status === "启用" && state.permissions.navIds.includes(nav.id));
  const activeNavId = navs.some((nav) => nav.id === ctx.activeNavId) ? ctx.activeNavId : navs[0]?.id;
  if (!navs.length) return <main className="content"><div className="empty">当前用户没有任何导航权限。</div></main>;
  if (ctx.portalReportId) return <ReportView ctx={ctx} resourceId={ctx.portalReportId} />;
  const results = ctx.keyword ? searchResources(state, ctx.keyword) : [];
  const visible = visibleResources(state);
  return (
    <main className="portal">
      <div className="nav-tabs">{navs.map((nav) => <button className={activeNavId === nav.id ? "active" : ""} key={nav.id} onClick={() => ctx.setActiveNavId(nav.id)}>{nav.icon} {nav.name}</button>)}</div>
      <aside className="portal-menu"><h3>菜单</h3><MenuTree ctx={ctx} navId={activeNavId} /></aside>
      <section className="portal-main">
        <div className="hero">
          <h2>找到可信、可访问、可复用的报表</h2>
          <form onSubmit={(event) => { event.preventDefault(); ctx.setKeyword(new FormData(event.currentTarget).get("keyword")); }}>
            <input name="keyword" defaultValue={ctx.keyword} placeholder="搜索报表名称、标签、业务线或菜单" />
            <button className="btn primary">搜索</button>
          </form>
          <p>{(state.settings.searchWords || []).map((word) => <button key={word} className="link" onClick={() => ctx.setKeyword(word)}>{word}</button>)}</p>
        </div>
        {ctx.keyword ? <Section title={`搜索结果：${ctx.keyword}`} items={results} source="搜索" ctx={ctx} empty="未找到相关报表" /> : null}
        {!visible.length ? <div className="empty">当前用户没有可访问报表，请联系管理员授权。</div> : (
          <>
            <div className="cards three">{recommendations(state).map(({ rec, resource }) => <ReportCard key={rec.id} resource={resource} ctx={ctx} title={rec.title} desc={rec.summary} source="首页推荐" />)}</div>
            <div className="grid two">
              <Section title="我的收藏" items={favoriteResources(state)} ctx={ctx} source="收藏" empty="暂无收藏" />
              <Section title="最近访问" items={recentResources(state)} ctx={ctx} source="最近访问" empty="暂无最近访问" />
            </div>
            <div className="grid two">
              <Section title="常用报表" items={frequentResources(state)} ctx={ctx} source="常用" empty="暂无常用报表" />
              <Section title="热门报表" items={hotResources(state).map((item) => item.resource)} ctx={ctx} source="热门" empty="暂无热门报表" />
            </div>
            <PortalGroups ctx={ctx} navId={activeNavId} />
          </>
        )}
      </section>
    </main>
  );
}

function ReportView({ ctx, resourceId }) {
  const { state } = ctx;
  const resource = state.resources.find((item) => item.id === resourceId);
  const exception = reportException(state, resource);
  if (exception) {
    return <main className="content"><Panel title={exception.title}><p>{exception.text}</p><button className="btn" onClick={() => ctx.setPortalReportId("")}>返回首页</button></Panel></main>;
  }
  const url = publicUrl(resource);
  return (
    <main className="content">
      <PageHead title={resource.name} desc={`${resource.businessLine} · ${resource.platform} · ${fmt(resource.updatedAt)}`}>
        <button className="btn" onClick={() => copyShare(resource)}>复制站内链接</button>
        <button className="btn" onClick={() => toggleFavorite(ctx, resource.id, "报表页")}>{isFavorite(state, resource.id) ? "取消收藏" : "收藏"}</button>
        <button className="btn" onClick={() => ctx.setPortalReportId("")}>返回首页</button>
      </PageHead>
      {resource.openType === "iframe" ? (
        <div className="report-frame"><iframe src={url} title={resource.name} /><div className="frame-tip">若第三方拒绝嵌入，可新窗口打开。</div></div>
      ) : (
        <Panel title={resource.openType}><p>该报表配置为 {resource.openType}，门户保留站内权限校验。</p><a className="btn primary" href={url} target="_blank" rel="noreferrer">打开第三方报表</a></Panel>
      )}
    </main>
  );
}

function MenuTree({ ctx, navId }) {
  const menus = visibleMenus(ctx.state, navId);
  const roots = menus.filter((m) => !m.parentId);
  const draw = (menu) => {
    const children = menus.filter((m) => m.parentId === menu.id);
    return (
      <div key={menu.id} className="tree">
        <button onClick={() => menu.type === "报表页" && ctx.openReport(menu.resourceId, "菜单")}>{children.length ? "▸" : "•"} {menu.name}</button>
        {children.length ? <div className="tree-children">{children.map(draw)}</div> : null}
      </div>
    );
  };
  return roots.length ? roots.map(draw) : <div className="empty">当前导航无可见菜单</div>;
}

function PortalGroups({ ctx, navId }) {
  const groups = ctx.state.groups.filter((g) => g.status === "启用" && (!g.navId || g.navId === navId) && ctx.state.permissions.groupIds.includes(g.id));
  return (
    <div className="grid two">
      {groups.map((group) => <Section key={group.id} title={group.name} items={group.resourceIds.map((id) => ctx.state.resources.find((r) => r.id === id)).filter((r) => canAccess(ctx.state, r))} ctx={ctx} source="业务分组" empty="该分组暂无可展示内容" />)}
    </div>
  );
}

function Section({ title, items, ctx, source, empty }) {
  return <Panel title={title}>{items.length ? <div className="cards">{items.slice(0, 6).map((resource) => <ReportCard key={resource.id} resource={resource} ctx={ctx} source={source} />)}</div> : <div className="empty">{empty}</div>}</Panel>;
}

function ReportCard({ resource, ctx, title, desc, source }) {
  return (
    <article className="report-card">
      <div className="visual" />
      <h4>{title || resource.name}</h4>
      <p>{desc || resource.description}</p>
      <div>{resource.tags.map((tag) => <em key={tag}>{tag}</em>)}</div>
      <div className="actions">
        <button className="btn primary" onClick={() => ctx.openReport(resource.id, source)}>打开</button>
        <button className="btn" onClick={() => toggleFavorite(ctx, resource.id, source)}>{isFavorite(ctx.state, resource.id) ? "取消收藏" : "收藏"}</button>
      </div>
    </article>
  );
}

function resourceModal(ctx, resource = {}) {
  return {
    title: resource.id ? "编辑报表" : "新增报表",
    content: <ResourceForm ctx={ctx} resource={resource} />
  };
}

function navModal(ctx, nav = {}) {
  return { title: nav.id ? "编辑顶部导航" : "新增顶部导航", content: <NavForm ctx={ctx} nav={nav} /> };
}

function NavForm({ ctx, nav }) {
  const submit = (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    data.id = nav.id;
    data.default = event.currentTarget.querySelector("[name=isDefault]").checked;
    ctx.mutate("/api/navs", { method: "POST", body: JSON.stringify(data) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  return (
    <form className="form" onSubmit={submit}>
      <Input name="name" label="导航名称" defaultValue={nav.name} required />
      <Input name="navCode" label="导航编码" defaultValue={nav.navCode} required readOnly={Boolean(nav.id)} />
      <Input name="icon" label="图标" defaultValue={nav.icon || "▦"} />
      <Input name="sort" label="排序值" defaultValue={nav.sort || 100} />
      <Select name="status" label="状态" options={["启用", "停用"]} defaultValue={nav.status || "启用"} />
      <Input name="landing" label="默认落地页" defaultValue={nav.landing || "门户首页"} />
      <label><input name="isDefault" type="checkbox" defaultChecked={Boolean(nav.default)} /> 设为默认导航</label>
      <button className="btn primary">保存</button>
    </form>
  );
}

function ResourceForm({ ctx, resource }) {
  const submit = (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    data.id = resource.id;
    data.tags = data.tags.split(/[,，]/).map((x) => x.trim()).filter(Boolean);
    data.searchable = event.currentTarget.searchable.checked;
    data.favoritable = event.currentTarget.favoritable.checked;
    data.countHot = event.currentTarget.countHot.checked;
    ctx.mutate("/api/resources", { method: "POST", body: JSON.stringify(data) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  return (
    <form className="form" onSubmit={submit}>
      <Input name="name" label="资源名称" defaultValue={resource.name} required />
      <Input name="resourceCode" label="资源编码" defaultValue={resource.resourceCode} required readOnly={Boolean(resource.id)} />
      <Select name="platform" label="来源平台" options={enums.platforms} defaultValue={resource.platform} />
      <Select name="businessLine" label="业务线" options={enums.businessLines} defaultValue={resource.businessLine} />
      <Input name="owner" label="负责人" defaultValue={resource.owner} required />
      <Select name="publishStatus" label="发布状态" options={enums.publishStatus} defaultValue={resource.publishStatus || "草稿"} />
      <Select name="openType" label="打开方式" options={enums.openTypes} defaultValue={resource.openType} />
      <Select name="embedType" label="嵌入方式" options={enums.embedTypes} defaultValue={resource.embedType} />
      <Input name="url" label="访问地址" defaultValue={resource.url} required className="wide" />
      <Input name="tags" label="标签" defaultValue={(resource.tags || []).join("，")} />
      <Input name="fixedParams" label="固定参数" defaultValue={resource.fixedParams} />
      <Input name="dynamicParams" label="动态参数" defaultValue={resource.dynamicParams} />
      <Textarea name="description" label="描述" defaultValue={resource.description} />
      <label><input name="searchable" type="checkbox" defaultChecked={resource.searchable !== false} /> 允许搜索</label>
      <label><input name="favoritable" type="checkbox" defaultChecked={resource.favoritable !== false} /> 允许收藏</label>
      <label><input name="countHot" type="checkbox" defaultChecked={resource.countHot !== false} /> 参与热门</label>
      <button className="btn primary">保存</button>
    </form>
  );
}

function menuModal(ctx, menu = {}) {
  return { title: menu.id ? "编辑菜单" : "新增菜单", content: <MenuForm ctx={ctx} menu={menu} /> };
}

function MenuForm({ ctx, menu }) {
  const submit = (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    data.id = menu.id;
    data.showInMenu = event.currentTarget.showInMenu.checked;
    data.searchable = event.currentTarget.searchable.checked;
    data.showInHome = event.currentTarget.showInHome.checked;
    ctx.mutate("/api/menus", { method: "POST", body: JSON.stringify(data) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  const parents = ctx.state.menus.filter((m) => m.id !== menu.id && menuLevel(ctx.state.menus, m) < 3);
  const published = ctx.state.resources.filter((r) => r.publishStatus === "已发布");
  return (
    <form className="form" onSubmit={submit}>
      <Input name="name" label="菜单名称" defaultValue={menu.name} required />
      <Input name="menuCode" label="菜单编码" defaultValue={menu.menuCode} required />
      <Select name="navId" label="所属导航" options={ctx.state.navs.map((n) => [n.id, n.name])} defaultValue={menu.navId || ctx.activeNavId} />
      <Select name="parentId" label="父级菜单" options={[["", "无"], ...parents.map((m) => [m.id, m.name])]} defaultValue={menu.parentId || ""} />
      <Select name="type" label="菜单类型" options={enums.menuTypes} defaultValue={menu.type || "目录"} />
      <Select name="resourceId" label="绑定报表" options={[["", "无"], ...published.map((r) => [r.id, r.name])]} defaultValue={menu.resourceId || ""} />
      <Input name="externalUrl" label="外链 URL" defaultValue={menu.externalUrl} />
      <Select name="businessLine" label="业务线" options={enums.businessLines} defaultValue={menu.businessLine} />
      <Input name="owner" label="负责人" defaultValue={menu.owner} />
      <Input name="sort" label="排序" defaultValue={menu.sort || 100} />
      <Select name="status" label="状态" options={["启用", "停用"]} defaultValue={menu.status || "启用"} />
      <Textarea name="description" label="描述" defaultValue={menu.description} />
      <label><input name="showInMenu" type="checkbox" defaultChecked={menu.showInMenu !== false} /> 左侧展示</label>
      <label><input name="searchable" type="checkbox" defaultChecked={menu.searchable !== false} /> 允许搜索命中</label>
      <label><input name="showInHome" type="checkbox" defaultChecked={menu.showInHome !== false} /> 首页展示</label>
      <button className="btn primary">保存</button>
    </form>
  );
}

function groupModal(ctx, group = {}) {
  return { title: group.id ? "编辑首页分组" : "新增首页分组", content: <GroupForm ctx={ctx} group={group} /> };
}

function GroupForm({ ctx, group }) {
  const submit = (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    data.id = group.id;
    data.resourceIds = Array.from(event.currentTarget.querySelectorAll("[name=resourceIds]:checked")).map((item) => item.value);
    ctx.mutate("/api/portal-groups", { method: "POST", body: JSON.stringify(data) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  return (
    <form className="form" onSubmit={submit}>
      <Input name="name" label="分组名称" defaultValue={group.name} required />
      <Input name="groupCode" label="分组编码" defaultValue={group.groupCode} required />
      <Select name="type" label="类型" options={["业务分组", "推荐分组", "快捷入口分组"]} defaultValue={group.type || "业务分组"} />
      <Select name="navId" label="适用导航" options={[["", "全局"], ...ctx.state.navs.map((n) => [n.id, n.name])]} defaultValue={group.navId || ""} />
      <Input name="sort" label="排序" defaultValue={group.sort || 100} />
      <Input name="limit" label="展示数量" defaultValue={group.limit || 8} />
      <Select name="status" label="状态" options={["启用", "停用"]} defaultValue={group.status || "启用"} />
      <CheckGrid name="resourceIds" items={ctx.state.resources.filter((r) => r.publishStatus === "已发布").map((r) => [r.id, r.name])} selected={group.resourceIds || []} />
      <button className="btn primary">保存</button>
    </form>
  );
}

function recommendationModal(ctx, rec = {}) {
  return { title: rec.id ? "编辑推荐位" : "新增推荐位", content: <RecommendationForm ctx={ctx} rec={rec} /> };
}

function RecommendationForm({ ctx, rec }) {
  const submit = (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    data.id = rec.id;
    ctx.mutate("/api/recommendations", { method: "POST", body: JSON.stringify(data) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  return (
    <form className="form" onSubmit={submit}>
      <Input name="title" label="推荐标题" defaultValue={rec.title} required />
      <Select name="resourceId" label="推荐资源" options={ctx.state.resources.filter((r) => r.publishStatus === "已发布").map((r) => [r.id, r.name])} defaultValue={rec.resourceId} />
      <Input name="position" label="展示位置" defaultValue={rec.position || "首页首屏"} />
      <Input name="sort" label="排序" defaultValue={rec.sort || 100} />
      <Select name="status" label="状态" options={["启用", "停用"]} defaultValue={rec.status || "启用"} />
      <Textarea name="summary" label="推荐语" defaultValue={rec.summary} />
      <button className="btn primary">保存</button>
    </form>
  );
}

function roleModal(ctx, role = {}) {
  return { title: role.id ? "编辑角色授权" : "新增角色", content: <RoleForm ctx={ctx} role={role} /> };
}

function userRoleModal(ctx, user) {
  const submit = (event) => {
    event.preventDefault();
    const roleIds = Array.from(event.currentTarget.querySelectorAll("[name=roleIds]:checked")).map((item) => item.value);
    ctx.mutate(`/api/users/${user.id}/roles`, { method: "POST", body: JSON.stringify({ roleIds }) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  return {
    title: `分配角色：${user.name}`,
    content: (
      <form className="form" onSubmit={submit}>
        <CheckGrid name="roleIds" items={ctx.state.roles.map((role) => [role.id, role.name])} selected={user.roleIds} />
        <button className="btn primary">保存</button>
      </form>
    )
  };
}

function RoleForm({ ctx, role }) {
  const permissions = role.permissions || { ops: [], navIds: [], menuIds: [], resourceIds: [], groupIds: [] };
  const submit = (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    data.id = role.id;
    for (const key of ["ops", "navIds", "menuIds", "resourceIds", "groupIds"]) {
      data[key] = Array.from(event.currentTarget.querySelectorAll(`[name=${key}]:checked`)).map((item) => item.value);
    }
    ctx.mutate("/api/roles", { method: "POST", body: JSON.stringify(data) }).then(() => ctx.setModal(null)).catch(alertError);
  };
  return (
    <form className="form" onSubmit={submit}>
      <Input name="name" label="角色名称" defaultValue={role.name} required />
      <Input name="roleCode" label="角色编码" defaultValue={role.roleCode} required />
      <Select name="status" label="状态" options={["启用", "停用"]} defaultValue={role.status || "启用"} />
      <Textarea name="description" label="描述" defaultValue={role.description} />
      <CheckGrid title="操作权限" name="ops" selected={permissions.ops} items={[
        ["admin:view", "查看后台"], ["nav:manage", "管理导航"], ["menu:manage", "管理菜单"], ["resource:manage", "管理报表"], ["resource:publish", "发布停用"], ["portal:manage", "管理门户"], ["role:manage", "管理权限"], ["analytics:view", "运营分析"]
      ]} />
      <CheckGrid title="授权导航" name="navIds" selected={permissions.navIds} items={ctx.state.navs.map((n) => [n.id, n.name])} />
      <CheckGrid title="授权菜单" name="menuIds" selected={permissions.menuIds} items={ctx.state.menus.map((m) => [m.id, m.name])} />
      <CheckGrid title="授权报表" name="resourceIds" selected={permissions.resourceIds} items={ctx.state.resources.map((r) => [r.id, r.name])} />
      <CheckGrid title="授权门户分组" name="groupIds" selected={permissions.groupIds} items={ctx.state.groups.map((g) => [g.id, g.name])} />
      <button className="btn primary">保存</button>
    </form>
  );
}

function previewModal(resource) {
  return { title: `预览：${resource.name}`, content: <div className="report-frame"><iframe title={resource.name} src={publicUrl(resource)} /></div> };
}

function Modal({ modal, close }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}><section className="modal"><header><h2>{modal.title}</h2><button onClick={close}>×</button></header>{modal.content}</section></div>;
}

function InlineSettings({ ctx, name, value, parser }) {
  const [draft, setDraft] = useState(value);
  return <form className="inline" onSubmit={(event) => { event.preventDefault(); ctx.mutate("/api/settings", { method: "PATCH", body: JSON.stringify({ [name]: parser(draft) }) }).catch(alertError); }}><input value={draft} onChange={(event) => setDraft(event.target.value)} /><button className="btn primary">保存</button></form>;
}

function PageHead({ title, desc, children }) {
  return <div className="page-head"><div><h2>{title}</h2>{desc ? <p>{desc}</p> : null}</div><div className="actions">{children}</div></div>;
}

function Panel({ title, children }) {
  return <section className="panel"><h3>{title}</h3>{children}</section>;
}

function Stat({ label, value, hint }) {
  return <section className="stat"><span>{label}</span><b>{value}</b><small>{hint}</small></section>;
}

function Table({ headers, children }) {
  return <div className="table"><table><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}

function Status({ value }) {
  const cls = ["已发布", "启用", "成功", "有效"].includes(value) ? "ok" : ["草稿"].includes(value) ? "warn" : "bad";
  return <span className={`status ${cls}`}>{value}</span>;
}

function Input({ label, className = "", ...props }) {
  return <label className={className}><span>{label}</span><input {...props} /></label>;
}

function Textarea({ label, ...props }) {
  return <label className="wide"><span>{label}</span><textarea {...props} /></label>;
}

function Select({ label, options, ...props }) {
  return <label><span>{label}</span><select {...props}>{options.map((item) => { const pair = Array.isArray(item) ? item : [item, item]; return <option key={pair[0]} value={pair[0]}>{pair[1]}</option>; })}</select></label>;
}

function CheckGrid({ title, name, items, selected = [] }) {
  return <div className="wide"><span>{title || "选择资源"}</span><div className="checks">{items.map(([id, label]) => <label key={id}><input type="checkbox" name={name} value={id} defaultChecked={selected.includes(id)} /> {label}</label>)}</div></div>;
}

function SimpleList({ items, empty = "暂无数据" }) {
  return items.length ? <div className="simple-list">{items.map(([title, text]) => <p key={`${title}-${text}`}><b>{title}</b><span>{text}</span></p>)}</div> : <div className="empty">{empty}</div>;
}

function Bars({ data }) {
  const entries = Object.entries(data);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return entries.length ? <div className="bars">{entries.map(([k, v]) => <p key={k}><span>{k}</span><i><b style={{ width: `${Math.max(8, v / max * 100)}%` }} /></i><strong>{v}</strong></p>)}</div> : <div className="empty">暂无数据</div>;
}

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) throw new Error(data.message || "请求失败");
  return data;
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function hasOp(state, op) {
  return state.permissions.ops.includes(op);
}

function canAccess(state, resource) {
  return resource?.publishStatus === "已发布" && state.permissions.resourceIds.includes(resource.id);
}

function visibleResources(state) {
  return state.resources.filter((resource) => canAccess(state, resource));
}

function visibleMenus(state, navId) {
  return state.menus.filter((menu) => menu.navId === navId && menu.status === "启用" && menu.showInMenu && state.permissions.menuIds.includes(menu.id)).filter((menu) => menu.type !== "报表页" || canAccess(state, state.resources.find((r) => r.id === menu.resourceId)));
}

function searchResources(state, keyword) {
  const q = keyword.trim().toLowerCase();
  if (!q) return [];
  return visibleResources(state).filter((r) => r.searchable && `${r.name} ${r.tags.join(" ")} ${r.businessLine} ${r.description}`.toLowerCase().includes(q));
}

function recommendations(state) {
  return state.recommendations.filter((rec) => rec.status === "启用").map((rec) => ({ rec, resource: state.resources.find((r) => r.id === rec.resourceId) })).filter(({ resource }) => canAccess(state, resource));
}

function favoriteResources(state) {
  return state.favorites.filter((fav) => fav.userId === state.currentUser.id && fav.status === "有效").map((fav) => state.resources.find((r) => r.id === fav.resourceId)).filter((r) => canAccess(state, r));
}

function recentResources(state) {
  const seen = new Set();
  return state.accessLogs.filter((log) => log.userId === state.currentUser.id && log.result === "成功").map((log) => state.resources.find((r) => r.id === log.resourceId)).filter((resource) => resource && !seen.has(resource.id) && seen.add(resource.id) && canAccess(state, resource)).slice(0, 10);
}

function frequentResources(state) {
  const counts = {};
  state.accessLogs.filter((log) => log.userId === state.currentUser.id && log.result === "成功").forEach((log) => counts[log.resourceId] = (counts[log.resourceId] || 0) + 1);
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([id]) => state.resources.find((r) => r.id === id)).filter((r) => canAccess(state, r));
}

function hotResources(state) {
  const counts = {};
  state.accessLogs.filter((log) => log.result === "成功").forEach((log) => counts[log.resourceId] = (counts[log.resourceId] || 0) + 1);
  return Object.entries(counts).map(([id, count]) => ({ resource: state.resources.find((r) => r.id === id), count })).filter((item) => item.resource?.publishStatus === "已发布").sort((a, b) => b.count - a.count);
}

function reportException(state, resource) {
  if (!resource) return { title: "报表不存在", text: "分享链接中的报表不存在或已被删除。" };
  if (resource.publishStatus === "停用") return { title: "该报表已停用", text: "请返回首页或联系负责人。" };
  if (resource.publishStatus !== "已发布") return { title: "该报表暂不可访问", text: "草稿资源不会对门户开放。" };
  if (!canAccess(state, resource)) return { title: "暂无权限访问该报表", text: "请申请权限或联系管理员。" };
  if (!isUrlLike(resource.url)) return { title: "报表配置异常", text: "URL 不合法，请联系管理员处理。" };
  return null;
}

async function toggleFavorite(ctx, resourceId, source) {
  await ctx.mutate("/api/favorites/toggle", { method: "POST", body: JSON.stringify({ userId: ctx.userId, resourceId, source }) });
}

function isFavorite(state, resourceId) {
  return state.favorites.some((fav) => fav.userId === state.currentUser.id && fav.resourceId === resourceId && fav.status === "有效");
}

function copyShare(resource) {
  navigator.clipboard.writeText(`${location.origin}${location.pathname}?report=${resource.resourceCode}`);
}

function publicUrl(resource) {
  if (!resource.fixedParams && resource.embedType !== "拼接 token") return resource.url;
  const params = [resource.fixedParams, resource.embedType === "拼接 token" ? "token=server_generated_token" : ""].filter(Boolean).join("&");
  return `${resource.url}${resource.url.includes("?") ? "&" : "?"}${params}`;
}

function isUrlLike(url) {
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol);
  } catch {
    return /^internal:\/\//.test(url || "");
  }
}

function menuLevel(menus, menu) {
  let level = 1;
  let cursor = menu;
  while (cursor?.parentId) {
    level += 1;
    cursor = menus.find((m) => m.id === cursor.parentId);
  }
  return level;
}

function count(items, key, value) {
  return items.filter((item) => item[key] === value).length;
}

function groupCount(items, key) {
  return items.reduce((acc, item) => ({ ...acc, [item[key]]: (acc[item[key]] || 0) + 1 }), {});
}

function byDate(key) {
  return (a, b) => new Date(b[key]) - new Date(a[key]);
}

function fmt(value) {
  return value ? new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";
}

function confirmAction(text) {
  return window.confirm(text);
}

function alertError(error) {
  window.alert(error.message);
}

createRoot(document.getElementById("root")).render(<App />);
