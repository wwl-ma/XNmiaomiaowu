const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const categories = [
    { name: '汤类', type: 0, sortOrder: 1 },
    { name: '菜品', type: 0, sortOrder: 2 },
    { name: '主食', type: 0, sortOrder: 3 },
    { name: '甜点', type: 0, sortOrder: 4 },
    { name: '大餐', type: 1, sortOrder: 5 }
  ];
  const catIds = {};
  for (let c of categories) {
    const res = await db.collection('recipe_category').add({ data: c });
    catIds[c.name] = res._id;
  }

  const storeRes = await db.collection('dining_stores').add({
    data: { storeName: '海底捞火锅(中山路店)', brand: '海底捞', address: '中山路88号' }
  });
  const storeId = storeRes._id;

  const recipes = [
    { name: '番茄蛋汤', categoryId: catIds['汤类'], imageUrl: '', description: '酸甜可口', isPublic: true, createTime: new Date() },
    { name: '宫保鸡丁', categoryId: catIds['菜品'], imageUrl: '', description: '经典川菜', isPublic: true, createTime: new Date() },
    { name: '海底捞自选套餐', categoryId: catIds['大餐'], storeId, imageUrl: '', description: '门店套餐', isPublic: true, createTime: new Date() }
  ];
  for (let r of recipes) {
    await db.collection('recipes').add({ data: r });
  }
  return { success: true };
};