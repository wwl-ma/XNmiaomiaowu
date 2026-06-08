const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    messages: [],
    inputText: '',
    myOpenid: '',
    partnerOpenid: '',
    scrollTop: 0
  },
  onLoad() {
    this.setData({ myOpenid: wx.getStorageSync('openid') });
    this.loadPartner();
    this.loadMessages();
    this.timer = setInterval(() => this.loadMessages(), 3000);
  },
  onUnload() {
    if (this.timer) clearInterval(this.timer);
  },
  async loadPartner() {
    const res = await wx.cloud.callFunction({ name: 'coupleManager', data: { action: 'status' } });
    if (res.result.bindStatus === 1) {
      this.setData({ partnerOpenid: res.result.partnerId });
    }
  },
  async loadMessages() {
    if (!this.data.partnerOpenid) return;
    const { myOpenid, partnerOpenid } = this.data;
    const res = await db.collection('chat_messages')
      .where(_.or([
        { sender: myOpenid, receiver: partnerOpenid },
        { sender: partnerOpenid, receiver: myOpenid }
      ]))
      .orderBy('createTime', 'asc')
      .limit(100)
      .get();
    this.setData({ messages: res.data, scrollTop: 99999 });
  },
  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },
  async sendMsg() {
    const text = this.data.inputText.trim();
    if (!text) return;
    const { myOpenid, partnerOpenid } = this.data;
    if (!partnerOpenid) {
      wx.showToast({ title: '未绑定伴侣', icon: 'none' });
      return;
    }
    await db.collection('chat_messages').add({
      data: {
        sender: myOpenid,
        receiver: partnerOpenid,
        content: text,
        createTime: new Date()
      }
    });
    this.setData({ inputText: '' });
    this.loadMessages();
  }
});