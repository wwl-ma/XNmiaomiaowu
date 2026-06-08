Page({
  data: { partnerInfo: {} },
  async onLoad() {
    const res = await wx.cloud.callFunction({ name: 'coupleManager', data: { action: 'status' } });
    if (res.result.partnerId) {
      const db = wx.cloud.database();
      const partnerRes = await db.collection('users').where({ openid: res.result.partnerId }).get();
      if (partnerRes.data.length > 0) this.setData({ partnerInfo: partnerRes.data[0] });
    }
  }
});