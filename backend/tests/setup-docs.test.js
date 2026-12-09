const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const readmePath = path.resolve(__dirname, "../../README.md");
const migrationsPath = path.resolve(__dirname, "../../supabase/migrations");

test("README lists existing-database migrations in timestamp order", () => {
  const readme = fs.readFileSync(readmePath, "utf8");
  const sectionStart = readme.indexOf("**Existing coursework database:**");
  assert.notEqual(sectionStart, -1, "README must explain existing database setup");

  const sectionEnd = readme.indexOf("\n3.", sectionStart);
  assert.notEqual(sectionEnd, -1, "README setup instructions must continue after migrations");
  const migrationSection = readme.slice(sectionStart, sectionEnd);
  const documentedMigrations = Array.from(
    migrationSection.matchAll(/`([^`]+\.sql)`/g),
    ([, filePath]) => path.basename(filePath),
  );
  const migrationFiles = fs.readdirSync(migrationsPath)
    .filter((filePath) => filePath.endsWith(".sql"))
    .sort();

  assert.deepEqual(documentedMigrations, migrationFiles);
});
