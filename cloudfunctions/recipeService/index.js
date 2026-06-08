const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID;
  const { action } = event;

  // 随机点餐
  if (action === 'random') {
    const { type, count, categoryId } = event;
    const realCount = Math.min(count || 1, type === 0 ? 10 : 5);
    let query = db.collection('recipes').where({ isPublic: true });

    if (type === 0) {
      const feastCats = await db.collection('recipe_category').where({ type: 1 }).get();
      const feastIds = feastCats.data.map(c => c._id);
      if (feastIds.length) query = query.where({ categoryId: db.command.nin(feastIds) });
    } else {
      const feastCats = await db.collection('recipe_category').where({ type: 1 }).get();
      const feastIds = feastCats.data.map(c => c._id);
      if (feastIds.length) query = query.where({ categoryId: db.command.in(feastIds) });
    }
    if (categoryId) query = query.where({ categoryId });

    const allRecipes = await query.get();
    if (allRecipes.data.length === 0) return { error: '暂无可用菜谱' };

    const shuffled = allRecipes.data.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, realCount);

    await db.collection('random_history').add({
      data: {
        openid,
        type,
        content: JSON.stringify(selected.map(r => r._id)),
        remark: `随机${type === 0 ? '家常菜' : '大餐'} ${realCount} 道`,
        createTime: new Date()
      }
    });
    return { data: selected };
  }

  // 随机历史
  if (action === 'randomHistory') {
    const history = await db.collection('random_history').where({ openid }).orderBy('createTime', 'desc').limit(10).get();
    const ids = [];
    history.data.forEach(h => ids.push(...JSON.parse(h.content)));
    const recipes = await db.collection('recipes').where({ _id: db.command.in(ids) }).get();
    const map = {};
    recipes.data.forEach(r => map[r._id] = r);
    history.data.forEach(h => { h.recipes = JSON.parse(h.content).map(id => map[id]).filter(Boolean); });
    return { data: history.data };
  }

  // 删除菜谱
  if (action === 'deleteRecipe') {
    const id = event.id;
    try {
      await db.collection('recipes').doc(id).remove();
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return { error: '未知操作' };
};