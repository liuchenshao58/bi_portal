import cors from "cors";
import express from "express";
import { initDatabase, pool, seedDatabase } from "./db.js";

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "bi-portal-backend" });
});

app.get("/api/state", async (req, res, next) => {
  try {
    const userId = req.query.userId || "u_admin";
    res.json(await loadState(userId));
  } catch (error) {
    next(error);
  }
});

app.post("/api/reset", async (_req, res, next) => {
  try {
    await seedDatabase();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/resources", async (req, res, next) => {
  try {
    const item = normalizeResource(req.body);
    assertRequired(item.name, "资源名称必填");
    assertRequired(item.resource_code, "资源编码必填");
    assertRequired(item.url, "访问地址必填");
    if (item.publish_status === "已发布" && !isUrlLike(item.url)) throw badRequest("URL 不合法，不能发布");

    const id = item.id || uid("r");
    await pool.query(
      `INSERT INTO resources
       (id,name,resource_code,description,platform,url,open_type,embed_type,auth_config,fixed_params,dynamic_params,tags,business_line,owner,publish_status,searchable,favoritable,count_hot,sort,published_at)
       VALUES (:id,:name,:resource_code,:description,:platform,:url,:open_type,:embed_type,:auth_config,:fixed_params,:dynamic_params,:tags,:business_line,:owner,:publish_status,:searchable,:favoritable,:count_hot,:sort,:published_at)
       ON DUPLICATE KEY UPDATE
       name=VALUES(name),description=VALUES(description),platform=VALUES(platform),url=VALUES(url),open_type=VALUES(open_type),
       embed_type=VALUES(embed_type),auth_config=VALUES(auth_config),fixed_params=VALUES(fixed_params),dynamic_params=VALUES(dynamic_params),
       tags=VALUES(tags),business_line=VALUES(business_line),owner=VALUES(owner),publish_status=VALUES(publish_status),
       searchable=VALUES(searchable),favoritable=VALUES(favoritable),count_hot=VALUES(count_hot),sort=VALUES(sort),
       published_at=IF(VALUES(publish_status)='已发布' AND published_at IS NULL, NOW(), published_at)`,
      { ...item, id, published_at: item.publish_status === "已发布" ? new Date() : null }
    );
    await audit(req, item.id ? "编辑报表" : "新建报表", "报表资源", item.name);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/navs", async (req, res, next) => {
  try {
    const item = normalizeNav(req.body);
    assertRequired(item.name, "导航名称必填");
    assertRequired(item.nav_code, "导航编码必填");
    const id = item.id || uid("nav");
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      if (item.is_default) await conn.query("UPDATE navs SET is_default=0");
      await conn.query(
        `INSERT INTO navs (id,name,nav_code,icon,sort,status,is_default,landing)
         VALUES (:id,:name,:nav_code,:icon,:sort,:status,:is_default,:landing)
         ON DUPLICATE KEY UPDATE name=VALUES(name),icon=VALUES(icon),sort=VALUES(sort),status=VALUES(status),
         is_default=VALUES(is_default),landing=VALUES(landing)`,
        { ...item, id }
      );
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    await audit(req, item.id ? "编辑导航" : "新增导航", "顶部导航", item.name);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/navs/:id/toggle", async (req, res, next) => {
  try {
    const nav = await getById("navs", req.params.id);
    if (!nav) throw notFound("导航不存在");
    if (nav.is_default && nav.status === "启用") throw badRequest("默认导航被停用前，请先设置新的默认导航");
    const status = nav.status === "启用" ? "停用" : "启用";
    await pool.query("UPDATE navs SET status=? WHERE id=?", [status, req.params.id]);
    await audit(req, `${status}导航`, "顶部导航", nav.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/navs/:id", async (req, res, next) => {
  try {
    const nav = await getById("navs", req.params.id);
    if (!nav) throw notFound("导航不存在");
    const [[menuRef]] = await pool.query("SELECT COUNT(*) AS total FROM menus WHERE nav_id=?", [req.params.id]);
    const [[groupRef]] = await pool.query("SELECT COUNT(*) AS total FROM portal_groups WHERE nav_id=?", [req.params.id]);
    if (menuRef.total || groupRef.total) throw badRequest("导航存在关联菜单或首页配置，不能删除");
    if (nav.is_default) throw badRequest("默认导航不能直接删除");
    await pool.query("DELETE FROM navs WHERE id=?", [req.params.id]);
    await audit(req, "删除导航", "顶部导航", nav.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/resources/:id/publish", async (req, res, next) => {
  try {
    const resource = await getById("resources", req.params.id);
    if (!resource) throw notFound("报表不存在");
    if (!isUrlLike(resource.url)) throw badRequest("URL 不合法，不能发布");
    await pool.query("UPDATE resources SET publish_status='已发布', published_at=COALESCE(published_at,NOW()) WHERE id=?", [req.params.id]);
    await audit(req, "发布报表", "报表资源", resource.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/resources/:id/disable", async (req, res, next) => {
  try {
    const resource = await getById("resources", req.params.id);
    if (!resource) throw notFound("报表不存在");
    await pool.query("UPDATE resources SET publish_status='停用' WHERE id=?", [req.params.id]);
    await audit(req, "停用报表", "报表资源", resource.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/resources/:id/copy", async (req, res, next) => {
  try {
    const resource = await getById("resources", req.params.id);
    if (!resource) throw notFound("报表不存在");
    const id = uid("r");
    await pool.query(
      `INSERT INTO resources
       (id,name,resource_code,description,platform,url,open_type,embed_type,auth_config,fixed_params,dynamic_params,tags,business_line,owner,publish_status,searchable,favoritable,count_hot,sort)
       SELECT ?, CONCAT(name,' 副本'), CONCAT(resource_code,'_copy_',SUBSTRING(MD5(RAND()),1,4)), description, platform, url, open_type, embed_type, auth_config, fixed_params, dynamic_params, tags, business_line, owner, '草稿', searchable, favoritable, count_hot, sort + 1
       FROM resources WHERE id=?`,
      [id, req.params.id]
    );
    await audit(req, "复制报表", "报表资源", `${resource.name} 副本`);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/resources/:id", async (req, res, next) => {
  try {
    const resource = await getById("resources", req.params.id);
    if (!resource) throw notFound("报表不存在");
    const refs = await resourceReferences(req.params.id);
    if (refs.length) throw badRequest(`资源存在引用，不能删除：${refs.join("、")}`);
    await pool.query("DELETE FROM resources WHERE id=?", [req.params.id]);
    await audit(req, "删除报表", "报表资源", resource.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/menus", async (req, res, next) => {
  try {
    const item = normalizeMenu(req.body);
    assertRequired(item.name, "菜单名称必填");
    assertRequired(item.menu_code, "菜单编码必填");
    assertRequired(item.nav_id, "所属导航必填");
    if (item.parent_id) {
      const level = await menuLevel(item.parent_id);
      if (level >= 3) throw badRequest("MVP 仅支持三级菜单");
    }
    if (item.type === "报表页" && !item.resource_id) throw badRequest("报表页菜单必须绑定已发布报表");
    if (item.type === "外链" && !item.resource_id && !isUrlLike(item.external_url)) throw badRequest("外链菜单必须配置合法 URL 或绑定资源");
    const id = item.id || uid("m");
    await pool.query(
      `INSERT INTO menus
       (id,nav_id,parent_id,name,menu_code,type,resource_id,external_url,sort,status,show_in_menu,searchable,show_in_home,business_line,owner,description)
       VALUES (:id,:nav_id,:parent_id,:name,:menu_code,:type,:resource_id,:external_url,:sort,:status,:show_in_menu,:searchable,:show_in_home,:business_line,:owner,:description)
       ON DUPLICATE KEY UPDATE nav_id=VALUES(nav_id),parent_id=VALUES(parent_id),name=VALUES(name),type=VALUES(type),
       resource_id=VALUES(resource_id),external_url=VALUES(external_url),sort=VALUES(sort),status=VALUES(status),
       show_in_menu=VALUES(show_in_menu),searchable=VALUES(searchable),show_in_home=VALUES(show_in_home),
       business_line=VALUES(business_line),owner=VALUES(owner),description=VALUES(description)`,
      { ...item, id }
    );
    await audit(req, item.id ? "编辑菜单" : "新建菜单", "菜单", item.name);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/menus/:id/toggle", async (req, res, next) => {
  try {
    const menu = await getById("menus", req.params.id);
    if (!menu) throw notFound("菜单不存在");
    const status = menu.status === "启用" ? "停用" : "启用";
    await pool.query("UPDATE menus SET status=? WHERE id=?", [status, req.params.id]);
    await audit(req, `${status}菜单`, "菜单", menu.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/menus/:id", async (req, res, next) => {
  try {
    const menu = await getById("menus", req.params.id);
    if (!menu) throw notFound("菜单不存在");
    const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM menus WHERE parent_id=?", [req.params.id]);
    if (total > 0) throw badRequest("存在子菜单，不能直接删除");
    await pool.query("DELETE FROM menus WHERE id=?", [req.params.id]);
    await audit(req, "删除菜单", "菜单", menu.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/portal-groups", async (req, res, next) => {
  try {
    const item = normalizeGroup(req.body);
    assertRequired(item.name, "分组名称必填");
    assertRequired(item.group_code, "分组编码必填");
    const id = item.id || uid("g");
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `INSERT INTO portal_groups (id,name,group_code,type,nav_id,sort,display_limit,status,visible_role_ids)
         VALUES (:id,:name,:group_code,:type,:nav_id,:sort,:display_limit,:status,:visible_role_ids)
         ON DUPLICATE KEY UPDATE name=VALUES(name),type=VALUES(type),nav_id=VALUES(nav_id),sort=VALUES(sort),
         display_limit=VALUES(display_limit),status=VALUES(status),visible_role_ids=VALUES(visible_role_ids)`,
        { ...item, id }
      );
      await conn.query("DELETE FROM portal_group_resources WHERE group_id=?", [id]);
      for (const [index, resourceId] of item.resource_ids.entries()) {
        await conn.query("INSERT INTO portal_group_resources (group_id, resource_id, sort) VALUES (?,?,?)", [id, resourceId, (index + 1) * 10]);
      }
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    await audit(req, item.id ? "编辑首页分组" : "新增首页分组", "门户分组", item.name);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/recommendations", async (req, res, next) => {
  try {
    const item = normalizeRecommendation(req.body);
    assertRequired(item.title, "推荐标题必填");
    assertRequired(item.resource_id, "推荐资源必填");
    const resource = await getById("resources", item.resource_id);
    if (!resource || resource.publish_status !== "已发布") throw badRequest("推荐位只能选择已发布资源");
    const id = item.id || uid("rec");
    await pool.query(
      `INSERT INTO recommendations (id,title,resource_id,summary,position,sort,start_at,end_at,status)
       VALUES (:id,:title,:resource_id,:summary,:position,:sort,:start_at,:end_at,:status)
       ON DUPLICATE KEY UPDATE title=VALUES(title),resource_id=VALUES(resource_id),summary=VALUES(summary),
       position=VALUES(position),sort=VALUES(sort),start_at=VALUES(start_at),end_at=VALUES(end_at),status=VALUES(status)`,
      { ...item, id }
    );
    await audit(req, item.id ? "编辑推荐位" : "新增推荐位", "推荐位", item.title);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/roles", async (req, res, next) => {
  try {
    const item = normalizeRole(req.body);
    assertRequired(item.name, "角色名称必填");
    assertRequired(item.role_code, "角色编码必填");
    const id = item.id || uid("role");
    if (!(await hasEffectiveRoleManager({ ...item, id }))) throw badRequest("至少保留一个有效平台管理员，避免系统无人可管");
    await pool.query(
      `INSERT INTO roles (id,name,role_code,description,status,ops,nav_ids,menu_ids,resource_ids,group_ids)
       VALUES (:id,:name,:role_code,:description,:status,:ops,:nav_ids,:menu_ids,:resource_ids,:group_ids)
       ON DUPLICATE KEY UPDATE name=VALUES(name),description=VALUES(description),status=VALUES(status),
       ops=VALUES(ops),nav_ids=VALUES(nav_ids),menu_ids=VALUES(menu_ids),resource_ids=VALUES(resource_ids),group_ids=VALUES(group_ids)`,
      { ...item, id }
    );
    await audit(req, item.id ? "编辑角色授权" : "新增角色", "角色", item.name);
    res.json({ ok: true, id });
  } catch (error) {
    next(error);
  }
});

app.post("/api/users/:id/roles", async (req, res, next) => {
  try {
    const user = await getById("users", req.params.id);
    if (!user) throw notFound("用户不存在");
    const roleIds = req.body.roleIds || [];
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query("DELETE FROM user_roles WHERE user_id=?", [req.params.id]);
      for (const roleId of roleIds) {
        await conn.query("INSERT INTO user_roles (user_id, role_id) VALUES (?,?)", [req.params.id, roleId]);
      }
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    await audit(req, "调整用户角色", "用户", user.name);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/settings", async (req, res, next) => {
  try {
    for (const [key, value] of Object.entries(req.body)) {
      await pool.query(
        "INSERT INTO settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)",
        [key, JSON.stringify(value)]
      );
    }
    await audit(req, "保存系统配置", "设置", Object.keys(req.body).join(","));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/favorites/toggle", async (req, res, next) => {
  try {
    const { userId, resourceId, source = "门户" } = req.body;
    const resource = await getById("resources", resourceId);
    const state = await loadState(userId);
    if (!canAccessResource(state, resourceId) || !resource?.favoritable) throw badRequest("当前报表不可收藏");
    const [[favorite]] = await pool.query("SELECT * FROM favorites WHERE user_id=? AND resource_id=?", [userId, resourceId]);
    if (favorite) {
      const status = favorite.status === "有效" ? "取消" : "有效";
      await pool.query("UPDATE favorites SET status=?, source=? WHERE id=?", [status, source, favorite.id]);
      res.json({ ok: true, status });
    } else {
      await pool.query("INSERT INTO favorites (id,user_id,resource_id,source,status) VALUES (?,?,?,?, '有效')", [uid("fav"), userId, resourceId, source]);
      res.json({ ok: true, status: "有效" });
    }
  } catch (error) {
    next(error);
  }
});

app.post("/api/access", async (req, res, next) => {
  try {
    const { userId, resourceId, source = "门户" } = req.body;
    const state = await loadState(userId);
    const resource = state.resources.find((item) => item.id === resourceId);
    let result = "成功";
    if (!resource) result = "配置异常";
    else if (resource.publishStatus === "停用") result = "已停用";
    else if (resource.publishStatus !== "已发布") result = "未发布";
    else if (!canAccessResource(state, resourceId)) result = "无权限";
    else if (!isUrlLike(resource.url)) result = "配置异常";
    await pool.query(
      "INSERT INTO access_logs (id,user_id,resource_id,source,open_type,result,client) VALUES (?,?,?,?,?,?,?)",
      [uid("log"), userId, resourceId || null, source, resource?.openType || "-", result, req.headers["user-agent"] || "unknown"]
    );
    res.json({ ok: true, result });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  res.status(status).json({ ok: false, message: error.message || "服务异常" });
});

initDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`BI Portal API listening on ${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start BI Portal API", error);
    process.exit(1);
  });

async function loadState(userId) {
  const [users] = await pool.query("SELECT * FROM users ORDER BY created_at");
  const [rolesRaw] = await pool.query("SELECT * FROM roles ORDER BY created_at");
  const [userRoles] = await pool.query("SELECT * FROM user_roles");
  const [navsRaw] = await pool.query("SELECT * FROM navs ORDER BY sort");
  const [resourcesRaw] = await pool.query("SELECT * FROM resources ORDER BY sort, updated_at DESC");
  const [menusRaw] = await pool.query("SELECT * FROM menus ORDER BY nav_id, parent_id, sort");
  const [groupsRaw] = await pool.query("SELECT * FROM portal_groups ORDER BY sort");
  const [groupResources] = await pool.query("SELECT * FROM portal_group_resources ORDER BY group_id, sort");
  const [recommendationsRaw] = await pool.query("SELECT * FROM recommendations ORDER BY sort");
  const [favoritesRaw] = await pool.query("SELECT * FROM favorites ORDER BY updated_at DESC");
  const [accessLogsRaw] = await pool.query("SELECT * FROM access_logs ORDER BY created_at DESC LIMIT 300");
  const [auditLogsRaw] = await pool.query("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200");
  const [settingsRaw] = await pool.query("SELECT * FROM settings");

  const roles = rolesRaw.map(mapRole);
  const state = {
    users: users.map((user) => ({ id: user.id, name: user.name, userCode: user.user_code, status: user.status, roleIds: userRoles.filter((item) => item.user_id === user.id).map((item) => item.role_id) })),
    roles,
    navs: navsRaw.map(mapNav),
    resources: resourcesRaw.map(mapResource),
    menus: menusRaw.map(mapMenu),
    groups: groupsRaw.map((group) => mapGroup(group, groupResources)),
    recommendations: recommendationsRaw.map(mapRecommendation),
    favorites: favoritesRaw.map(mapFavorite),
    accessLogs: accessLogsRaw.map(mapAccessLog),
    auditLogs: auditLogsRaw.map(mapAuditLog),
    settings: Object.fromEntries(settingsRaw.map((item) => [item.setting_key, parseJson(item.setting_value)]))
  };
  state.currentUser = state.users.find((item) => item.id === userId) || state.users[0];
  state.permissions = permissionSet(state, state.currentUser?.id);
  return state;
}

function permissionSet(state, userId) {
  const user = state.users.find((item) => item.id === userId);
  const result = { ops: [], navIds: [], menuIds: [], resourceIds: [], groupIds: [] };
  if (!user) return result;
  const activeRoles = state.roles.filter((role) => user.roleIds.includes(role.id) && role.status === "启用");
  for (const role of activeRoles) {
    for (const key of Object.keys(result)) result[key] = [...new Set(result[key].concat(role.permissions[key] || []))];
  }
  return result;
}

function canAccessResource(state, resourceId) {
  const resource = state.resources.find((item) => item.id === resourceId);
  return resource?.publishStatus === "已发布" && state.permissions.resourceIds.includes(resourceId);
}

async function audit(req, action, objectType, objectName, result = "成功") {
  const actor = req.query.actor || req.body.actor || "系统";
  await pool.query("INSERT INTO audit_logs (id,actor,action,object_type,object_name,result) VALUES (?,?,?,?,?,?)", [uid("audit"), actor, action, objectType, objectName, result]);
}

async function resourceReferences(resourceId) {
  const [rows] = await pool.query(
    `SELECT CONCAT('菜单:', name) AS ref FROM menus WHERE resource_id=?
     UNION ALL SELECT CONCAT('分组:', g.name) FROM portal_groups g JOIN portal_group_resources gr ON gr.group_id=g.id WHERE gr.resource_id=?
     UNION ALL SELECT CONCAT('推荐:', title) FROM recommendations WHERE resource_id=?`,
    [resourceId, resourceId, resourceId]
  );
  return rows.map((item) => item.ref);
}

async function getById(table, id) {
  const [[row]] = await pool.query(`SELECT * FROM ${table} WHERE id=?`, [id]);
  return row;
}

async function menuLevel(parentId) {
  let level = 1;
  let cursor = parentId;
  while (cursor) {
    const menu = await getById("menus", cursor);
    if (!menu) break;
    level += 1;
    cursor = menu.parent_id;
  }
  return level;
}

async function hasEffectiveRoleManager(nextRole) {
  const [roles] = await pool.query("SELECT id,status,ops FROM roles");
  const merged = roles.map((role) => role.id === nextRole.id ? { id: nextRole.id, status: nextRole.status, ops: nextRole.ops } : role);
  if (!merged.some((role) => role.id === nextRole.id)) merged.push(nextRole);
  const [users] = await pool.query("SELECT id,status FROM users");
  const [userRoles] = await pool.query("SELECT * FROM user_roles");
  return users.some((user) => {
    if (user.status !== "启用") return false;
    return userRoles.filter((item) => item.user_id === user.id).some((item) => {
      const role = merged.find((candidate) => candidate.id === item.role_id);
      return role?.status === "启用" && parseJson(role.ops).includes("role:manage");
    });
  });
}

function normalizeResource(body) {
  return {
    id: body.id || null,
    name: body.name?.trim(),
    resource_code: body.resourceCode?.trim() || body.resource_code?.trim(),
    description: body.description || "",
    platform: body.platform || "其他",
    url: body.url?.trim(),
    open_type: body.openType || body.open_type || "iframe",
    embed_type: body.embedType || body.embed_type || "直接 URL",
    auth_config: body.authConfig || body.auth_config || "",
    fixed_params: body.fixedParams || body.fixed_params || "",
    dynamic_params: body.dynamicParams || body.dynamic_params || "",
    tags: JSON.stringify(Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(/[,，]/).map((tag) => tag.trim()).filter(Boolean)),
    business_line: body.businessLine || body.business_line || "电商",
    owner: body.owner || "未指定",
    publish_status: body.publishStatus || body.publish_status || "草稿",
    searchable: bool(body.searchable, true),
    favoritable: bool(body.favoritable, true),
    count_hot: bool(body.countHot ?? body.count_hot, true),
    sort: Number(body.sort) || 100
  };
}

function normalizeNav(body) {
  return {
    id: body.id || null,
    name: body.name?.trim(),
    nav_code: body.navCode || body.nav_code,
    icon: body.icon || "▦",
    sort: Number(body.sort) || 100,
    status: body.status || "启用",
    is_default: bool(body.default ?? body.isDefault ?? body.is_default, false),
    landing: body.landing || "门户首页"
  };
}

function normalizeMenu(body) {
  return {
    id: body.id || null,
    nav_id: body.navId || body.nav_id,
    parent_id: body.parentId || body.parent_id || null,
    name: body.name?.trim(),
    menu_code: body.menuCode || body.menu_code,
    type: body.type || "目录",
    resource_id: body.resourceId || body.resource_id || null,
    external_url: body.externalUrl || body.external_url || "",
    sort: Number(body.sort) || 100,
    status: body.status || "启用",
    show_in_menu: bool(body.showInMenu ?? body.show_in_menu, true),
    searchable: bool(body.searchable, true),
    show_in_home: bool(body.showInHome ?? body.show_in_home, true),
    business_line: body.businessLine || body.business_line || "电商",
    owner: body.owner || "",
    description: body.description || ""
  };
}

function normalizeGroup(body) {
  return {
    id: body.id || null,
    name: body.name?.trim(),
    group_code: body.groupCode || body.group_code,
    type: body.type || "业务分组",
    nav_id: body.navId || body.nav_id || null,
    sort: Number(body.sort) || 100,
    display_limit: Number(body.limit || body.displayLimit || body.display_limit) || 8,
    status: body.status || "启用",
    visible_role_ids: JSON.stringify(body.visibleRoleIds || body.visible_role_ids || []),
    resource_ids: body.resourceIds || body.resource_ids || []
  };
}

function normalizeRecommendation(body) {
  return {
    id: body.id || null,
    title: body.title?.trim(),
    resource_id: body.resourceId || body.resource_id,
    summary: body.summary || "",
    position: body.position || "首页首屏",
    sort: Number(body.sort) || 100,
    start_at: body.startAt || body.start_at || null,
    end_at: body.endAt || body.end_at || null,
    status: body.status || "启用"
  };
}

function normalizeRole(body) {
  return {
    id: body.id || null,
    name: body.name?.trim(),
    role_code: body.roleCode || body.role_code,
    description: body.description || "",
    status: body.status || "启用",
    ops: JSON.stringify(body.ops || body.permissions?.ops || []),
    nav_ids: JSON.stringify(body.navIds || body.permissions?.navIds || []),
    menu_ids: JSON.stringify(body.menuIds || body.permissions?.menuIds || []),
    resource_ids: JSON.stringify(body.resourceIds || body.permissions?.resourceIds || []),
    group_ids: JSON.stringify(body.groupIds || body.permissions?.groupIds || [])
  };
}

function mapRole(row) {
  return {
    id: row.id,
    name: row.name,
    roleCode: row.role_code,
    description: row.description,
    status: row.status,
    permissions: {
      ops: parseJson(row.ops),
      navIds: parseJson(row.nav_ids),
      menuIds: parseJson(row.menu_ids),
      resourceIds: parseJson(row.resource_ids),
      groupIds: parseJson(row.group_ids)
    }
  };
}

function mapNav(row) {
  return { id: row.id, name: row.name, navCode: row.nav_code, icon: row.icon, sort: row.sort, status: row.status, default: Boolean(row.is_default), landing: row.landing, updatedAt: row.updated_at };
}

function mapResource(row) {
  return {
    id: row.id,
    name: row.name,
    resourceCode: row.resource_code,
    description: row.description,
    platform: row.platform,
    url: row.url,
    openType: row.open_type,
    embedType: row.embed_type,
    authConfig: row.auth_config,
    fixedParams: row.fixed_params,
    dynamicParams: row.dynamic_params,
    tags: parseJson(row.tags),
    businessLine: row.business_line,
    owner: row.owner,
    publishStatus: row.publish_status,
    searchable: Boolean(row.searchable),
    favoritable: Boolean(row.favoritable),
    countHot: Boolean(row.count_hot),
    sort: row.sort,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at
  };
}

function mapMenu(row) {
  return {
    id: row.id,
    navId: row.nav_id,
    parentId: row.parent_id,
    name: row.name,
    menuCode: row.menu_code,
    type: row.type,
    resourceId: row.resource_id,
    externalUrl: row.external_url,
    sort: row.sort,
    status: row.status,
    showInMenu: Boolean(row.show_in_menu),
    searchable: Boolean(row.searchable),
    showInHome: Boolean(row.show_in_home),
    businessLine: row.business_line,
    owner: row.owner,
    description: row.description
  };
}

function mapGroup(row, groupResources) {
  return {
    id: row.id,
    name: row.name,
    groupCode: row.group_code,
    type: row.type,
    navId: row.nav_id,
    sort: row.sort,
    limit: row.display_limit,
    status: row.status,
    visibleRoleIds: parseJson(row.visible_role_ids),
    resourceIds: groupResources.filter((item) => item.group_id === row.id).map((item) => item.resource_id)
  };
}

function mapRecommendation(row) {
  return { id: row.id, title: row.title, resourceId: row.resource_id, summary: row.summary, position: row.position, sort: row.sort, startAt: row.start_at, endAt: row.end_at, status: row.status };
}

function mapFavorite(row) {
  return { id: row.id, userId: row.user_id, resourceId: row.resource_id, source: row.source, status: row.status, createdAt: row.created_at };
}

function mapAccessLog(row) {
  return { id: row.id, userId: row.user_id, resourceId: row.resource_id, source: row.source, openType: row.open_type, result: row.result, client: row.client, createdAt: row.created_at };
}

function mapAuditLog(row) {
  return { id: row.id, actor: row.actor, action: row.action, objectType: row.object_type, objectName: row.object_name, result: row.result, createdAt: row.created_at };
}

function parseJson(value) {
  if (Array.isArray(value) || typeof value === "number") return value;
  if (value && typeof value === "object") return value;
  try {
    return JSON.parse(value || "[]");
  } catch {
    return [];
  }
}

function bool(value, fallback = false) {
  if (value === undefined || value === null || value === "") return fallback ? 1 : 0;
  return value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;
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

function assertRequired(value, message) {
  if (!value) throw badRequest(message);
}

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function notFound(message) {
  const error = new Error(message);
  error.status = 404;
  return error;
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
