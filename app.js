App({
  onLaunch() {
    wx.cloud.init({
      env: 'cloud1-d5g5h9izecd24422a',   // 替换为你的云环境ID，例如 cloud1-d5g5h9izecd24422a
      traceUser: true
    });
    wx.cloud.callFunction({ name: 'login' }).then(res => {
      wx.setStorageSync('openid', res.result.openid);
      console.log('登录成功');
    }).catch(err => {
      console.error('登录失败', err);
    });
  }
});