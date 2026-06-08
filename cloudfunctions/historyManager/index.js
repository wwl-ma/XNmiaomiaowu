const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID;
  const { action } = event;

  // 删除单条历史记录
  if (action === 'delete') {
    const id = event.id;
    try {
      // 云函数有管理员权限，可直接删除
      await db.collection('random_history').doc(id).remove();
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  // 清空当前用户的所有历史记录
  if (action === 'clearAll') {
    try {
      // 查询所有属于当前用户的历史记录（兼容 openid 和 _openid）
      const res = await db.collection('random_history')
        .where(_.or([{ openid }, { _openid: openid }]))
        .get();
      const ids = res.data.map(item => item._id);
      if (ids.length === 0) return { cleared: 0 };
      // 分批删除（最多100条一批）
      const MAX_LIMIT = 100;
      for (let i = 0; i < ids.length; i += MAX_LIMIT) {
        const batch = ids.slice(i, i + MAX_LIMIT);
        await Promise.all(batch.map(id => db.collection('random_history').doc(id).remove()));
      }
      return { cleared: ids.length };
    } catch (err) {
      return { error: err.message };
    }
  }

  return { error: '未知操作' };
};