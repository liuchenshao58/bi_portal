import mysql from "mysql2/promise";
import { seedData } from "./seed.js";

const {
  MYSQL_HOST = "mysql",
  MYSQL_PORT = "3306",
  MYSQL_DATABASE = "bi_portal",
  MYSQL_USER = "bi_user",
  MYSQL_PASSWORD = "bi_password"
} = process.env;

export const pool = mysql.createPool({
  host: MYSQL_HOST,
  port: Number(MYSQL_PORT),
  database: MYSQL_DATABASE,
  user: MYSQL_USER,
  password: MYSQL_PASSWORD,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
  multipleStatements: true,
  charset: "utf8mb4"
});

export async function initDatabase() {
  await pool.query(schemaSql);
  const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM users");
  if (total === 0) {
    await seedDatabase();
  }
}

export async function seedDatabase() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("SET FOREIGN_KEY_CHECKS=0");
    for (const table of [
      "access_logs",
      "audit_logs",
      "favorites",
      "recommendations",
      "portal_group_resources",
      "portal_groups",
      "menus",
      "resources",
      "user_roles",
      "roles",
      "users",
      "navs",
      "settings"
    ]) {
      await conn.query(`TRUNCATE TABLE ${table}`);
    }
    await conn.query("SET FOREIGN_KEY_CHECKS=1");

    await bulkInsert(conn, "users", seedData.users);
    await bulkInsert(conn, "roles", seedData.roles.map((role) => ({
      ...role,
      ops: JSON.stringify(role.ops),
      nav_ids: JSON.stringify(role.nav_ids),
      menu_ids: JSON.stringify(role.menu_ids),
      resource_ids: JSON.stringify(role.resource_ids),
      group_ids: JSON.stringify(role.group_ids)
    })));
    await bulkInsert(conn, "user_roles", seedData.user_roles);
    await bulkInsert(conn, "navs", seedData.navs);
    await bulkInsert(conn, "resources", seedData.resources.map((item) => ({ ...item, tags: JSON.stringify(item.tags) })));
    await bulkInsert(conn, "menus", seedData.menus);
    await bulkInsert(conn, "portal_groups", seedData.portal_groups.map((item) => ({ ...item, visible_role_ids: JSON.stringify(item.visible_role_ids) })));
    await bulkInsert(conn, "portal_group_resources", seedData.portal_group_resources);
    await bulkInsert(conn, "recommendations", seedData.recommendations);
    await bulkInsert(conn, "favorites", seedData.favorites);
    await bulkInsert(conn, "access_logs", seedData.access_logs);
    await bulkInsert(conn, "audit_logs", seedData.audit_logs);
    await bulkInsert(conn, "settings", seedData.settings);

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function bulkInsert(conn, table, rows) {
  if (!rows.length) return;
  const columns = Object.keys(rows[0]);
  const values = rows.map((row) => columns.map((column) => row[column] ?? null));
  const placeholders = values.map(() => `(${columns.map(() => "?").join(",")})`).join(",");
  await conn.query(`INSERT INTO ${table} (${columns.join(",")}) VALUES ${placeholders}`, values.flat());
}

