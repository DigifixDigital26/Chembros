import { getSupabase } from '../config/db.js';
import AppError from '../utils/AppError.js';

const table = () => getSupabase().from('Publication');
function visible(query, admin) {
  return admin ? query : query.eq('status', 'published').lte('publishAt', new Date().toISOString());
}
async function rows(query) {
  const { data, error } = await query;
  if (error?.code === '23505') throw new AppError('This slug is already in use. Choose another slug.', 409);
  if (error) throw error;
  return data;
}

export default {
  async list(kind, admin = false) {
    const result = [];
    // Stay below PostgREST's row cap, even for the admin search.
    for (;;) {
      const page = await rows(
        visible(
          table()
            .select(
              admin
                ? '*'
                : 'id,kind,slug,title,summary,coverAlt,publishAt,startsAt,endsAt,timeZone,venue,onlineUrl,registrationUrl,updatedAt'
            )
            .eq('kind', kind),
          admin
        )
          .order(admin ? 'updatedAt' : 'publishAt', { ascending: false })
          .order('id')
          .range(result.length, result.length + 199)
      );
      result.push(...page);
      if (page.length < 200) return result;
    }
  },
  async find(kind, key, admin = false) {
    const [item] = await rows(
      visible(
        table()
          .select('*')
          .eq('kind', kind)
          .eq(admin ? 'id' : 'slug', key),
        admin
      )
    );
    if (!item) throw new AppError('Publication not found.', 404);
    return item;
  },
  async save(data, previous) {
    const query = previous
      ? table().update(data).eq('id', previous.id).eq('updatedAt', previous.updatedAt)
      : table().insert(data);
    const [item] = await rows(query.select());
    if (!item) throw new AppError('This record changed. Reload before saving.', 409);
    return item;
  },
  async remove(item) {
    const [removed] = await rows(table().delete().eq('id', item.id).eq('updatedAt', item.updatedAt).select());
    if (!removed) throw new AppError('This record changed. Reload before deleting.', 409);
  }
};
