const db = wx.cloud.database();
const _ = db.command;
function callFunction(name, data) {
  return wx.cloud.callFunction({ name, data }).then(res => res.result);
}
module.exports = { db, _, callFunction };