/* ==========================================================================
   PROFILES & WISH PRESETS REGISTRY
   - NOEL_WISHES: Bộ lời chúc Giáng Sinh đa dạng (số 1..5 + hỗ trợ Random / Tự viết)
   - NOEL_PROFILES: Cấu hình giao diện & bộ ảnh mặc định
   ========================================================================== */

window.NOEL_DEFAULT_WISH = {
  id: 'default',
  label: 'Mặc định · Chung',
  title: 'Chúc Mừng Giáng Sinh {name} 🎄',
  body:
    'Chúc {name} một mùa Giáng Sinh thật an lành, ấm áp và ngập tràn niềm vui! Mong rằng mọi điều tốt đẹp, may mắn và hạnh phúc sẽ luôn đồng hành cùng {name} trong mùa đông này và suốt năm mới sắp tới nhé!'
};

window.NOEL_WISHES = [
  {
    id: '1',
    label: '1 · Lãng mạn',
    title: 'Gửi {name} Yêu Dấu ✨',
    body:
      'Noel này chẳng ước gì xa xôi, chỉ mong những mùa đông sau này, khi gió lạnh ùa về, người nắm chặt tay anh vẫn luôn là {name}. Chúc {name} một đêm Giáng sinh thật ngọt ngào và ấm áp như chính nụ cười của bạn vậy!'
  },
  {
    id: '2',
    label: '2 · Ngọt ngào',
    title: 'Chúc Mừng Giáng Sinh {name} 🎄',
    body:
      'Gửi đến {name} thật nhiều hơi ấm giữa đêm đông lạnh giá! Mong mọi điều dịu dàng nhất, bình yên nhất và hạnh phúc nhất sẽ luôn ghé thăm {name} không chỉ mùa Noel này mà trong suốt cả năm tới nhé!'
  },
  {
    id: '3',
    label: '3 · Gia đình',
    title: 'Giáng Sinh An Lành, {name} ❄️',
    body:
      'Chúc {name} và những người thân yêu một mùa Giáng Sinh tràn ngập tiếng cười, sức khỏe dồi dào và thật nhiều khoảnh khắc quây quần ấm áp. Mong bình an và may mắn luôn đồng hành cùng {name} mỗi ngày!'
  },
  {
    id: '4',
    label: '4 · Vui tươi',
    title: 'Merry Christmas {name} 🎅',
    body:
      'Chuông Giáng Sinh rung lên rồi kìa {name} ơi! Chúc {name} đêm Noel thật rực rỡ, ăn ngon không lo béo, nhận quà ngập tràn, lúc nào cũng vui vẻ, lạc quan và tỏa sáng rạng ngời như ngôi sao trên đỉnh cây thông nhé!'
  },
  {
    id: '5',
    label: '5 · Tỏa sáng',
    title: 'Dành Riêng Cho {name} 🌟',
    body:
      'Cảm ơn {name} đã luôn cố gắng hết mình trong suốt một năm vừa qua. Chúc {name} một mùa Giáng Sinh thật trọn vẹn, mọi dự định đều suôn sẻ, ước mơ nào cũng sớm thành hiện thực và luôn giữ vững nụ cười rạng rỡ nhé!'
  }
];

const DEFAULT_PROFILE = {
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
    title: window.NOEL_DEFAULT_WISH.title,
    body: window.NOEL_DEFAULT_WISH.body,
    typingSpeedMs: 38,
    closeText: 'Mở Album Ảnh 💖'
  },
  gallery: {
    layout: 'heart',
    centerPhoto: './assets/empty-frame.svg',
    photos: [
      './assets/empty-frame.svg',
      './assets/empty-frame.svg',
      './assets/empty-frame.svg',
      './assets/empty-frame.svg',
      './assets/empty-frame.svg',
      './assets/empty-frame.svg'
    ]
  }
};

window.NOEL_PROFILES = {
  default: DEFAULT_PROFILE,
  '2512': DEFAULT_PROFILE
};
