Page({
  data: {
    direction: 0,
    dirText: '北'
  },

  lastDirection: null,
  smoothFactor: 0.5,   // 提高权重，让指针更灵敏

  onLoad() {
    wx.startCompass({
      success: () => {
        wx.onCompassChange((res) => {
          const rawDir = res.direction;
          let smoothedDir = rawDir;

          if (this.lastDirection !== null) {
            // 低通滤波，减少抖动，但更快响应
            smoothedDir = this.lastDirection + this.smoothFactor * (rawDir - this.lastDirection);
          }
          this.lastDirection = smoothedDir;

          const dirText = this.getDirText(smoothedDir);
          this.setData({
            direction: smoothedDir,
            dirText: dirText
          });
        });
      },
      fail: () => {
        wx.showToast({ title: '请授权传感器', icon: 'none' });
      }
    });
  },

  onUnload() {
    wx.stopCompass();
    wx.offCompassChange();
  },

  getDirText(deg) {
    // 8个方向，每个方向占45度
    const val = Math.round(deg / 45) % 8;
    const dirs = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    return dirs[val];
  }
});