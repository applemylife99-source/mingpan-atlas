# 命盤研習所

輸入一次出生資料，即可排出八字、紫微斗數、人類圖與生命靈數。支援單盤與四盤合併的 AI 解讀文本。出生資料在瀏覽器內處理。

## GitHub Pages

將這個目錄的內容放到 GitHub 儲存庫的 `main` 分支。開啟 **Settings → Pages**，在 **Source** 選 **Deploy from a branch**，選擇 **main** 與 **/docs**，再儲存。部署成功後，Pages 設定頁會顯示可分享的網址。

## 編輯與重建

應用程式原始碼位於 `src/`，頁面、樣式與發布檔位於 `docs/`。執行 `npm ci` 安裝鎖定的依賴，再執行 `npm run build` 重建 `docs/app.js`。提交重建結果即可更新網站。

第三方授權請見 `docs/THIRD_PARTY_NOTICES.txt` 與 `docs/app.js.LEGAL.txt`。
