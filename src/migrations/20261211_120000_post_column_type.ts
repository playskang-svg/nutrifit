import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-d1-sqlite'

// Additive: posts.column_type (TIP|QUESTION|GLP1|COMPARE, nullable) for /columns?category=.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts\` ADD \`column_type\` text;`)
  await db.run(sql`CREATE INDEX \`posts_column_type_idx\` ON \`posts\` (\`column_type\`);`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_column_type\` text;`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_column_type_idx\` ON \`_posts_v\` (\`version_column_type\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`posts_column_type_idx\`;`)
  await db.run(sql`ALTER TABLE \`posts\` DROP COLUMN \`column_type\`;`)
  await db.run(sql`DROP INDEX \`_posts_v_version_version_column_type_idx\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` DROP COLUMN \`version_column_type\`;`)
}