const schemaSql = `
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  user_code VARCHAR(80) NOT NULL UNIQUE,
  status ENUM('启用','停用') NOT NULL DEFAULT '启用',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roles (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  role_code VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(500),
  status ENUM('启用','停用') NOT NULL DEFAULT '启用',
  ops JSON NOT NULL,
  nav_ids JSON NOT NULL,
  menu_ids JSON NOT NULL,
  resource_ids JSON NOT NULL,
  group_ids JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id VARCHAR(64) NOT NULL,
  role_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS navs (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  nav_code VARCHAR(80) NOT NULL UNIQUE,
  icon VARCHAR(20),
  sort INT NOT NULL DEFAULT 100,
  status ENUM('启用','停用') NOT NULL DEFAULT '启用',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  landing VARCHAR(120) DEFAULT '门户首页',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resources (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  resource_code VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(1000),
  platform VARCHAR(80) NOT NULL,
  url VARCHAR(1000) NOT NULL,
  open_type ENUM('iframe','新窗口','当前页') NOT NULL DEFAULT 'iframe',
  embed_type ENUM('直接 URL','拼接 token','SSO 透传') NOT NULL DEFAULT '直接 URL',
  auth_config VARCHAR(1000),
  fixed_params VARCHAR(1000),
  dynamic_params VARCHAR(1000),
  tags JSON NOT NULL,
  business_line VARCHAR(80) NOT NULL,
  owner VARCHAR(80) NOT NULL,
  publish_status ENUM('草稿','已发布','停用') NOT NULL DEFAULT '草稿',
  searchable TINYINT(1) NOT NULL DEFAULT 1,
  favoritable TINYINT(1) NOT NULL DEFAULT 1,
  count_hot TINYINT(1) NOT NULL DEFAULT 1,
  sort INT NOT NULL DEFAULT 100,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  published_at DATETIME NULL,
  INDEX idx_resources_status (publish_status),
  INDEX idx_resources_biz (business_line)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS menus (
  id VARCHAR(64) PRIMARY KEY,
  nav_id VARCHAR(64) NOT NULL,
  parent_id VARCHAR(64),
  name VARCHAR(120) NOT NULL,
  menu_code VARCHAR(120) NOT NULL,
  type ENUM('目录','报表页','外链') NOT NULL DEFAULT '目录',
  resource_id VARCHAR(64),
  external_url VARCHAR(1000),
  sort INT NOT NULL DEFAULT 100,
  status ENUM('启用','停用') NOT NULL DEFAULT '启用',
  show_in_menu TINYINT(1) NOT NULL DEFAULT 1,
  searchable TINYINT(1) NOT NULL DEFAULT 1,
  show_in_home TINYINT(1) NOT NULL DEFAULT 1,
  business_line VARCHAR(80) NOT NULL,
  owner VARCHAR(80),
  description VARCHAR(1000),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_menu_parent_code (parent_id, menu_code),
  CONSTRAINT fk_menus_nav FOREIGN KEY (nav_id) REFERENCES navs(id),
  CONSTRAINT fk_menus_parent FOREIGN KEY (parent_id) REFERENCES menus(id) ON DELETE RESTRICT,
  CONSTRAINT fk_menus_resource FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE SET NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS portal_groups (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  group_code VARCHAR(120) NOT NULL UNIQUE,
  type ENUM('业务分组','推荐分组','快捷入口分组') NOT NULL DEFAULT '业务分组',
  nav_id VARCHAR(64),
  sort INT NOT NULL DEFAULT 100,
  display_limit INT NOT NULL DEFAULT 8,
  status ENUM('启用','停用') NOT NULL DEFAULT '启用',
  visible_role_ids JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_groups_nav FOREIGN KEY (nav_id) REFERENCES navs(id) ON DELETE SET NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS portal_group_resources (
  group_id VARCHAR(64) NOT NULL,
  resource_id VARCHAR(64) NOT NULL,
  sort INT NOT NULL DEFAULT 100,
  PRIMARY KEY (group_id, resource_id),
  CONSTRAINT fk_group_resources_group FOREIGN KEY (group_id) REFERENCES portal_groups(id) ON DELETE CASCADE,
  CONSTRAINT fk_group_resources_resource FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS recommendations (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  resource_id VARCHAR(64) NOT NULL,
  summary VARCHAR(500),
  position VARCHAR(80) NOT NULL DEFAULT '首页首屏',
  sort INT NOT NULL DEFAULT 100,
  start_at DATETIME NULL,
  end_at DATETIME NULL,
  status ENUM('启用','停用') NOT NULL DEFAULT '启用',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_recommendations_resource FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE RESTRICT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS favorites (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  resource_id VARCHAR(64) NOT NULL,
  source VARCHAR(80),
  status ENUM('有效','取消') NOT NULL DEFAULT '有效',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_favorite_user_resource (user_id, resource_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_resource FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS access_logs (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  resource_id VARCHAR(64),
  source VARCHAR(80) NOT NULL,
  open_type VARCHAR(40),
  result VARCHAR(40) NOT NULL,
  client VARCHAR(200),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_access_created (created_at),
  INDEX idx_access_resource (resource_id),
  CONSTRAINT fk_access_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_access_resource FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE SET NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  actor VARCHAR(80) NOT NULL,
  action VARCHAR(80) NOT NULL,
  object_type VARCHAR(80) NOT NULL,
  object_name VARCHAR(160) NOT NULL,
  result VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value JSON NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
`;
