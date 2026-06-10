const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "habits.json");

loadEnvFile();

const storageDriver = (process.env.STORAGE_DRIVER || "json").toLowerCase();
let mysqlPool = null;
let mysql2Available = null;

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) {
    return;
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      return;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      return;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  });
}

function cryptoId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function createStarterHabits() {
  const today = todayIso();

  return [
    {
      id: cryptoId(),
      name: "Morning study",
      category: "College",
      color: "#1a73e8",
      target: "45 min",
      createdAt: today,
      completions: { [today]: true }
    },
    {
      id: cryptoId(),
      name: "Drink water",
      category: "Health",
      color: "#0f9d58",
      target: "8 glasses",
      createdAt: today,
      completions: {}
    },
    {
      id: cryptoId(),
      name: "Read notes",
      category: "Learning",
      color: "#fbbc04",
      target: "20 min",
      createdAt: today,
      completions: {}
    }
  ];
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(createStarterHabits(), null, 2));
  }
}

function readJsonHabits() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeJsonHabits(habits) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(habits, null, 2));
}

async function getMysqlPool() {
  if (mysqlPool) {
    return mysqlPool;
  }

  let mysql;
  try {
    mysql = require("mysql2/promise");
    mysql2Available = true;
  } catch (error) {
    mysql2Available = false;
    throw new Error("mysql2 package is missing. Using MySQL CLI fallback.");
  }

  mysqlPool = mysql.createPool({
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "habitflow_db",
    waitForConnections: true,
    connectionLimit: 10
  });

  return mysqlPool;
}

function mysqlCliPath() {
  return process.env.MYSQL_CLI_PATH || "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe";
}

function mysqlCliArgs(extraArgs = []) {
  const args = [
    "-h",
    process.env.MYSQL_HOST || "localhost",
    "-P",
    String(process.env.MYSQL_PORT || 3306),
    "-u",
    process.env.MYSQL_USER || "root"
  ];

  if (process.env.MYSQL_PASSWORD) {
    args.push(`-p${process.env.MYSQL_PASSWORD}`);
  }

  return [...args, ...extraArgs];
}

function runMysqlCli(extraArgs, inputSql) {
  return new Promise((resolve, reject) => {
    const child = execFile(mysqlCliPath(), mysqlCliArgs(extraArgs), (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr.trim() || error.message));
        return;
      }

      resolve(stdout);
    });

    if (inputSql) {
      child.stdin.write(inputSql);
    }
    child.stdin.end();
  });
}

