// Asset loader for Dragon Dungeon (offline file:// friendly)
window.GameAssets = (function () {
  const MANIFEST = {
    dragon_idle: 'assets/dragon_idle.png',
    dragon_walk: 'assets/dragon_walk.png',
    dragon_run: 'assets/dragon_run.png',
    dragon_fire: 'assets/dragon_fire.png',
    dragon_dash: 'assets/dragon_dash.png',
    dragon_tail: 'assets/dragon_tail.png',
    dragon_avatar: 'assets/dragon_avatar.png',
    boss_idle: 'assets/boss_idle.png',
    boss_headbutt: 'assets/boss_headbutt.png',
    boss_rice: 'assets/boss_rice.png',
    boss_avatar: 'assets/boss_avatar.png',
    skel_swordsman: 'assets/skel_swordsman.png',
    skel_archer: 'assets/skel_archer.png',
    skel_mage: 'assets/skel_mage.png',
    skel_knight: 'assets/skel_knight.png',
    rice_bowl: 'assets/rice_bowl.png',
    dungeon_bg: 'assets/dungeon_bg.jpg'
  };

  const images = {};

  function loadAll(onProgress) {
    const entries = Object.entries(MANIFEST);
    let loaded = 0;
    const total = entries.length;

    return new Promise((resolve) => {
      entries.forEach(([key, src]) => {
        const img = new Image();
        img.onload = () => {
          images[key] = img;
          loaded++;
          if (onProgress) onProgress(loaded, total);
          if (loaded >= total) resolve(images);
        };
        img.onerror = () => {
          console.warn('Failed to load asset:', src);
          images[key] = null;
          loaded++;
          if (onProgress) onProgress(loaded, total);
          if (loaded >= total) resolve(images);
        };
        img.src = src;
      });
    });
  }

  return {
    images,
    loadAll,
    DRAGON_FRAME_W: 320,
    DRAGON_FRAME_H: 360,
    DRAGON_FRAMES: 6,
    DRAGON_FOOT_Y: 344
  };
})();
