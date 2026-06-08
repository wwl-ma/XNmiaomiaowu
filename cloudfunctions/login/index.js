const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  
  // 如果 openid 不存在（非微信环境或环境配置错误），直接返回错误
  if (!openid) {
    return { error: '无法获取 openid，请检查云环境是否已开通且调用来源为小程序' };
  }

  try {
    const userRes = await db.collection('users').where({ openid }).get();
    if (userRes.data.length === 0) {
      await db.collection('users').add({
        data: {
          openid,
          nickname: '微信用户',
          avatarUrl: '',
          signature: '',
          createTime: new Date()
        }
      });
    }
    return { openid };
  } catch (err) {
    return { error: err.message };
  }
};