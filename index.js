jQuery(async () => {
    // 修复安全漏洞：使用 Key 的前后 4 位作为本地存储的 Key，绝不明文存储
    function getSafeStorageKey(keyStr) {
        if (!keyStr || keyStr.length < 8) return null;
        return `st_api_remark_${keyStr.substring(0, 4)}...${keyStr.substring(keyStr.length - 4)}`;
    }

    // 弹窗内部的 HTML 模板
    const modalHtml = `
        <div class="st-balance-modal-body">
            <div style="font-size: 0.85em; color: var(--grey80); line-height: 1.4;">
                💡 <b>提示：</b>由于酒馆后端安全隔离，当 API 面板显示“密钥已保存”时前端无法直接读取。请在下方粘贴您要查询的 Key。
            </div>
            
            <div class="st-balance-form-group">
                <label>API 端点 (URL):</label>
                <input type="text" id="st_modal_url" class="text_pole" value="https://api.openai.com">
            </div>

            <div class="st-balance-form-group">
                <label>API 密钥 (Key):</label>
                <input type="password" id="st_modal_key" class="text_pole" placeholder="在此粘贴 sk-... 进行查询">
            </div>

            <div class="st-balance-form-group">
                <label>自定义备注 (自动保存):</label>
                <input type="text" id="st_modal_remark" class="text_pole" placeholder="例如：某某中转站 50刀主号">
            </div>

            <button id="st_modal_submit" class="menu_button" style="width: 100%; margin-top: 5px;">⚡ 立即查询余额</button>

            <div id="st_modal_result" class="st-balance-result-card" style="display: none;"></div>
        </div>
    `;

    // 打开弹窗的主函数
    function openBalanceModal() {
        // 调用酒馆原生弹窗组件
        callPopup(modalHtml, "text", "💰 API 余额与备注管理", {
            okButton: "关闭",
            allowHtml: true
        });

        // 弹窗渲染后，尝试去偷瞄一眼当前 API 面板上“还没被隐藏”的 URL
        // 如果用户刚刚输入了新 URL，这里可以直接帮他同步过来
        const currentVisibleUrl = $('input[id*="url"], input[placeholder*="http"]').filter(':visible').first().val();
        if (currentVisibleUrl) {
            $('#st_modal_url').val(currentVisibleUrl);
        }

        // 绑定事件：输入 Key 时自动读取历史备注
        $('#st_modal_key').on('input', function() {
            const key = $(this).val().trim();
            const storageKey = getSafeStorageKey(key);
            if (storageKey) {
                $('#st_modal_remark').val(localStorage.getItem(storageKey) || "");
            } else {
                $('#st_modal_remark').val("");
            }
        });

        // 绑定事件：输入备注时自动本地保存
        $('#st_modal_remark').on('input', function() {
            const key = $('#st_modal_key').val().trim();
            const storageKey = getSafeStorageKey(key);
            if (storageKey) {
                localStorage.setItem(storageKey, $(this).val());
            }
        });

        // 绑定事件：点击查询
        $('#st_modal_submit').on('click', async function() {
            const keyStr = $('#st_modal_key').val().trim();
            const urlStr = $('#st_modal_url').val().trim();
            const resultArea = $('#st_modal_result');

            if (!keyStr) {
                toastr.warning("请先输入 API Key", "提示");
                return;
            }

            const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?\/?$/, '');
            const checkUrl = `${baseUrl}/dashboard/billing/subscription`;

            resultArea.html('<div style="text-align:center; color:var(--grey80);">正在与中转站通信...</div>').show();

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
                const remark = $('#st_modal_remark').val() || "无";

                resultArea.html(`
                    <div class="st-balance-result-line">📝 <b>当前备注:</b> ${remark}</div>
                    <div class="st-balance-result-line" style="color: #4ade80;">🟢 <b>剩余额度:</b> $${remain.toFixed(4)}</div>
                    <div class="st-balance-result-line" style="color: #f87171;">🔴 <b>已用额度:</b> $${used.toFixed(4)}</div>
                    <div class="st-balance-result-line" style="color: #60a5fa;">📊 <b>总额度:</b> $${total.toFixed(4)}</div>
                `);
                toastr.success("查询成功", "API余额");
            } catch (e) {
                resultArea.html('<div style="color:#f87171; font-size:0.9em;">❌ 查询失败：站点格式不符，或该中转站未开启跨域允许(CORS)。</div>');
                toastr.error("查询失败", "API余额");
            }
        });
    }

    // 在酒馆系统的扩展（拼图）设置列表中，只添加一个优雅的启动按钮
    const extensionMenuHtml = `
        <div class="extension_settings_block" id="st_balance_launcher">
            <div class="menu_button" style="text-align: center; width: 100%;">
                📊 打开 API 余额与备注主面板
            </div>
        </div>
    `;

    setTimeout(() => {
        $('#extensions_settings').append(extensionMenuHtml);
        $('#st_balance_launcher').on('click', openBalanceModal);
    }, 1000);
});