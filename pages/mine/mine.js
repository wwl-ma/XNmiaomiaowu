const db = wx.cloud.database();
const _ = db.command;
const { getCart, removeFromCart } = require('../../utils/cart');

function formatDate(date) {
  if (!date) return '';
  if (typeof date === 'string') return date.slice(0, 10);
  if (date instanceof Date) {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

Page({
  data: {
    userInfo: { avatarUrl: '', nickname: '未登录', createTime: '' },
    recipeCount: { upload: 0 },
    cartList: [],
    fireworkVisible: false
  },

  onShow() {
    this.loadPageData();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
  },

  async getOpenid() {
    let openid = wx.getStorageSync('openid');
    if (!openid) {
      try {
        const res = await wx.cloud.callFunction({ name: 'login' });
        openid = res.result.openid;
        wx.setStorageSync('openid', openid);
      } catch (e) {
        console.error('获取 openid 失败', e);
      }
    }
    return openid || '';
  },

  async loadPageData() {
    const openid = await this.getOpenid();
    if (!openid) return;

    try {
      const userRes = await db.collection('users').where({ openid }).get();
      if (userRes.data.length > 0) {
        const user = userRes.data[0];
        this.setData({
          userInfo: {
            avatarUrl: user.avatarUrl || '',
            nickname: user.nickname || '微信用户',
            createTime: formatDate(user.createTime)
          }
        });
      }

      const uploadCountRes = await db.collection('recipes')
        .where(_.and([{ isPublic: false }, _.or([{ openid }, { _openid: openid }])]))
        .count().catch(() => ({ total: 0 }));
      const cartList = getCart();
      this.setData({
        recipeCount: { upload: uploadCountRes.total || 0 },
        cartList
      });
    } catch (err) {
      console.error('加载页面数据失败', err);
    }
  },

  goRecipeDetail(e) {
    wx.navigateTo({ url: '/pages/function/recipe-detail/recipe-detail?id=' + e.currentTarget.dataset.id });
  },
  removeCartItem(e) {
    removeFromCart(e.currentTarget.dataset.id);
    this.setData({ cartList: getCart() });
  },
  goEditProfile() { wx.navigateTo({ url: '/pages/mine/edit-profile/edit-profile' }); },
  goToHistory() { wx.navigateTo({ url: '/pages/function/random-history/random-history' }); },
  goToMyUpload() { wx.navigateTo({ url: '/pages/function/my-upload/my-upload' }); },

  clearCache() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除所有本地缓存吗？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorage();
          this.setData({ cartList: [] });
          wx.showToast({ title: '缓存已清除' });
        }
      }
    });
  },

  showFirework() {
    this.setData({ fireworkVisible: true });
    this.startLoveText();
    setTimeout(() => { this.setData({ fireworkVisible: false }); }, 5000);
  },

  startLoveText() {
    const query = wx.createSelectorQuery();
    query.select('#fireworkCanvas').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const width = res[0].width;
      const height = res[0].height;
      canvas.width = width;
      canvas.height = height;

      const text = '爱小宁';
      const duration = 5000;
      const startTime = Date.now();
      
      const particles = [];
      for (let i = 0; i < 150; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2 - 1,
          color: `hsl(${Math.random() * 360}, 80%, 70%)`,
          size: 1.5 + Math.random() * 3,
          life: 1
        });
      }

      function drawFrame() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        ctx.clearRect(0, 0, width, height);
        for (let p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;
          ctx.globalAlpha = p.life * (1 - progress);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = progress < 0.3 ? progress / 0.3 : (1 - progress) / 0.7;
        ctx.font = `bold ${Math.floor(width / 5)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillStyle = '#9b59b6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(155, 89, 182, 0.5)';
        ctx.shadowBlur = 20;
        ctx.fillText(text, width / 2, height / 2);
        ctx.shadowBlur = 0;
        if (elapsed < duration) {
          canvas.requestAnimationFrame(drawFrame);
        } else {
          ctx.clearRect(0, 0, width, height);
        }
      }
      drawFrame();
    });
  }
});