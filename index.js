jQuery(async () => {
    // 1. 定义扩展界面的 HTML 结构 (完全遵循 SillyTavern 原生扩展面板的折叠风格)
    const uiHtml = `
        <div class="extension_settings_block" id="st_balance_checker_ext_container">
            <div class="inline-drawer">
                <div class="inline-drawer-toggle inline-drawer-header" id="st_balance_checker_toggle">
                    <b>💰 API 余额与备注管理</b>
                    <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
                </div>
                <div class="inline-drawer-content" id="st_balance_checker_content" style="display: none;">
                    <div style="font-size: 0.85em; color: var(--grey80); margin-bottom: 12px; line-height: 1.4;">
                        注：由于酒馆安全机制（API面板显示“密钥已保存”时前端无法读取真实Key），请在此处粘贴密钥进行管理和查询。
                    </div>

                    <label for="st_ext_api_url">API 端点 (URL):</label>
                    <input type="text" id="st_ext_api_url" class="text_pole" value="https://api.openai.com" placeholder="例如: https://api.openai.com">

                    <label for="st_ext_api_key">API 密钥 (Key):</label>
                    <input type="password" id="st_ext_api_key" class="text_pole" placeholder="在此粘贴 sk-... 进行查询">

                    <label for="st_ext_api_remark">本密钥备注 (自动本地保存):</label>
                    <input type="text" id="st_ext_api_remark" class="text_pole" placeholder="例如: 某某中转站-主号...">

                    <div id="st_ext_check_btn" class="menu_button" style="margin-top: 12px; text-align: center;">刷新余额并保存</div>

                    <div id="st_ext_result_area" style="margin-top: 12px; padding: 12px; background: var(--black20); border: 1px solid var(--black40); border-radius: 5px; display: none;"></div>
                </div>
            </div>
        </div>
    `;

    // 2. 注入到标准的“扩展”面板容器中
    // 延迟 1 秒注入，确保扩展面板 DOM 已经准备就绪
    setTimeout(() => {
        $('#extensions_settings').append(uiHtml);
        bindEvents();
    }, 1000);

    // 3. 绑定所有事件逻辑
    function bindEvents() {
        // 抽屉展开/折叠逻辑
        $('#st_balance_checker_toggle').on('click', function() {
            $('#st_balance_checker_content').slideToggle(200);
            $(this).find('.inline-drawer-icon').toggleClass('down up fa-circle-chevron-down fa-circle-chevron-up');
        });

        // 修复安全漏洞：只使用 Key 的前后 4 位作为本地存储标识，绝不明文存储完整 Key
        function getSafeStorageKey(keyStr) {
            if (!keyStr || keyStr.length < 8) return null;
            const safeIdentifier = keyStr.substring(0, 4) + '...' + keyStr.substring(keyStr.length - 4);
            return `st_api_remark_${safeIdentifier}`;
        }

        // 监听 Key 输入，自动加载对应备注
        $('#st_ext_api_key').on('input', function() {
            const key = $(this).val().trim();
            const storageKey = getSafeStorageKey(key);
            if (storageKey) {
                const savedRemark = localStorage.getItem(storageKey) || "";
                $('#st_ext_api_remark').val(savedRemark);
            } else {
                $('#st_ext_api_remark').val("");
            }
        });

        // 监听备注输入，自动保存
        $('#st_ext_api_remark').on('input', function() {
            const key = $('#st_ext_api_key').val().trim();
            const storageKey = getSafeStorageKey(key);
            if (storageKey) {
                localStorage.setItem(storageKey, $(this).val());
            }
        });

        // 查询余额核心逻辑
        $('#st_ext_check_btn').on('click', async function() {
            const keyStr = $('#st_ext_api_key').val().trim();
            let urlStr = $('#st_ext_api_url').val().trim();
            const resultArea = $('#st_ext_result_area');

            if (!keyStr) {
                toastr.warning("请先填写 API 密钥！", "提示");
                return;
            }

            // 清理 URL 后缀，确保兼容性
            const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?\/?$/, '');
            const checkUrl = `${baseUrl}/dashboard/billing/subscription`;

            toastr.info("正在查询...", "余额查询");
            resultArea.html(`<div style="color: var(--grey80); text-align: center;">查询中，请稍候...</div>`).slideDown(200);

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
                const currentRemark = $('#st_ext_api_remark').val() || "无";

                const resultHtml = `
                    <div style="margin-bottom: 8px;">📝 <b>当前备注:</b> ${currentRemark}</div>
                    <div style="color: #4ade80; margin-bottom: 4px;">🟢 <b>剩余额度:</b> $${remain.toFixed(4)}</div>
                    <div style="color: #f87171; margin-bottom: 4px;">🔴 <b>已用额度:</b> $${used.toFixed(4)}</div>
                    <div style="color: #60a5fa;">📊 <b>总计额度:</b> $${total.toFixed(4)}</div>
                `;
                resultArea.html(resultHtml);
                toastr.success("查询成功！", "余额查询");

            } catch (e) {
                console.error(e);
                resultArea.html(`<div style="color: #f87171; font-size: 0.9em;">❌ 查询失败：该接口不支持查询，或网络/中转站存在跨域(CORS)限制。</div>`);
                toastr.error("查询失败，请检查控制台。", "错误");
            }
        });
    }
});