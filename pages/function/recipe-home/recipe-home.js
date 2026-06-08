Page({
  goToBrowse() { wx.navigateTo({ url: '/pages/function/recipe/recipe' }); },
  goToRandom() { wx.navigateTo({ url: '/pages/function/random/random' }); },
  goToAdd() { wx.navigateTo({ url: '/pages/function/recipe-add/recipe-add' }); },
  goToHistory() { wx.navigateTo({ url: '/pages/function/random-history/random-history' }); },
  goToMyUpload() { wx.navigateTo({ url: '/pages/function/my-upload/my-upload' }); }
});