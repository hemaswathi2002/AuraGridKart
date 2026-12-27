import { withTransaction } from '@auragrid/shared';
import { slugify } from '../services/product.service';
import { log, pool } from './pool';
import { categories, products } from './seed-data';

/** Idempotent: inserts only what is missing, never overwrites admin edits. */
export async function seed(): Promise<void> {
  const added = await withTransaction(pool, async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(727002)');
    for (const [i, [slug, name]] of categories.entries()) {
      await db.query(
        'INSERT INTO catalog.categories (slug, name, sort_order) VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING',
        [slug, name, i],
      );
    }
    let count = 0;
    for (const [i, [category, , brand, name, price, mrp, h1, h2]] of products.entries()) {
      const slug = slugify(name);
      // Ratings and counts are deterministic demo values, not real reviews.
      const res = await db.query(
        `INSERT INTO catalog.products (category_id, name, slug, description, highlights, brand, price, mrp, stock,
           rating, rating_count, delivery_days, created_at)
         SELECT id, $2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now() - ($13 || ' hours')::interval
         FROM catalog.categories WHERE slug = $1
         ON CONFLICT (slug) DO NOTHING RETURNING id`,
        [
          category, name, slug,
          `${name} by ${brand}. ${h1}. ${h2}. Demo listing in the AuraGridKart learning store.`,
          [h1, h2, '7 day replacement'], brand, price * 100, mrp * 100,
          15 + ((i * 7) % 40), (38 + ((i * 3) % 11)) / 10, 40 + ((i * 137) % 900), 2 + (i % 4), String(i * 5),
        ],
      );
      if (res.rowCount) {
        await db.query('INSERT INTO catalog.product_images (product_id, url) VALUES ($1,$2)', [
          res.rows[0].id,
          `/placeholders/${slug}.svg`,
        ]);
        count++;
      }
    }
    return count;
  });
  log.info('catalog seed complete', { products_added: added });
}

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      log.error('seed failed', { error: String(err) });
      process.exit(1);
    });
}
