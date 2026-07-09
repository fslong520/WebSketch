/**
 * WebSketch - Main Entry
 * chrome.runtime.onMessage 消息监听入口
 * 最后加载，依赖前面所有文件定义
 */
'use strict';

chrome.runtime.onMessage.addListener((req, sender, sendRes) => {
  if (req.action === 'toggle') { toggle(); sendRes({ enabled: state.enabled }); }
  else if (req.action === 'enable') { enable(); sendRes({ enabled: true }); }
  else if (req.action === 'disable') { disable(); sendRes({ enabled: false }); }
  else if (req.action === 'getStatus') { sendRes({ enabled: state.enabled }); }
  return true;
});
