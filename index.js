jQuery(async () => {
    const STORAGE_KEY = 'st_ultimate_api_manager';
    
    // 1. 数据管理
    function getProfiles() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
    }

    function saveProfiles(profiles) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    }

    // 生成唯一ID
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // 2. 构建终极版 UI (采用 上下结构：上列表，下表单)
    const modalOverlayHtml = `
        <div id="st_ultimate_overlay" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.6); z-index: 99999; justify-content: center; align-items: center; backdrop-filter: blur(3px);">
            <div style="background: var(--SmartThemeBodyColor, #2b2b2b); border: 1px solid var(--SmartThemeQuoteColor, #555); border-radius: 8px; width: 750px; max-width: 95%; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
                
                <!-- 头部 -->
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; border-bottom: 1px solid var(--grey60);">
                    <b style="font-size: 1.2em; color: var(--mainColor, #fff);">🗂️ API 站点全景看板</b>
                    <div id="st_ultimate_close_btn" class="menu_button" style="margin: 0; padding: 5px 15px; cursor: pointer;">关闭</div>
                </div>
                
                <!-- 内容区：可滚动 -->
                <div style="padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px;">
                    
                    <!-- 模块 A: 已保存站点列表 -->
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <label style="font-size: 1em; font-weight: bold; color: #60a5fa;">📊 我的站点列表</label>
                            <div id="st_refresh_all_btn" class="menu_button" style="margin: 0; padding: 4px 10px; font-size: 0.85em; background: var(--mainColor);">🔄 一键刷新所有余额</div>
                        </div>
                        
                        <!-- 列表容器 -->
                        <div id="st_profiles_list" style="display: flex; flex-direction: column; gap: 8px; background: var(--black20); padding: 10px; border-radius: 6px; border: 1px solid var(--black40); min-height: 100px; max-height: 300px; overflow-y: auto;">
                            <!-- 动态渲染卡片 -->
                        </div>
                    </div>

                    <hr style="border: 0; border-top: 1px dashed var(--grey60); margin: 0;">

                    <!-- 模块 B: 添加/修改表单 -->
                    <div style="display: flex; flex-direction: column; gap: 12px; background: rgba(0,0,0,0.1); padding: 15px; border-radius: 6px; border: 1px solid var(--grey60);">
                        <label id="st_form_title" style="font-size: 1em; font-weight: bold; color: #4ade80;">➕ 添加新站点 (或点击上方列表进行修改)</label>
                        
                        <!-- 隐藏的 ID，用于区分是修改还是新增 -->
                        <input type="hidden" id="st_form_id" value="">

                        <div style="display: flex; gap: 10px;">
                            <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                                <label style="font-size: 0.85em;">站点链接 (URL):</label>
                                <input type="text" id="st_form_url" class="text_pole" placeholder="例如: https://api.xxx.com" style="margin: 0; width: 100%; box-sizing: border-box;">
                            </div>
                            <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                                <label style="font-size: 0.85em;">配置备注:</label>
                                <input type="text" id="st_form_remark" class="text_pole" placeholder="例如: 主力站 / 备用站" style="margin: 0; width: 100%; box-sizing: border-box;">
                            </div>
                        </div>

                        <div style="display: flex; flex-direction: column; gap: 4px;">
                            <label style="font-size: 0.85em;">SK 密钥 (API Key - 聊天用):</label>
                            <input type="password" id="st_form_sk" class="text_pole" placeholder="sk-..." style="margin: 0; width: 100%; box-sizing: border-box;">
                        </div>

                        <div style="display: flex; flex-direction: column; gap: 4px;">
                            <label style="font-size: 0.85em;">系统访问令牌 (System Token - 查底层额度用):</label>
                            <input type="password" id="st_form_token" class="text_pole" placeholder="面板生成的访问令牌" style="margin: 0; width: 100%; box-sizing: border-box;">
                        </div>

                        <div style="display: flex; gap: 10px;">
                            <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                                <label style="font-size: 0.85em;">用户 ID:</label>
                                <input type="text" id="st_form_userid" class="text_pole" placeholder="必填，例如: 1935" style="margin: 0; width: 100%; box-sizing: border-box;">
                            </div>
                            <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                                <label style="font-size: 0.85em;">额度换算比例:</label>
                                <input type="number" id="st_form_ratio" class="text_pole" value="500000" placeholder="默认500000" style="margin: 0; width: 100%; box-sizing: border-box;">
                            </div>
                        </div>

                        <!-- 按钮容器，彻底修复竖条排版问题 -->
                        <div style="display: flex; gap: 10px; margin-top: 10px; width: 100%;">
                            <div id="st_form_save_btn" class="menu_button" style="flex: 2; text-align: center; margin: 0; padding: 10px; background: var(--mainColor); white-space: nowrap;">💾 保存并测试该站点额度</div>
                            <div id="st_form_clear_btn" class="menu_button" style="flex: 1; text-align: center; margin: 0; padding: 10px; white-space: nowrap;">清空表单</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    if (!$('#st_ultimate_overlay').length) $('body').append(modalOverlayHtml);

    // 扩展面板入口按钮
    const extensionMenuHtml = `
        <div class="extension_settings_block" id="st_ultimate_launcher_container">
            <div id="st_ultimate_launcher_btn" class="menu_button" style="text-align: center; width: 100%;">
                🗂️ 打开 API 站点全景看板
            </div>
        </div>
    `;
    setTimeout(() => {
        if (!$('#st_ultimate_launcher_btn').length) $('#extensions_settings').append(extensionMenuHtml);
    }, 1000);

    // 3. 渲染站点列表逻辑
    function renderList() {
        const profiles = getProfiles();
        const listContainer = $('#st_profiles_list');
        listContainer.empty();

        if (profiles.length === 0) {
            listContainer.html('<div style="text-align: center; color: var(--grey80); padding: 20px;">暂无保存的站点。请在下方填写并保存。</div>');
            return;
        }

        profiles.forEach(p => {
            const balanceText = p.lastBalance !== undefined ? `$${parseFloat(p.lastBalance).toFixed(4)}` : '<span style="color:var(--grey80);">未获取</span>';
            const safeSk = p.skKey ? (p.skKey.substring(0, 5) + '***' + p.skKey.substring(p.skKey.length - 3)) : '未填';
            
            const cardHtml = `
                <div style="display: flex; justify-content: space-between; align-items: center; background: var(--SmartThemeBodyColor); padding: 10px; border-radius: 4px; border: 1px solid var(--grey60);">
                    <div style="display: flex; flex-direction: column; gap: 4px; flex: 1;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <b style="color: var(--mainColor); font-size: 1.05em;">${p.remark || '未命名'}</b>
                            <span style="font-size: 0.8em; background: rgba(255,255,255,0.1); padding: 2px 6px; border-radius: 4px;">ID: ${p.userId || '?'}</span>
                        </div>
                        <div style="font-size: 0.8em; color: var(--grey80);">URL: ${p.url}</div>
                        <div style="font-size: 0.8em; color: var(--grey80);">SK: ${safeSk}</div>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                        <div style="font-size: 1.1em; font-weight: bold; color: #4ade80;">${balanceText}</div>
                        <div style="display: flex; gap: 5px;">
                            <button class="menu_button st-btn-refresh" data-id="${p.id}" style="margin:0; padding: 3px 8px; font-size: 0.8em;">🔄 刷新</button>
                            <button class="menu_button st-btn-edit" data-id="${p.id}" style="margin:0; padding: 3px 8px; font-size: 0.8em;">✏️ 修改</button>
                            <button class="menu_button st-btn-delete" data-id="${p.id}" style="margin:0; padding: 3px 8px; font-size: 0.8em; background: #991b1b; color: white;">🗑️</button>
                        </div>
                    </div>
                </div>
            `;
            listContainer.append(cardHtml);
        });
    }

    // 4. 获取面板数据的核心网络请求函数
    async function fetchPanelData(urlStr, tokenStr, userIdStr, ratioVal) {
        let baseUrl = urlStr.replace(/\/+$/, '').replace(/\/v1$/, '');
        const checkUrl = userIdStr ? `${baseUrl}/api/user/${userIdStr}` : `${baseUrl}/api/user/self`;

        const res = await fetch(checkUrl, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${tokenStr}`, 'Content-Type': 'application/json' }
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const resJson = await res.json();
        if (resJson.success === false && resJson.message) throw new Error(resJson.message);

        const data = resJson.data || resJson;
        const remain = (data.quota || 0) / ratioVal;
        const used = (data.used_quota || 0) / ratioVal;
        
        return { remain, used };
    }

    // 5. 事件绑定 =========================

    // 打开面板
    $(document).on('click', '#st_ultimate_launcher_btn', function() {
        renderList();
        $('#st_ultimate_overlay').css('display', 'flex').hide().fadeIn(200);
    });

    // 关闭面板
    $(document).on('click', '#st_ultimate_close_btn', function() {
        $('#st_ultimate_overlay').fadeOut(200);
    });

    // 清空表单
    function clearForm() {
        $('#st_form_id').val('');
        $('#st_form_url').val('');
        $('#st_form_sk').val('');
        $('#st_form_token').val('');
        $('#st_form_userid').val('');
        $('#st_form_remark').val('');
        $('#st_form_ratio').val('500000');
        $('#st_form_title').text('➕ 添加新站点').css('color', '#4ade80');
    }
    $(document).on('click', '#st_form_clear_btn', clearForm);

    // 删除站点
    $(document).on('click', '.st-btn-delete', function() {
        if (!confirm("确定要删除这个站点的配置吗？")) return;
        const id = $(this).data('id');
        let profiles = getProfiles();
        profiles = profiles.filter(p => p.id !== id);
        saveProfiles(profiles);
        renderList();
        
        if ($('#st_form_id').val() === id) clearForm();
    });

    // 修改站点 (载入数据到表单)
    $(document).on('click', '.st-btn-edit', function() {
        const id = $(this).data('id');
        const profile = getProfiles().find(p => p.id === id);
        if (profile) {
            $('#st_form_id').val(profile.id);
            $('#st_form_url').val(profile.url);
            $('#st_form_sk').val(profile.skKey);
            $('#st_form_token').val(profile.sysToken);
            $('#st_form_userid').val(profile.userId);
            $('#st_form_remark').val(profile.remark);
            $('#st_form_ratio').val(profile.ratio);
            $('#st_form_title').text(`✏️ 正在修改站点: ${profile.remark || '未命名'}`).css('color', '#fcd34d');
        }
    });

    // 单个刷新
    $(document).on('click', '.st-btn-refresh', async function() {
        const id = $(this).data('id');
        const btn = $(this);
        let profiles = getProfiles();
        const index = profiles.findIndex(p => p.id === id);
        if (index === -1) return;

        const p = profiles[index];
        const oldText = btn.text();
        btn.text('⏳...').prop('disabled', true);

        try {
            const data = await fetchPanelData(p.url, p.sysToken, p.userId, parseFloat(p.ratio) || 1);
            profiles[index].lastBalance = data.remain;
            saveProfiles(profiles);
            renderList();
            toastr.success(`${p.remark} 额度刷新成功`);
        } catch (e) {
            console.error(e);
            toastr.error(`${p.remark} 刷新失败: ${e.message}`);
            btn.text(oldText).prop('disabled', false);
        }
    });

    // 一键刷新所有
    $(document).on('click', '#st_refresh_all_btn', async function() {
        let profiles = getProfiles();
        if (profiles.length === 0) return;
        
        const btn = $(this);
        btn.text('⏳ 正在刷新中...');
        
        for (let i = 0; i < profiles.length; i++) {
            try {
                const data = await fetchPanelData(profiles[i].url, profiles[i].sysToken, profiles[i].userId, parseFloat(profiles[i].ratio) || 1);
                profiles[i].lastBalance = data.remain;
            } catch (e) {
                console.warn(`跳过失败的节点 ${profiles[i].remark}`);
            }
        }
        
        saveProfiles(profiles);
        renderList();
        btn.text('🔄 一键刷新所有余额');
        toastr.success("所有站点余额更新完毕！");
    });

    // 保存并测试 (核心操作)
    $(document).on('click', '#st_form_save_btn', async function() {
        const id = $('#st_form_id').val() || generateId();
        const url = $('#st_form_url').val().trim();
        const skKey = $('#st_form_sk').val().trim();
        const sysToken = $('#st_form_token').val().trim();
        const userId = $('#st_form_userid').val().trim();
        const remark = $('#st_form_remark').val().trim();
        let ratio = parseFloat($('#st_form_ratio').val());

        // 强校验
        if (!url || !skKey || !sysToken || !userId) {
            toastr.warning("【站点链接】【SK密钥】【系统令牌】【用户ID】四项必须全部填写！", "保存失败");
            return;
        }

        if (isNaN(ratio) || ratio <= 0) ratio = 1;

        const btn = $(this);
        const oldText = btn.text();
        btn.text('⏳ 正在通信测试中...').css('opacity', '0.7');

        try {
            // 先尝试网络请求，成功了再保存，保证数据可用
            const data = await fetchPanelData(url, sysToken, userId, ratio);
            
            let profiles = getProfiles();
            const existingIndex = profiles.findIndex(p => p.id === id);
            const newProfile = { id, url, skKey, sysToken, userId, remark, ratio: ratio.toString(), lastBalance: data.remain };
            
            if (existingIndex >= 0) {
                profiles[existingIndex] = newProfile;
            } else {
                profiles.push(newProfile);
            }
            
            saveProfiles(profiles);
            renderList();
            clearForm();
            toastr.success(`站点保存成功！当前余额: $${data.remain.toFixed(2)}`, "成功");
            
        } catch (e) {
            toastr.error(`通信测试失败，请检查填写参数。\n报错信息: ${e.message}`, "保存中止");
        } finally {
            btn.text(oldText).css('opacity', '1');
        }
    });
});