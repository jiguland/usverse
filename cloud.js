/* usverse · cloud.js — Supabase 백엔드 (Free tier · Northeast Asia (Seoul))
 * - 브라우저에 들어가는 공개 publishable 키만 사용한다 (RLS + SECURITY DEFINER RPC 로 보호).
 * - 비밀값(DB 비밀번호 · service_role)은 어디에도 넣지 않는다.
 * - 생년월일·태어난 시간 원문은 절대 전송하지 않는다. 일주 인덱스(0~59)·띠(0~11)·MBTI 만 오간다.
 * - 오프라인에서도 앱은 그대로 동작하고, 온라인일 때 조용히 동기화한다.
 */
(function (root) {
  'use strict';

  var BASE = 'https://paytbebvodpegxphvyyz.supabase.co';
  var KEY = 'sb_publishable_Gv3VOvhPlcQAI7BT_Z3v1g_5iUxQldU';
  var APP_VERSION = 'usverse-v13';

  function rpc(fn, args) {
    if (typeof fetch !== 'function') return Promise.reject(new Error('no_fetch'));
    return fetch(BASE + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
        if (!res.ok) {
          var msg = (data && (data.message || data.error_description || data.hint)) || ('http_' + res.status);
          var err = new Error(String(msg));
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    }, function () {
      var err = new Error('network');
      err.network = true;
      throw err;
    });
  }

  function randomHex(bytes) {
    var out = '';
    try {
      var arr = new Uint8Array(bytes);
      root.crypto.getRandomValues(arr);
      for (var i = 0; i < arr.length; i++) out += ('0' + arr[i].toString(16)).slice(-2);
      return out;
    } catch (e) {
      for (var j = 0; j < bytes * 2; j++) out += Math.floor(Math.random() * 16).toString(16);
      return out;
    }
  }

  /* 로그인 없이 쓰는 기기 신원: 무작위 user_id(공개 식별자) + sync_token(비밀 · 이 기기에만 저장) */
  function newUserId() {
    try {
      if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    } catch (e) { /* ignore */ }
    var h = randomHex(16);
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20, 32);
  }
  function newSyncToken() { return randomHex(24); }

  root.USVERSE_CLOUD = {
    BASE: BASE,
    APP_VERSION: APP_VERSION,
    rpc: rpc,
    newUserId: newUserId,
    newSyncToken: newSyncToken,

    upsertProfile: function (a) { return rpc('usverse_upsert_profile', a); },
    getPublicCard: function (userId) { return rpc('usverse_get_public_card', { p_user_id: userId }); },
    acceptInvite: function (myId, myToken, inviterId) {
      return rpc('usverse_accept_invite', { p_my_id: myId, p_my_token: myToken, p_inviter_id: inviterId });
    },
    getFriends: function (myId, myToken) { return rpc('usverse_get_friends', { p_my_id: myId, p_my_token: myToken }); },
    removeFriend: function (myId, myToken, friendId) {
      return rpc('usverse_remove_friend', { p_my_id: myId, p_my_token: myToken, p_friend_id: friendId });
    },
    saveLog: function (myId, myToken, dateStr, mood, note, updatedAtIso) {
      return rpc('usverse_save_log', {
        p_my_id: myId, p_my_token: myToken, p_date_str: dateStr, p_mood: mood,
        p_note: note || '', p_updated_at: updatedAtIso || null
      });
    },
    getLogs: function (myId, myToken) { return rpc('usverse_get_logs', { p_my_id: myId, p_my_token: myToken }); },
    deleteLog: function (myId, myToken, dateStr) {
      return rpc('usverse_delete_log', { p_my_id: myId, p_my_token: myToken, p_date_str: dateStr });
    },
    submitFeedback: function (payload) {
      var p = payload || {};
      return rpc('usverse_submit_feedback', {
        p_message: p.message, p_category: p.category || 'bug',
        p_user_id: p.userId || null, p_nickname: p.nickname || null,
        p_app_version: p.appVersion || APP_VERSION, p_user_agent: p.userAgent || null
      });
    }
  };
})(typeof window !== 'undefined' ? window : this);