function sqlEscape(value) {
  if (value === null || value === undefined) {
    return "NULL";
  }

  return `'${String(value).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
}

async function runMysqlQuery(sql) {
  const database = process.env.MYSQL_DATABASE || "habitflow_db";
  const output = await runMysqlCli(["--batch", "--raw", "--skip-column-names", database, "-e", sql]);
  return output
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map(line => line.split("\t"));
}

function mapMysqlRowsToHabits(rows) {
  const habitsById = new Map();

  rows.forEach(row => {
    if (!habitsById.has(row.id)) {
      habitsById.set(row.id, {
        id: row.id,
        name: row.name,
        category: row.category,
        color: row.color,
        target: row.target || "",
        createdAt: row.createdAt,
        completions: {}
      });
    }

    if (row.completionDate) {
      habitsById.get(row.id).completions[row.completionDate] = true;
    }
  });

  return [...habitsById.values()];
}

async function seedMysqlIfEmpty() {
  if (mysql2Available === false) {
    const rows = await runMysqlQuery("SELECT COUNT(*) FROM habits");
    const total = Number(rows[0]?.[0] || 0);

    if (total > 0) {
      return;
    }

    const starterHabits = createStarterHabits();
    for (const habit of starterHabits) {
      await runMysqlQuery(`
        INSERT INTO habits (id, name, category, color, target, created_at)
        VALUES (${sqlEscape(habit.id)}, ${sqlEscape(habit.name)}, ${sqlEscape(habit.category)}, ${sqlEscape(habit.color)}, ${sqlEscape(habit.target)}, ${sqlEscape(habit.createdAt)})
      `);

      for (const date of Object.keys(habit.completions)) {
        await runMysqlQuery(`
          INSERT INTO habit_completions (habit_id, completion_date)
          VALUES (${sqlEscape(habit.id)}, ${sqlEscape(date)})
        `);
      }
    }
    return;
  }

  const pool = await getMysqlPool();
  const [rows] = await pool.execute("SELECT COUNT(*) AS total FROM habits");

  if (rows[0].total > 0) {
    return;
  }

  const starterHabits = createStarterHabits();
  for (const habit of starterHabits) {
    await pool.execute(
      "INSERT INTO habits (id, name, category, color, target, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [habit.id, habit.name, habit.category, habit.color, habit.target, habit.createdAt]
    );

    for (const date of Object.keys(habit.completions)) {
      await pool.execute(
        "INSERT INTO habit_completions (habit_id, completion_date) VALUES (?, ?)",
        [habit.id, date]
      );
    }
  }
}

async function initializeStorage() {
  if (storageDriver === "mysql") {
    try {
      await getMysqlPool();
    } catch (error) {
      mysql2Available = false;
    }

    await seedMysqlIfEmpty();
    return;
  }

  ensureDataFile();
}

async function getHabits() {
  if (storageDriver === "mysql") {
    if (mysql2Available === false) {
      const rows = await runMysqlQuery(`
        SELECT
          h.id,
          h.name,
          h.category,
          h.color,
          IFNULL(h.target, ''),
          DATE_FORMAT(h.created_at, '%Y-%m-%d'),
          IFNULL(DATE_FORMAT(c.completion_date, '%Y-%m-%d'), '')
        FROM habits h
        LEFT JOIN habit_completions c ON c.habit_id = h.id
        ORDER BY h.created_at ASC, h.name ASC
      `);

      return mapMysqlRowsToHabits(rows.map(row => ({
        id: row[0],
        name: row[1],
        category: row[2],
        color: row[3],
        target: row[4],
        createdAt: row[5],
        completionDate: row[6] || null
      })));
    }

    const pool = await getMysqlPool();
    const [rows] = await pool.execute(`
      SELECT
        h.id,
        h.name,
        h.category,
        h.color,
        h.target,
        DATE_FORMAT(h.created_at, '%Y-%m-%d') AS createdAt,
        DATE_FORMAT(c.completion_date, '%Y-%m-%d') AS completionDate
      FROM habits h
      LEFT JOIN habit_completions c ON c.habit_id = h.id
      ORDER BY h.created_at ASC, h.name ASC
    `);

    return mapMysqlRowsToHabits(rows);
  }

  return readJsonHabits();
}

async function createHabit(data) {
  const habit = {
    id: cryptoId(),
    name: data.name,
    category: data.category || "Personal",
    target: data.target || "",
    color: data.color || "#1a73e8",
    createdAt: todayIso(),
    completions: {}
  };

  if (storageDriver === "mysql") {
    if (mysql2Available === false) {
      await runMysqlQuery(`
        INSERT INTO habits (id, name, category, color, target, created_at)
        VALUES (${sqlEscape(habit.id)}, ${sqlEscape(habit.name)}, ${sqlEscape(habit.category)}, ${sqlEscape(habit.color)}, ${sqlEscape(habit.target)}, ${sqlEscape(habit.createdAt)})
      `);
      return habit;
    }

    const pool = await getMysqlPool();
    await pool.execute(
      "INSERT INTO habits (id, name, category, color, target, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [habit.id, habit.name, habit.category, habit.color, habit.target, habit.createdAt]
    );
    return habit;
  }

  const habits = readJsonHabits();
  habits.push(habit);
  writeJsonHabits(habits);
  return habit;
}

async function deleteHabit(habitId) {
  if (storageDriver === "mysql") {
    if (mysql2Available === false) {
      const rows = await runMysqlQuery(`SELECT COUNT(*) FROM habits WHERE id = ${sqlEscape(habitId)}`);
      const exists = Number(rows[0]?.[0] || 0) > 0;

      if (!exists) {
        return false;
      }

      await runMysqlQuery(`DELETE FROM habits WHERE id = ${sqlEscape(habitId)}`);
      return true;
    }

    const pool = await getMysqlPool();
    const [result] = await pool.execute("DELETE FROM habits WHERE id = ?", [habitId]);
    return result.affectedRows > 0;
  }

  const habits = readJsonHabits();
  const filteredHabits = habits.filter(habit => habit.id !== habitId);
  writeJsonHabits(filteredHabits);
  return filteredHabits.length !== habits.length;
}

async function toggleHabitCompletion(habitId, date) {
  if (storageDriver === "mysql") {
    if (mysql2Available === false) {
      const habits = await runMysqlQuery(`SELECT COUNT(*) FROM habits WHERE id = ${sqlEscape(habitId)}`);
      if (Number(habits[0]?.[0] || 0) === 0) {
        return null;
      }

      const existing = await runMysqlQuery(`
        SELECT COUNT(*) FROM habit_completions
        WHERE habit_id = ${sqlEscape(habitId)} AND completion_date = ${sqlEscape(date)}
      `);

      if (Number(existing[0]?.[0] || 0) > 0) {
        await runMysqlQuery(`
          DELETE FROM habit_completions
          WHERE habit_id = ${sqlEscape(habitId)} AND completion_date = ${sqlEscape(date)}
        `);
      } else {
        await runMysqlQuery(`
          INSERT INTO habit_completions (habit_id, completion_date)
          VALUES (${sqlEscape(habitId)}, ${sqlEscape(date)})
        `);
      }

      const habitsAfterUpdate = await getHabits();
      return habitsAfterUpdate.find(habit => habit.id === habitId) || null;
    }

    const pool = await getMysqlPool();
    const [habits] = await pool.execute("SELECT id FROM habits WHERE id = ?", [habitId]);
    if (!habits.length) {
      return null;
    }

    const [existing] = await pool.execute(
      "SELECT habit_id FROM habit_completions WHERE habit_id = ? AND completion_date = ?",
      [habitId, date]
    );

    if (existing.length) {
      await pool.execute(
        "DELETE FROM habit_completions WHERE habit_id = ? AND completion_date = ?",
        [habitId, date]
      );
    } else {
      await pool.execute(
        "INSERT INTO habit_completions (habit_id, completion_date) VALUES (?, ?)",
        [habitId, date]
      );
    }

    const habitsAfterUpdate = await getHabits();
    return habitsAfterUpdate.find(habit => habit.id === habitId) || null;
  }

  const habits = readJsonHabits();
  const habit = habits.find(item => item.id === habitId);

  if (!habit) {
    return null;
  }

  habit.completions[date] = !habit.completions[date];
  if (!habit.completions[date]) {
    delete habit.completions[date];
  }

  writeJsonHabits(habits);
  return habit;
}

module.exports = {
  initializeStorage,
  getHabits,
  createHabit,
  deleteHabit,
  toggleHabitCompletion,
  storageDriver
};
