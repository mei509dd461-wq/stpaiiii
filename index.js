jQuery(async () => {
    // 1. 生成安全的本地存储 Key (防明文泄露)
    function getSafeStorageKey(keyStr) {
        if (!keyStr || keyStr.length < 8) return null;
        return `st_api_remark_${keyStr.substring(0, 4)}...${keyStr.substring(keyStr.length - 4)}`;
    }

    // 2. 构建完全独立的自定义弹窗 UI (纯原生 HTML/CSS，不依赖酒馆 API)
    const modalOverlayHtml = `
        <div id="st_custom_balance_overlay" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0, 0, 0, 0.6); z-index: 99999; justify-content: center; align-items: center; backdrop-filter: blur(3px);">
            <div style="background: var(--SmartThemeBodyColor, #2b2b2b); border: 1px solid var(--SmartThemeQuoteColor, #555); border-radius: 8px; width: 450px; max-width: 90%; padding: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); display: flex; flex-direction: column; gap: 12px;">
                
                <!-- 头部 -->
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--grey60); padding-bottom: 10px;">
                    <b style="font-size: 1.1em; color: var(--mainColor, #fff);">💰 API 余额与备注看板</b>
                    <div id="st_custom_close_btn" class="menu_button" style="margin: 0; padding: 4px 10px; cursor: pointer;">关闭</div>
                </div>

                <div style="font-size: 0.85em; color: var(--grey80); line-height: 1.4;">
                    💡 <b>提示：</b>因酒馆安全隔离，显示“密钥已保存”时前端无法读取。请在此处粘贴要查询的 Key。
                </div>
                
                <!-- 表单区 -->
                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">API 端点 (URL):</label>
                    <input type="text" id="st_custom_url" class="text_pole" value="https://api.openai.com" style="margin: 0;">
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">API 密钥 (Key):</label>
                    <input type="password" id="st_custom_key" class="text_pole" placeholder="在此粘贴 sk-... 进行查询" style="margin: 0;">
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">自定义备注 (自动保存):</label>
                    <input type="text" id="st_custom_remark" class="text_pole" placeholder="例如：某某中转站 50刀主号" style="margin: 0;">
                </div>

                <div id="st_custom_submit_btn" class="menu_button" style="text-align: center; margin-top: 10px; padding: 10px;">⚡ 立即查询余额</div>

                <!-- 结果区 -->
                <div id="st_custom_result" style="display: none; margin-top: 10px; padding: 12px; background: var(--black20); border: 1px dashed var(--mainColor, #888); border-radius: 6px; line-height: 1.6;"></div>
            </div>
        </div>
    `;

    // 3. 将遮罩层注入到 body 最外层 (只注入一次)
    if (!$('#st_custom_balance_overlay').length) {
        $('body').append(modalOverlayHtml);
    }

    // 4. 将启动按钮注入到扩展面板
    const extensionMenuHtml = `
        <div class="extension_settings_block" id="st_balance_launcher_container">
            <div id="st_balance_launcher_btn" class="menu_button" style="text-align: center; width: 100%;">
                📊 打开 API 余额与备注主面板
            </div>
        </div>
    `;

    // 延迟注入按钮，确保扩展面板已加载
    setTimeout(() => {
        if (!$('#st_balance_launcher_btn').length) {
            $('#extensions_settings').append(extensionMenuHtml);
        }
    }, 1000);

    // ==========================================
    // 5. 绑定所有事件 (使用事件委托机制，确保 100% 触发)
    // ==========================================

    // 打开弹窗
    $(document).on('click', '#st_balance_launcher_btn', function() {
        // 尝试自动读取当前界面的 URL 帮用户填上
        const currentVisibleUrl = $('input[id*="url"], input[placeholder*="http"]').filter(':visible').first().val();
        if (currentVisibleUrl) {
            $('#st_custom_url').val(currentVisibleUrl);
        }
        
        // 使用 flex 居中显示弹窗
        $('#st_custom_balance_overlay').css('display', 'flex').hide().fadeIn(200);
    });

    // 关闭弹窗
    $(document).on('click', '#st_custom_close_btn', function() {
        $('#st_custom_balance_overlay').fadeOut(200);
    });

    // 监听 Key 输入 -> 自动恢复备注
    $(document).on('input', '#st_custom_key', function() {
        const key = $(this).val().trim();
        const storageKey = getSafeStorageKey(key);
        if (storageKey) {
            $('#st_custom_remark').val(localStorage.getItem(storageKey) || "");
        } else {
            $('#st_custom_remark').val("");
        }
    });

    // 监听备注输入 -> 自动保存
    $(document).on('input', '#st_custom_remark', function() {
        const key = $('#st_custom_key').val().trim();
        const storageKey = getSafeStorageKey(key);
        if (storageKey) {
            localStorage.setItem(storageKey, $(this).val());
        }
    });

    // 核心查余额逻辑
    $(document).on('click', '#st_custom_submit_btn', async function() {
        const keyStr = $('#st_custom_key').val().trim();
        const urlStr = $('#st_custom_url').val().trim();
        const resultArea = $('#st_custom_result');

        if (!keyStr) {
            toastr.warning("请先粘贴 API 密钥！", "提示");
            return;
        }

        const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?\/?$/, '');
        const checkUrl = `${baseUrl}/dashboard/billing/subscription`;

        resultArea.html('<div style="text-align:center; color: var(--grey80);">正在与中转站通信，请稍候...</div>').show();

        try {
            const res = await fetch(checkUrl, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${keyStr}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!res.ok) throw new Error(`HTTP 错误: ${res.status}`);
            const data = await res.json();

            const total = data.hard_limit_usd || 0;
            const used = data.system_hard_limit_usd || 0;
            const remain = total - used;
            const remark = $('#st_custom_remark').val() || "无";

            resultArea.html(`
                <div>📝 <b>当前备注:</b> ${remark}</div>
                <div style="color: #4ade80;">🟢 <b>剩余额度:</b> $${remain.toFixed(4)}</div>
                <div style="color: #f87171;">🔴 <b>已用额度:</b> $${used.toFixed(4)}</div>
                <div style="color: #60a5fa;">📊 <b>总共额度:</b> $${total.toFixed(4)}</div>
            `);
            toastr.success("查询成功！", "API余额");

        } catch (e) {
            console.error(e);
            resultArea.html('<div style="color: #f87171; font-size: 0.95em;">❌ 查询失败：该接口不支持查询，或网络/中转站存在跨域(CORS)限制。</div>');
            toastr.error("查询失败，请检查填写是否正确。", "报错");
        }
    });
});