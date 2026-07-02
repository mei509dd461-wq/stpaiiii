jQuery(async () => {
    // 1. 本地存储配置管理器
    const STORAGE_KEY = 'st_api_balance_profiles';
    
    function getProfiles() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch {
            return [];
        }
    }

    function saveProfile(url, key, remark) {
        let profiles = getProfiles();
        const existingIndex = profiles.findIndex(p => p.key === key);
        
        const profileData = { 
            url: url || "https://api.openai.com", 
            key: key, 
            remark: remark || "未命名配置",
            timestamp: Date.now()
        };

        if (existingIndex >= 0) {
            profiles[existingIndex] = profileData; // 更新已有
        } else {
            profiles.push(profileData); // 新增
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        return profiles;
    }

    function deleteProfile(key) {
        let profiles = getProfiles();
        profiles = profiles.filter(p => p.key !== key);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        return profiles;
    }

    // 2. 构建 UI
    const modalOverlayHtml = `
        <div id="st_custom_balance_overlay" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0, 0, 0, 0.6); z-index: 99999; justify-content: center; align-items: center; backdrop-filter: blur(3px);">
            <div style="background: var(--SmartThemeBodyColor, #2b2b2b); border: 1px solid var(--SmartThemeQuoteColor, #555); border-radius: 8px; width: 480px; max-width: 90%; padding: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); display: flex; flex-direction: column; gap: 12px;">
                
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--grey60); padding-bottom: 10px;">
                    <b style="font-size: 1.1em; color: var(--mainColor, #fff);">💰 余额看板与 API 管理</b>
                    <div id="st_custom_close_btn" class="menu_button" style="margin: 0; padding: 4px 10px; cursor: pointer;">关闭</div>
                </div>
                
                <!-- 已保存的配置下拉菜单 -->
                <div style="display: flex; flex-direction: column; gap: 5px; margin-bottom: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold; color: #60a5fa;">📂 快速读取已保存的配置:</label>
                    <div style="display: flex; gap: 8px;">
                        <select id="st_custom_profile_select" class="text_pole" style="margin: 0; flex: 1;">
                            <option value="">-- 选择或输入新配置 --</option>
                        </select>
                        <div id="st_custom_delete_btn" class="menu_button" style="margin: 0; padding: 6px 10px; background: #991b1b; color: white; display: none;">删除</div>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">API 端点 (URL):</label>
                    <input type="text" id="st_custom_url" class="text_pole" value="https://api.openai.com" style="margin: 0;">
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">API 密钥 (Key):</label>
                    <input type="password" id="st_custom_key" class="text_pole" placeholder="输入 sk-... (查询后自动保存)" style="margin: 0;">
                </div>

                <div style="display: flex; flex-direction: column; gap: 5px;">
                    <label style="font-size: 0.9em; font-weight: bold;">自定义备注:</label>
                    <input type="text" id="st_custom_remark" class="text_pole" placeholder="给这个 Key 取个名字..." style="margin: 0;">
                </div>

                <div id="st_custom_submit_btn" class="menu_button" style="text-align: center; margin-top: 10px; padding: 10px; background: var(--mainColor);">⚡ 查询余额并保存配置</div>

                <div id="st_custom_result" style="display: none; margin-top: 10px; padding: 12px; background: var(--black20); border: 1px dashed var(--mainColor, #888); border-radius: 6px; line-height: 1.6;"></div>
            </div>
        </div>
    `;

    // 3. 注入 DOM
    if (!$('#st_custom_balance_overlay').length) {
        $('body').append(modalOverlayHtml);
    }

    const extensionMenuHtml = `
        <div class="extension_settings_block" id="st_balance_launcher_container">
            <div id="st_balance_launcher_btn" class="menu_button" style="text-align: center; width: 100%;">
                📊 打开 API 余额与配置管理
            </div>
        </div>
    `;

    setTimeout(() => {
        if (!$('#st_balance_launcher_btn').length) {
            $('#extensions_settings').append(extensionMenuHtml);
        }
    }, 1000);

    // 4. 更新下拉菜单视图
    function renderProfilesDropdown() {
        const profiles = getProfiles();
        const select = $('#st_custom_profile_select');
        select.empty();
        select.append('<option value="">-- 手动输入新配置 --</option>');
        
        profiles.forEach(p => {
            // 只显示 Key 的前 4 位和后 4 位，保护隐私
            const safeKey = p.key.length > 8 ? `${p.key.substring(0,4)}...${p.key.substring(p.key.length-4)}` : p.key;
            select.append(`<option value="${p.key}">${p.remark} (${safeKey})</option>`);
        });
    }

    // ==========================================
    // 5. 事件绑定
    // ==========================================

    $(document).on('click', '#st_balance_launcher_btn', function() {
        renderProfilesDropdown();
        
        // 如果当前是手动输入状态，尝试读取酒馆界面的 URL
        if ($('#st_custom_profile_select').val() === "") {
            const currentVisibleUrl = $('input[id*="url"], input[placeholder*="http"]').filter(':visible').first().val();
            if (currentVisibleUrl) $('#st_custom_url').val(currentVisibleUrl);
        }
        
        $('#st_custom_balance_overlay').css('display', 'flex').hide().fadeIn(200);
    });

    $(document).on('click', '#st_custom_close_btn', function() {
        $('#st_custom_balance_overlay').fadeOut(200);
    });

    // 选择下拉菜单时的动作
    $(document).on('change', '#st_custom_profile_select', function() {
        const selectedKey = $(this).val();
        if (selectedKey) {
            const profile = getProfiles().find(p => p.key === selectedKey);
            if (profile) {
                $('#st_custom_url').val(profile.url);
                $('#st_custom_key').val(profile.key);
                $('#st_custom_remark').val(profile.remark);
                $('#st_custom_delete_btn').show(); // 显示删除按钮
            }
        } else {
            $('#st_custom_key').val('');
            $('#st_custom_remark').val('');
            $('#st_custom_delete_btn').hide();
        }
    });

    // 删除配置
    $(document).on('click', '#st_custom_delete_btn', function() {
        const selectedKey = $('#st_custom_profile_select').val();
        if (selectedKey) {
            deleteProfile(selectedKey);
            renderProfilesDropdown();
            $('#st_custom_url').val('https://api.openai.com');
            $('#st_custom_key').val('');
            $('#st_custom_remark').val('');
            $(this).hide();
            toastr.success("配置已删除");
        }
    });

    // 查询与保存
    $(document).on('click', '#st_custom_submit_btn', async function() {
        const keyStr = $('#st_custom_key').val().trim();
        const urlStr = $('#st_custom_url').val().trim();
        const remarkStr = $('#st_custom_remark').val().trim();
        const resultArea = $('#st_custom_result');

        if (!keyStr) {
            toastr.warning("请先输入 API 密钥！", "提示");
            return;
        }

        // 保存配置到本地，并刷新下拉菜单
        saveProfile(urlStr, keyStr, remarkStr);
        renderProfilesDropdown();
        $('#st_custom_profile_select').val(keyStr);
        $('#st_custom_delete_btn').show();

        const baseUrl = urlStr.replace(/\/v1(\/chat\/completions)?\/?$/, '');
        const checkUrl = `${baseUrl}/dashboard/billing/subscription`;

        resultArea.html('<div style="text-align:center; color: var(--grey80);">正在查询，请稍候...</div>').show();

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

            // 【核心修复：多格式兼容万能解析】
            // 兼容标准的 hard_limit_usd，兼容某些中转站的 total_granted, total_available 等
            let total = data.hard_limit_usd || data.total_granted || data.total_available || data.total || 0;
            let used = data.system_hard_limit_usd || data.total_used || data.used || 0;
            
            // 剩余额度计算
            let remain = total - used;
            
            // 某些中转站直接返回剩余额度 (remain_quota, remaining 等)
            if (data.remain_quota !== undefined) {
                remain = data.remain_quota;
            } else if (data.remaining !== undefined) {
                remain = data.remaining;
            }

            // 如果全是0，可能对方使用了纯额度度量 (非USD)
            if (total === 0 && used === 0 && remain === 0) {
                if (data.quota && data.quota > 0) {
                    total = data.quota;
                    remain = data.remain_quota || total;
                }
            }

            resultArea.html(`
                <div>📝 <b>配置备注:</b> ${remarkStr || "无"}</div>
                <div style="color: #4ade80; font-size: 1.1em; margin-top: 4px;">🟢 <b>剩余:</b> $${remain.toFixed(4)}</div>
                <div style="color: #f87171;">🔴 <b>已用:</b> $${used.toFixed(4)}</div>
                <div style="color: #60a5fa;">📊 <b>总量:</b> $${total.toFixed(4)}</div>
            `);
            toastr.success("查询成功！配置已自动保存。", "API管理器");

        } catch (e) {
            console.error(e);
            resultArea.html('<div style="color: #f87171; font-size: 0.95em;">❌ 查询失败：接口未返回标准额度信息，或站点限制跨域(CORS)。(配置已为您保存)</div>');
            toastr.error("余额获取失败，但配置已保存。", "提示");
        }
    });
});