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
      count: 6,
      colors: ['#d7a6ff', '#7ce7ff', '#ffd28e', '#ff9ec8', '#8cffc1', '#c7b8ff']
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
