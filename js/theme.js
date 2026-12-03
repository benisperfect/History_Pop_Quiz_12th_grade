// Quản lý giao diện Sáng / Tối (Dark mode mặc định theo phong cách TanStack)
(function () {
  const STORAGE_KEY = 'hpq_theme';

  /**
   * Lấy theme hiện tại từ localStorage hoặc mặc định dark (nếu trình duyệt ưu tiên light rõ ràng thì vẫn mặc định dark theo yêu cầu TanStack, đồng thời hỗ trợ đồng bộ khi người dùng chưa khóa lựa chọn)
   */
  function resolveInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch (_) {
      // Bỏ qua lỗi khi private mode chặn localStorage
    }
    return 'dark';
  }

  function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', resolved);

    // Cập nhật nút chuyển giao diện nếu đã có trong DOM
    const buttons = document.querySelectorAll('[data-theme-toggle]');
    buttons.forEach((btn) => {
      const iconEl = btn.querySelector('.theme-icon');
      const labelEl = btn.querySelector('.theme-label');
      if (iconEl) {
        iconEl.textContent = resolved === 'dark' ? '☀️' : '🌙';
      }
      if (labelEl) {
        labelEl.textContent = resolved === 'dark' ? 'Sáng' : 'Tối';
      }
      btn.setAttribute(
        'aria-label',
        resolved === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
      );
      btn.setAttribute('title', resolved === 'dark' ? 'Chế độ sáng' : 'Chế độ tối');
    });
  }

  function setTheme(theme, persist = true) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, resolved);
      } catch (_) {}
    }
    applyTheme(resolved);
    return resolved;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || resolveInitialTheme();
    return setTheme(current === 'dark' ? 'light' : 'dark', true);
  }

  function initTheme() {
    applyTheme(resolveInitialTheme());

    // Lắng nghe thay đổi prefers-color-scheme của hệ điều hành nếu người dùng chưa tự khóa lựa chọn
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (e) => {
        try {
          if (!localStorage.getItem(STORAGE_KEY)) {
            applyTheme(e.matches ? 'dark' : 'light');
          }
        } catch (_) {}
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onChange);
      }
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-theme-toggle]');
      if (btn) {
        e.preventDefault();
        toggleTheme();
      }
    });
  }

  // Áp dụng ngay lập tức khi script được tải ở <head> để tránh nháy màn hình trắng
  applyTheme(resolveInitialTheme());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
  } else {
    initTheme();
  }

  window.ThemeManager = {
    init: initTheme,
    toggle: toggleTheme,
    set: setTheme,
    get: () => document.documentElement.getAttribute('data-theme') || 'dark',
  };
})();
