/* ==========================================================================
   PASSCODE PROFILES REGISTRY
   Mỗi mã 4 số ánh xạ tới một giao diện, hiệu ứng, lời chúc & bộ ảnh riêng.
   Sau này bạn chỉ cần thêm mã mới vào NOEL_PROFILES (và thư mục Image/<mã>/)!
   ========================================================================== */

window.NOEL_PROFILES = {
  '2512': {
    id: 'princess-noel',
    name: 'Đêm Noel Kỳ Diệu',
    themeClass: 'theme-midnight',
    scene: 'particleTree',
    music: 'jingleBells', // 'jingleBells' | 'silentNight'
    treeHint: 'Chạm vào cây thông nhé 🎄',
    butterflies: {
      enabled: true,
      count: 14,
      palettes: [
        { primary: '#e0aaff', secondary: '#72efdd', accent: '#ffffff' },
        { primary: '#7ce7ff', secondary: '#a78bfa', accent: '#e0faff' },
        { primary: '#ffd28e', secondary: '#ff7eb6', accent: '#fff6d6' },
        { primary: '#ff9ec8', secondary: '#ffd6a5', accent: '#fff0f6' },
        { primary: '#8cffc1', secondary: '#56cfe1', accent: '#e8fff3' },
        { primary: '#c7b8ff', secondary: '#ff99c8', accent: '#f5f0ff' },
        { primary: '#ffbf69', secondary: '#ff5d8f', accent: '#fff3d1' },
        { primary: '#9bf6ff', secondary: '#caffbf', accent: '#ffffff' }
      ]
    },
    fallingNoel: {
      enabled: true,
      count: 26
    },
    letter: {
      title: 'Chào Công Chúa',
      body:
        'Noel này chẳng ước gì xa xôi, chỉ mong những mùa đông sau này, khi gió lạnh ùa về, người nắm chặt tay anh vẫn luôn là em. Chúc em một đêm Giáng sinh ngọt ngào như chính nụ cười của em vậy. Yêu em!',
      typingSpeedMs: 42,
      closeText: 'Đóng'
    },
    gallery: {
      layout: 'heart',
      centerPhoto: './Image/2512/1.jpg',
      photos: [
        './Image/2512/1.jpg',
        './Image/2512/2.jpg',
        './Image/2512/3.jpg',
        './Image/2512/4.jpg',
        './Image/2512/5.jpg',
        './Image/2512/6.jpg'
      ]
    }
  }
};

