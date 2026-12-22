import React from 'react';

interface ItemIconProps {
  name: string;
  size?: number;
  className?: string;
}

/**
 * Hand-crafted painterly survival SVG icons matching the in-world Canvas drop art.
 */
export function ItemIcon({ name, size = 32, className = '' }: ItemIconProps) {
  const key = name.toLowerCase();
  const s = { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', className };

  const renderArtwork = (): React.ReactNode => {
    if (key.includes('hacha')) {
      return (
        <>
          <path d="M9 28L23 11" stroke="#6c492a" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M9 28L22 12" stroke="#9b6e42" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 7C23 7 28 10 29 15L22 18L16 12L18 7Z" fill="#8f989e" stroke="#222629" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M23 9C26 10 27.5 12 28 14.5L24.5 15.5L21.5 11.5L23 9Z" fill="#c7d0d6" />
          <path d="M17.5 11.5L21 15.5" stroke="#d9b98b" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('pico')) {
      return (
        <>
          <path d="M10 29L22 12" stroke="#6e4b2e" strokeWidth="4" strokeLinecap="round" />
          <path d="M9 12C15 8 23 8 29 15L26 18C22 13 16 12 11 15L9 12Z" fill="#e6dcc6" stroke="#2b2620" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12 11.5C17 9.5 22 10 26 14" stroke="#fff7e6" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M18 11L21 15" stroke="#c9a574" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('lanza')) {
      return (
        <>
          <path d="M7 29L25 11" stroke="#6e492a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M22 8L30 6L28 14L23 13L22 8Z" fill="#9fb0ba" stroke="#1f2529" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M24 9L29 7L27 12" fill="#d7e4ec" />
          <path d="M20 13L23 16" stroke="#c94b3b" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('caña')) {
      return (
        <>
          <path d="M8 29Q14 14 27 8" stroke="#7d5632" strokeWidth="3" strokeLinecap="round" />
          <path d="M27 8V23" stroke="#d9d2c3" strokeWidth="1.3" strokeDasharray="2 1" />
          <path d="M27 23C27 25 25 26 24 24.5" stroke="#d7e2e8" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="14" cy="21" r="2.2" fill="#c9a574" stroke="#2c2218" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('antorcha')) {
      return (
        <>
          <path d="M12 29L21 15" stroke="#6e4b2e" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M18.5 14L23.5 17" stroke="#b39c7d" strokeWidth="4" strokeLinecap="round" />
          <path d="M21 6C26 9 27 14 22.5 16.5C18 14 17 10 21 6Z" fill="#e05b24" />
          <path d="M21.5 9C24 11 24.5 13.5 22 15C19.5 13.5 19.5 11.5 21.5 9Z" fill="#ffd166" />
        </>
      );
    }
    if (key.includes('escudo')) {
      return (
        <>
          <path d="M18 5L29 9V19C29 25 24 29 18 32C12 29 7 25 7 19V9L18 5Z" fill="#7c5332" stroke="#251a11" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 8L26 11V18.5C26 23 22.5 26 18 28.5C13.5 26 10 23 10 18.5V11L18 8Z" fill="#9c6c43" />
          <path d="M18 8V28.5" stroke="#4f331d" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="3.6" fill="#d9a15b" stroke="#3c2614" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('mochila')) {
      return (
        <>
          <rect x="9" y="10" width="18" height="20" rx="5" fill="#7c6340" stroke="#261f16" strokeWidth="1.6" />
          <path d="M10 12C10 9 13 7 18 7C23 7 26 9 26 12V16H10V12Z" fill="#9c7e52" stroke="#261f16" strokeWidth="1.4" />
          <rect x="13" y="20" width="10" height="7" rx="2" fill="#5e4a30" stroke="#2b2116" strokeWidth="1.2" />
          <rect x="16.5" y="15" width="3" height="4" rx="1" fill="#e5b869" />
        </>
      );
    }
    if (key.includes('fogata')) {
      return (
        <>
          <ellipse cx="18" cy="26" rx="12" ry="5" fill="#595e5c" stroke="#1f2221" strokeWidth="1.3" />
          <path d="M11 26L25 22M11 22L25 26" stroke="#5e3c20" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M18 6C24 12 26 19 22 24C19 26 16 26 14 24C10 19 12 12 18 6Z" fill="#d94e1f" />
          <path d="M18 11C21.5 15 22 19.5 19.5 22.5C17 24 15.5 23 14.5 21C14 18 15.5 14 18 11Z" fill="#ffc857" />
        </>
      );
    }
    if (key.includes('refugio')) {
      return (
        <>
          <path d="M5 27L18 9L31 27H5Z" fill="#3a332b" stroke="#1f1b16" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M4 26L18 7L32 26L27 26L18 13L9 26H4Z" fill="#ccbba0" stroke="#2c241b" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 7V26" stroke="#6c4b2e" strokeWidth="1.8" />
        </>
      );
    }
    if (key.includes('trampa')) {
      return (
        <>
          <rect x="7" y="13" width="22" height="14" rx="2" stroke="#9e7446" strokeWidth="2.4" fill="rgba(120,86,48,0.22)" />
          <path d="M8 14L28 26M28 14L8 26M14 13V27M22 13V27" stroke="#c9b48d" strokeWidth="1.4" />
          <circle cx="18" cy="20" r="3" fill="#d98a36" />
        </>
      );
    }
    if (key.includes('coco')) {
      return (
        <>
          <circle cx="18" cy="19" r="10.5" fill="#6b4426" stroke="#24160b" strokeWidth="1.6" />
          <path d="M12 13C15 10 21 10 23 13" stroke="#9c6b41" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="14.5" cy="21" r="1.6" fill="#2e1b0e" />
          <circle cx="19" cy="22.5" r="1.6" fill="#2e1b0e" />
          <circle cx="17.5" cy="18.2" r="1.4" fill="#2e1b0e" />
        </>
      );
    }
    if (key.includes('bayas rojas')) {
      return (
        <>
          <path d="M18 9C15 6 10 7 9 11C13 13 16 12 18 9Z" fill="#4f8f46" stroke="#1e381a" strokeWidth="1.2" />
          <path d="M18 9C21 6 26 7 27 11C23 13 20 12 18 9Z" fill="#3f7a38" stroke="#1e381a" strokeWidth="1.2" />
          <circle cx="13" cy="19" r="5" fill="#c93c2e" stroke="#3d120e" strokeWidth="1.3" />
          <circle cx="22.5" cy="19" r="5" fill="#b53326" stroke="#3d120e" strokeWidth="1.3" />
          <circle cx="18" cy="24" r="5.2" fill="#d94838" stroke="#3d120e" strokeWidth="1.3" />
          <circle cx="11.5" cy="17.2" r="1.4" fill="#ffb3a8" />
          <circle cx="16.5" cy="22.2" r="1.4" fill="#ffb3a8" />
        </>
      );
    }
    if (key.includes('bayas negras')) {
      return (
        <>
          <path d="M18 9C14 6 9 8 10 12C14 13 17 11 18 9Z" fill="#3b5e36" />
          <circle cx="13" cy="20" r="5" fill="#3c264a" stroke="#180e20" strokeWidth="1.4" />
          <circle cx="22.5" cy="20" r="5" fill="#2e1b3b" stroke="#180e20" strokeWidth="1.4" />
          <circle cx="18" cy="24" r="5.2" fill="#4f3361" stroke="#180e20" strokeWidth="1.4" />
          <circle cx="11.8" cy="18.2" r="1.3" fill="#b796cc" />
          <circle cx="16.6" cy="22.2" r="1.3" fill="#b796cc" />
        </>
      );
    }
    if (key.includes('pescado asado') || key.includes('asar pescado')) {
      return (
        <>
          <path d="M6 19C10 11 22 10 28 18C22 26 10 26 6 19Z" fill="#b86b35" stroke="#301a0b" strokeWidth="1.5" />
          <path d="M26 18L32 12V24L26 18Z" fill="#9c5628" stroke="#301a0b" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M14 13L17 23M19 13L22 23" stroke="#5c2d10" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="11.5" cy="17.5" r="1.4" fill="#1e140c" />
        </>
      );
    }
    if (key.includes('pescado')) {
      return (
        <>
          <path d="M6 19C10 11 22 10 28 18C22 26 10 26 6 19Z" fill="#5b9ab5" stroke="#142b36" strokeWidth="1.5" />
          <path d="M26 18L32 12V24L26 18Z" fill="#467c94" stroke="#142b36" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M11 14C15 12 21 12 25 16" stroke="#b3e1f2" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="11.5" cy="17.5" r="1.5" fill="#142b36" />
          <circle cx="11" cy="17" r="0.6" fill="#fff" />
        </>
      );
    }
    if (key.includes('carne ahumada') || key.includes('ahumar')) {
      return (
        <>
          <path d="M8 21C8 14 14 10 22 11C28 12 29 19 25 24C21 28 8 27 8 21Z" fill="#7d4429" stroke="#241108" strokeWidth="1.5" />
          <path d="M12 19C15 16 20 15 24 18" stroke="#c9885b" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19" cy="19" r="3.4" fill="#e8dcc6" stroke="#47281a" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('carne')) {
      return (
        <>
          <path d="M8 21C8 14 14 10 22 11C28 12 29 19 25 24C21 28 8 27 8 21Z" fill="#b84237" stroke="#36100c" strokeWidth="1.5" />
          <path d="M11 19C14 15 19 14 24 16" stroke="#e38d84" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19" cy="19" r="3.6" fill="#f0e6d2" stroke="#5c211b" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('cangrejo')) {
      return (
        <>
          <path d="M9 19L5 15M9 22L5 25M27 19L31 15M27 22L31 25" stroke="#8c2e20" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="18" cy="21" rx="9" ry="6.5" fill="#cf4e38" stroke="#3b120b" strokeWidth="1.4" />
          <circle cx="11" cy="12" r="3.4" fill="#e36d54" stroke="#3b120b" strokeWidth="1.2" />
          <circle cx="25" cy="12" r="3.4" fill="#e36d54" stroke="#3b120b" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('almeja')) {
      return (
        <>
          <path d="M8 22C8 13 13 9 18 9C23 9 28 13 28 22L18 28L8 22Z" fill="#dfd4bf" stroke="#3b3428" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 27V11M18 27L12 13M18 27L24 13" stroke="#9e917a" strokeWidth="1.2" />
          <ellipse cx="18" cy="21" rx="4.5" ry="2.2" fill="#f7f0e1" />
        </>
      );
    }
    if (key.includes('sopa')) {
      return (
        <>
          <path d="M7 18H29C28 26 23 29 18 29C13 29 8 26 7 18Z" fill="#825634" stroke="#24160b" strokeWidth="1.5" />
          <ellipse cx="18" cy="18" rx="11" ry="3.8" fill="#c9854a" stroke="#472811" strokeWidth="1.2" />
          <path d="M14 13Q13 10 15 8M19 12Q18 9 20 7M23 13Q22 10 24 8" stroke="#e8e0d0" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        </>
      );
    }
    if (key.includes('seta')) {
      return (
        <>
          <path d="M15 20V28C15 29.5 21 29.5 21 28V20" fill="#e6dcc6" stroke="#362c22" strokeWidth="1.4" />
          <path d="M7 20C7 12 12 8 18 8C24 8 29 12 29 20H7Z" fill="#c95a3e" stroke="#36140c" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="14" cy="14" r="1.8" fill="#f5ead4" />
          <circle cx="21" cy="12.5" r="1.6" fill="#f5ead4" />
          <circle cx="23" cy="17" r="1.3" fill="#f5ead4" />
        </>
      );
    }
    if (key.includes('agua')) {
      return (
        <>
          <path d="M18 6C18 6 9 16 9 22C9 27 13 30 18 30C23 30 27 27 27 22C27 16 18 6 18 6Z" fill="#4f9cc2" stroke="#132e3d" strokeWidth="1.5" />
          <path d="M14 21C14 18 16 15 17 13" stroke="#bce8fa" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('antiséptico')) {
      return (
        <>
          <rect x="14" y="6" width="8" height="4" rx="1" fill="#a88154" stroke="#2e2112" strokeWidth="1.2" />
          <path d="M14 10H22L26 24C26 27.5 23 30 18 30C13 30 10 27.5 10 24L14 10Z" fill="#4fa67c" stroke="#132e20" strokeWidth="1.5" />
          <path d="M18 16V24M14 20H22" stroke="#e9fff2" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('infusión')) {
      return (
        <>
          <path d="M10 17H26L24 27C23.5 28.5 21 29.5 18 29.5C15 29.5 12.5 28.5 12 27L10 17Z" fill="#6b9e70" stroke="#1d3320" strokeWidth="1.5" />
          <path d="M18 17C18 12 22 9 26 9C25 13 22 16 18 17Z" fill="#82cf8c" stroke="#1d3320" strokeWidth="1.2" />
          <path d="M13 12Q12 9 14 7M17 11Q16 8 18 6" stroke="#dff2e2" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        </>
      );
    }
    if (key.includes('vendaje')) {
      return (
        <>
          <rect x="7" y="13" width="22" height="11" rx="3" transform="rotate(-12 18 18)" fill="#e8e0cf" stroke="#363026" strokeWidth="1.4" />
          <path d="M18 14V23M13.5 18.5H22.5" stroke="#c9493b" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('hierba')) {
      return (
        <>
          <path d="M18 29V12" stroke="#386e3e" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 22C12 22 9 18 9 14C13 14 17 17 18 22Z" fill="#59ad68" stroke="#1d3b22" strokeWidth="1.2" />
          <path d="M18 20C24 20 27 16 27 12C23 12 19 15 18 20Z" fill="#6cc47a" stroke="#1d3b22" strokeWidth="1.2" />
          <circle cx="18" cy="10" r="2.8" fill="#f5e396" />
        </>
      );
    }
    if (key.includes('tronco')) {
      return (
        <>
          <rect x="6" y="12" width="24" height="12" rx="4" fill="#6e4b2d" stroke="#24160a" strokeWidth="1.5" />
          <ellipse cx="26" cy="18" rx="4" ry="6" fill="#c79e6f" stroke="#24160a" strokeWidth="1.4" />
          <ellipse cx="26" cy="18" rx="2" ry="3.2" fill="none" stroke="#856038" strokeWidth="1.2" />
          <path d="M9 15H20" stroke="#946841" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('madera seca')) {
      return (
        <>
          <path d="M7 24L27 11" stroke="#9c7e5b" strokeWidth="5" strokeLinecap="round" />
          <path d="M9 12L28 24" stroke="#b59770" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M11 23L25 14" stroke="#d4bc98" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('madera')) {
      return (
        <>
          <path d="M7 23L27 13" stroke="#6b4829" strokeWidth="6" strokeLinecap="round" />
          <path d="M8 21L26 12" stroke="#996b42" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M17 16L22 9" stroke="#6b4829" strokeWidth="3.2" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('carbón')) {
      return (
        <>
          <path d="M8 22L12 11L23 9L28 19L23 27L12 26L8 22Z" fill="#2c3030" stroke="#121414" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 11L20 14L23 9" stroke="#5a6161" strokeWidth="1.4" />
          <path d="M17 21L22 23" stroke="#e86f38" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        </>
      );
    }
    if (key.includes('pedernal')) {
      return (
        <>
          <path d="M9 24L13 10L24 8L27 19L19 28L9 24Z" fill="#465866" stroke="#192129" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13 10L24 8L19 17L13 10Z" fill="#89b0c7" />
          <path d="M18 17L27 19L19 28L18 17Z" fill="#2e3b45" />
        </>
      );
    }
    if (key.includes('piedra afilada')) {
      return (
        <>
          <path d="M18 6L27 22L18 30L9 22L18 6Z" fill="#8a9194" stroke="#222629" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 6L27 22L18 20V6Z" fill="#bcc4c7" />
        </>
      );
    }
    if (key.includes('piedra')) {
      return (
        <>
          <path d="M7 22L10 13L19 9L28 15L26 25L15 27L7 22Z" fill="#737875" stroke="#242625" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10 13L19 9L21 16L12 18L10 13Z" fill="#a8ada8" />
        </>
      );
    }
    if (key.includes('cuerda')) {
      return (
        <>
          <ellipse cx="18" cy="18" rx="10" ry="8" stroke="#b89861" strokeWidth="4.4" fill="none" />
          <ellipse cx="18" cy="18" rx="5.5" ry="4" stroke="#8c6f3e" strokeWidth="3.2" fill="none" />
          <path d="M26 21L30 28" stroke="#b89861" strokeWidth="3.4" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('fibra')) {
      return (
        <>
          <path d="M9 26Q14 14 23 8M12 28Q18 16 26 11M15 29Q22 18 28 15" stroke="#8aa862" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 20L21 22" stroke="#d4bd88" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('resina')) {
      return (
        <>
          <path d="M18 7C24 14 27 19 25 24C23 28 13 28 11 24C9 19 12 14 18 7Z" fill="#d98924" stroke="#452707" strokeWidth="1.5" />
          <ellipse cx="15.5" cy="19" rx="2.4" ry="4.5" transform="rotate(-15 15.5 19)" fill="#ffd880" opacity="0.78" />
        </>
      );
    }
    if (key.includes('hueso')) {
      return (
        <>
          <path d="M11 25L25 11" stroke="#ede5d2" strokeWidth="5.2" strokeLinecap="round" />
          <circle cx="9.5" cy="23.5" r="3" fill="#ede5d2" stroke="#4a4236" strokeWidth="1.1" />
          <circle cx="12.5" cy="26.5" r="3" fill="#ede5d2" stroke="#4a4236" strokeWidth="1.1" />
          <circle cx="23.5" cy="9.5" r="3" fill="#ede5d2" stroke="#4a4236" strokeWidth="1.1" />
          <circle cx="26.5" cy="12.5" r="3" fill="#ede5d2" stroke="#4a4236" strokeWidth="1.1" />
        </>
      );
    }
    if (key.includes('piel')) {
      return (
        <>
          <path d="M8 10C13 12 23 12 28 10L26 26C22 25 14 25 10 26L8 10Z" fill="#9c6a3e" stroke="#2e1d0f" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11 14H25" stroke="#c49160" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('tela')) {
      return (
        <>
          <path d="M8 12L28 9L25 26L7 24L8 12Z" fill="#d9cbb0" stroke="#3d3529" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11 16L24 14M10 20L22 19" stroke="#a69474" strokeWidth="1.4" strokeDasharray="3 2" />
        </>
      );
    }
    if (key.includes('bobina')) {
      return (
        <>
          <rect x="9" y="11" width="18" height="14" rx="3" fill="#c9743c" stroke="#381d0b" strokeWidth="1.5" />
          <path d="M9 15H27M9 18H27M9 21H27" stroke="#f0a86e" strokeWidth="1.8" />
          <path d="M9 11V25M27 11V25" stroke="#636c70" strokeWidth="3" />
        </>
      );
    }
    if (key.includes('batería')) {
      return (
        <>
          <rect x="8" y="12" width="20" height="16" rx="2.5" fill="#3a4c54" stroke="#141c20" strokeWidth="1.5" />
          <rect x="11" y="9" width="4" height="3.5" fill="#c9493b" />
          <rect x="21" y="9" width="4" height="3.5" fill="#8d99a0" />
          <path d="M19 15L15 21H19L17 26L22 19H18L19 15Z" fill="#f5c65b" />
        </>
      );
    }
    if (key.includes('radio')) {
      return (
        <>
          <path d="M24 13L28 5" stroke="#99a8ad" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="7" y="13" width="22" height="16" rx="2.5" fill="#4f5b5e" stroke="#181f21" strokeWidth="1.5" />
          <rect x="10" y="16" width="11" height="6" rx="1" fill="#1e2b27" />
          <circle cx="24.5" cy="19" r="2.2" fill="#d98a36" />
          <path d="M10 25H26" stroke="#7d8a8e" strokeWidth="1.5" strokeDasharray="2 2" />
        </>
      );
    }
    if (key.includes('arco')) {
      return (
        <>
          <path d="M10 27C10 15 15 8 25 8" stroke="#855a34" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M10 27L25 8" stroke="#dfd5bf" strokeWidth="1.3" />
          <path d="M8 22L27 11" stroke="#6e4b2e" strokeWidth="2" strokeLinecap="round" />
          <path d="M24 10L29 10L27 14Z" fill="#a8b8c2" />
        </>
      );
    }
    if (key.includes('flecha')) {
      return (
        <>
          <path d="M8 28L26 10" stroke="#7d5632" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M23 9L29 7L27 13Z" fill="#b8c6cf" stroke="#1f2529" strokeWidth="1" />
          <path d="M9 24L6 29L12 27" fill="#e8963c" />
        </>
      );
    }
    if (key.includes('armadura')) {
      const fill = key.includes('hierro') ? '#7d8a91' : key.includes('hueso') ? '#dfd6c1' : '#8f5d38';
      const hi = key.includes('hierro') ? '#b6c5cc' : key.includes('hueso') ? '#f7f1e3' : '#b87f52';
      return (
        <>
          <path d="M11 8L15 7L18 10L21 7L25 8L29 13L25 17V29H11V17L7 13L11 8Z" fill={fill} stroke="#1d1a16" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 11L18 14L22 11V24H14V11Z" fill={hi} opacity="0.55" />
          <path d="M11 22H25" stroke="#2c241b" strokeWidth="2" />
        </>
      );
    }
    if (key.includes('casco')) {
      return (
        <>
          <path d="M8 21C8 12 12 8 18 8C24 8 28 12 28 21H8Z" fill="#8d999e" stroke="#1f2426" strokeWidth="1.5" />
          <path d="M6 21H30V24H6V21Z" fill="#636e73" stroke="#1f2426" strokeWidth="1.3" />
          <circle cx="18" cy="14" r="3" fill="#ffd475" stroke="#4f3915" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('cofre')) {
      return (
        <>
          <rect x="6" y="13" width="24" height="15" rx="2" fill="#7c522c" stroke="#24170c" strokeWidth="1.5" />
          <path d="M6 16C6 11 9 9 18 9C27 9 30 11 30 16H6Z" fill="#9c6a3b" stroke="#24170c" strokeWidth="1.4" />
          <rect x="11" y="9.5" width="3" height="18.5" fill="#4f5659" />
          <rect x="22" y="9.5" width="3" height="18.5" fill="#4f5659" />
          <rect x="16" y="15" width="4" height="5" rx="1" fill="#f0c45f" />
        </>
      );
    }
    if (key.includes('casa') || key.includes('cabaña')) {
      return (
        <>
          <rect x="8" y="17" width="20" height="12" fill={key.includes('grande') ? '#8d8c7f' : '#8a623f'} stroke="#261b12" strokeWidth="1.4" />
          <path d="M4 18L18 6L32 18H4Z" fill={key.includes('grande') ? '#416358' : '#8f442f'} stroke="#241610" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="15" y="21" width="6" height="8" fill="#4a311c" />
          <rect x="10" y="20" width="3.5" height="3.5" fill="#ffd478" />
          <rect x="22.5" y="20" width="3.5" height="3.5" fill="#ffd478" />
        </>
      );
    }
    if (key.includes('huerto')) {
      return (
        <>
          <rect x="5" y="14" width="26" height="14" rx="2" fill="#5e4026" stroke="#24180e" strokeWidth="1.4" />
          <rect x="8" y="17" width="20" height="8" fill="#3a2a1c" />
          <circle cx="12" cy="19" r="3" fill="#52ad57" />
          <circle cx="18" cy="20" r="3" fill="#eb8428" />
          <circle cx="24" cy="19" r="3" fill="#52ad57" />
        </>
      );
    }
    if (key.includes('linterna')) {
      return (
        <>
          <path d="M14 9C14 6 22 6 22 9" stroke="#5b666b" strokeWidth="2" fill="none" />
          <rect x="12" y="10" width="12" height="17" rx="2" fill="#485257" stroke="#181c1e" strokeWidth="1.4" />
          <rect x="14" y="13" width="8" height="10" rx="1" fill="#7be8ff" />
          <circle cx="18" cy="18" r="2.6" fill="#e6fbff" />
        </>
      );
    }
    if (key.includes('brújula')) {
      return (
        <>
          <circle cx="18" cy="19" r="10.5" fill="#b89253" stroke="#2c2010" strokeWidth="1.6" />
          <circle cx="18" cy="19" r="8" fill="#f0e6d2" stroke="#5e4a2b" strokeWidth="1" />
          <path d="M18 12L20.5 19L18 26L15.5 19Z" fill="#c9493b" />
          <path d="M18 19L20.5 19L18 26L15.5 19Z" fill="#36424a" />
        </>
      );
    }
    if (key.includes('lingote')) {
      return (
        <>
          <path d="M7 22L12 13H24L29 22L25 26H11L7 22Z" fill="#8b98a1" stroke="#1c2226" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 13H24L21 18H15L12 13Z" fill="#cbd8e0" />
        </>
      );
    }
    if (key.includes('hierro')) {
      return (
        <>
          <path d="M8 22L11 12L21 9L28 16L25 26L13 27L8 22Z" fill="#5e5d59" stroke="#1e1e1c" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="15" cy="17" r="2.6" fill="#d98c54" />
          <circle cx="21" cy="15" r="2.2" fill="#e09a64" />
          <circle cx="19" cy="22" r="2.4" fill="#c97d49" />
        </>
      );
    }
    if (key.includes('cristal')) {
      return (
        <>
          <path d="M10 25L13 13L18 18L16 26Z" fill="#3ca6c9" stroke="#132e38" strokeWidth="1.2" />
          <path d="M15 26L19 7L24 19L20 27Z" fill="#63dcff" stroke="#132e38" strokeWidth="1.3" />
          <path d="M22 26L25 14L28 23Z" fill="#3faed1" stroke="#132e38" strokeWidth="1.2" />
          <path d="M18 10L19 19" stroke="#d9f9ff" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('seda')) {
      return (
        <>
          <path d="M8 18C12 10 24 10 28 18C24 26 12 26 8 18Z" fill="#edf2f5" stroke="#5b666e" strokeWidth="1.3" />
          <path d="M11 18C15 14 21 14 25 18M11 18C15 22 21 22 25 18" stroke="#9fb0ba" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('pluma')) {
      return (
        <>
          <path d="M10 27C10 17 17 9 27 8C25 18 19 23 10 27Z" fill="#5fb4d9" stroke="#163645" strokeWidth="1.3" />
          <path d="M8 29L25 10" stroke="#e8e0cf" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('colmillo')) {
      return (
        <>
          <path d="M10 26C12 16 18 10 27 8C25 16 20 24 10 26Z" fill="#f0e7d1" stroke="#423929" strokeWidth="1.4" />
        </>
      );
    }
    if (key.includes('caparazón')) {
      return (
        <>
          <path d="M7 23C7 12 12 9 18 9C24 9 29 12 29 23H7Z" fill="#4f6b3e" stroke="#1d2916" strokeWidth="1.5" />
          <path d="M14 10L18 16L22 10M11 16L18 16L25 16M18 16V23" stroke="#85a66c" strokeWidth="1.4" />
        </>
      );
    }
    if (key.includes('veneno')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#9c7a4c" />
          <path d="M14 10H22L26 24C26 27 23 29 18 29C13 29 10 27 10 24L14 10Z" fill="#7c4fa3" stroke="#221130" strokeWidth="1.5" />
          <circle cx="16" cy="21" r="2.2" fill="#c38ef2" />
        </>
      );
    }
    if (key.includes('manzana')) {
      return (
        <>
          <path d="M18 11C18 8 20 6 22 7" stroke="#5e3d20" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 10C15 7 12 8 11 11C14 12 16 11 18 10Z" fill="#5aa34e" />
          <circle cx="18" cy="20" r="9" fill="#d44235" stroke="#3b120e" strokeWidth="1.4" />
          <circle cx="14.5" cy="17" r="2" fill="#ff9e94" opacity="0.8" />
        </>
      );
    }
    if (key.includes('plátano')) {
      return (
        <>
          <path d="M11 26C17 26 26 19 25 9C21 15 16 20 11 26Z" fill="#f0c94a" stroke="#54420e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M11 26C18 24 23 18 24 11" stroke="#ffe891" strokeWidth="1.5" fill="none" />
        </>
      );
    }
    if (key.includes('zanahoria')) {
      return (
        <>
          <path d="M18 13L15 7M18 13L21 7M18 13V6" stroke="#4ea346" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M13 13H23L18 29L13 13Z" fill="#eb8226" stroke="#4f2607" strokeWidth="1.4" strokeLinejoin="round" />
        </>
      );
    }
    if (key.includes('ensalada')) {
      return (
        <>
          <path d="M7 18H29C28 26 23 29 18 29C13 29 8 26 7 18Z" fill="#825634" stroke="#24160b" strokeWidth="1.4" />
          <circle cx="13" cy="16" r="4" fill="#d44235" />
          <circle cx="22" cy="16" r="4" fill="#f0c94a" />
          <circle cx="18" cy="14" r="4.2" fill="#5fb559" />
        </>
      );
    }
    if (key.includes('estofada')) {
      return (
        <>
          <path d="M6 17H30C29 26 24 29 18 29C12 29 7 26 6 17Z" fill="#5e3e24" stroke="#1f140a" strokeWidth="1.5" />
          <ellipse cx="18" cy="17" rx="11" ry="4" fill="#c46a35" />
          <circle cx="14" cy="16.5" r="2.3" fill="#eb9b34" />
          <circle cx="21" cy="17" r="2.5" fill="#854022" />
        </>
      );
    }
    if (key.includes('poción de vida')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#a88154" />
          <path d="M14 10H22L26 23C26 27 23 29 18 29C13 29 10 27 10 23L14 10Z" fill="#d94646" stroke="#360f0f" strokeWidth="1.5" />
          <path d="M15 19H21M18 16V22" stroke="#ffe5e5" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('poción de vigor')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#a88154" />
          <path d="M14 10H22L26 23C26 27 23 29 18 29C13 29 10 27 10 23L14 10Z" fill="#3a9cd9" stroke="#0d2a3d" strokeWidth="1.5" />
          <path d="M19 14L15 20H19L17 25L22 19H18L19 14Z" fill="#fff4b8" />
        </>
      );
    }
    if (key.includes('madera de palma')) {
      return (
        <>
          <rect x="6" y="13" width="24" height="10" rx="3" fill="#b58d5a" stroke="#42301a" strokeWidth="1.5" />
          <path d="M9 16H27M11 20H25" stroke="#d8b482" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="29" cy="18" r="2.8" fill="#dfc193" stroke="#42301a" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('madera de roble')) {
      return (
        <>
          <rect x="6" y="12" width="24" height="12" rx="3.5" fill="#7c4e2a" stroke="#2c1a0c" strokeWidth="1.5" />
          <path d="M9 16H25M10 20H26" stroke="#a66f41" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="29" cy="18" r="3.4" fill="#c79764" stroke="#2c1a0c" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('madera de manglar')) {
      return (
        <>
          <rect x="6" y="12" width="24" height="12" rx="3.5" fill="#524634" stroke="#211c14" strokeWidth="1.5" />
          <path d="M9 16H26M9 20H24" stroke="#6f7d57" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="29" cy="18" r="3.2" fill="#85755c" stroke="#211c14" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('madera de ceniza')) {
      return (
        <>
          <rect x="6" y="12" width="24" height="12" rx="3.5" fill="#3b3634" stroke="#181414" strokeWidth="1.5" />
          <path d="M9 16H25M11 20H26" stroke="#c96b3b" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
          <circle cx="29" cy="18" r="3.2" fill="#5e524e" stroke="#181414" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('tablon')) {
      return (
        <>
          <rect x="5" y="10" width="26" height="6.5" rx="1.5" fill="#b3824c" stroke="#3c2814" strokeWidth="1.4" />
          <rect x="6" y="19" width="25" height="6.5" rx="1.5" fill="#9c6e3b" stroke="#3c2814" strokeWidth="1.4" />
          <path d="M8 13H26M9 22H25" stroke="#d9ae7a" strokeWidth="1.2" opacity="0.7" />
        </>
      );
    }
    if (key.includes('clavo')) {
      return (
        <>
          <path d="M12 10L24 26M18 9L27 21" stroke="#9aa4ab" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="9" y="8" width="7" height="3" rx="1" transform="rotate(-32 9 8)" fill="#d0dae0" stroke="#283036" strokeWidth="1" />
          <rect x="15" y="7" width="7" height="3" rx="1" transform="rotate(-32 15 7)" fill="#d0dae0" stroke="#283036" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('sal marina')) {
      return (
        <>
          <path d="M9 24L15 11L21 13L27 24Z" fill="#f0f2f2" stroke="#6f7c82" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M15 11L18 24" stroke="#cfd8dc" strokeWidth="1.4" />
          <circle cx="14" cy="21" r="1.4" fill="#fff" />
          <circle cx="22" cy="20" r="1.4" fill="#fff" />
        </>
      );
    }
    if (key.includes('miel')) {
      return (
        <>
          <rect x="13" y="7" width="10" height="4" rx="1.5" fill="#c79e65" stroke="#422d14" strokeWidth="1.2" />
          <path d="M11 11H25C27 16 27 25 22 28H14C9 25 9 16 11 11Z" fill="#e69e2e" stroke="#4d2c08" strokeWidth="1.5" />
          <path d="M12 16H24" stroke="#ffd26e" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        </>
      );
    }
    if (key.includes('pescado salado')) {
      return (
        <>
          <path d="M7 18C12 11 22 11 27 18C22 25 12 25 7 18Z" fill="#9fb2bd" stroke="#28363e" strokeWidth="1.5" />
          <path d="M27 18L31 13V23L27 18Z" fill="#869ca8" stroke="#28363e" strokeWidth="1.3" />
          <circle cx="13" cy="17" r="1.3" fill="#1e2428" />
          <circle cx="19" cy="16" r="1.5" fill="#ffffff" />
          <circle cx="22" cy="20" r="1.2" fill="#ffffff" />
        </>
      );
    }
    if (key.includes('cangrejo asado')) {
      return (
        <>
          <ellipse cx="18" cy="19" rx="9" ry="6.5" fill="#d9532f" stroke="#471608" strokeWidth="1.5" />
          <path d="M10 15L6 11M26 15L30 11M11 23L7 26M25 23L29 26" stroke="#c44222" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15" cy="18" r="1.5" fill="#ffcf9e" opacity="0.8" />
        </>
      );
    }
    if (key.includes('pan de coco')) {
      return (
        <>
          <path d="M7 22C7 13 12 11 18 11C24 11 29 13 29 22C29 25 26 26 18 26C10 26 7 25 7 22Z" fill="#d69a56" stroke="#4a2e10" strokeWidth="1.5" />
          <path d="M13 14L15 19M18 13L19 19M23 14L24 18" stroke="#f7e2be" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('bollo de miel')) {
      return (
        <>
          <circle cx="18" cy="20" r="9.5" fill="#d99445" stroke="#47280a" strokeWidth="1.5" />
          <path d="M11 16C14 12 22 12 25 16C23 20 20 17 18 20C15 17 13 20 11 16Z" fill="#f7be3e" />
        </>
      );
    }
    if (key.includes('brocheta')) {
      return (
        <>
          <path d="M7 29L29 7" stroke="#6e4b2e" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="10" y="19" width="7" height="7" rx="2" transform="rotate(-45 10 19)" fill="#9c422c" stroke="#36140a" strokeWidth="1.2" />
          <rect x="16" y="13" width="6.5" height="6.5" rx="2" transform="rotate(-45 16 13)" fill="#d99241" stroke="#361e0a" strokeWidth="1.2" />
          <rect x="21" y="8" width="6" height="6" rx="2" transform="rotate(-45 21 8)" fill="#62a84a" stroke="#1d3614" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('guiso')) {
      return (
        <>
          <path d="M6 17H30C29 26 24 29 18 29C12 29 7 26 6 17Z" fill="#4f3622" stroke="#1f140a" strokeWidth="1.5" />
          <ellipse cx="18" cy="17" rx="11" ry="4" fill="#b85b2c" />
          <circle cx="13" cy="16.5" r="2.2" fill="#eb9b34" />
          <circle cx="22" cy="16.5" r="2.2" fill="#d9c6a3" />
          <path d="M14 10Q13 7 15 6M21 10Q20 7 22 6" stroke="#e8dfd0" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </>
      );
    }
    if (key.includes('pastel')) {
      return (
        <>
          <path d="M6 21L10 13H26L30 21C30 25 26 27 18 27C10 27 6 25 6 21Z" fill="#d69c56" stroke="#452c10" strokeWidth="1.5" />
          <ellipse cx="18" cy="14" rx="8.5" ry="3.5" fill="#9c2f3f" />
          <circle cx="15" cy="13.5" r="1.8" fill="#eb5466" />
          <circle cx="20" cy="14.2" r="1.8" fill="#eb5466" />
        </>
      );
    }
    if (key.includes('jugo')) {
      return (
        <>
          <path d="M11 12H25L23 28H13L11 12Z" fill="#f5b33d" stroke="#523508" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M21 12L25 5" stroke="#52a84a" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M13 17H23" stroke="#ffe49e" strokeWidth="2" opacity="0.85" />
        </>
      );
    }
    if (key.includes('fruta confitada')) {
      return (
        <>
          <circle cx="15" cy="20" r="6.5" fill="#e0583c" stroke="#4d180e" strokeWidth="1.3" />
          <circle cx="22" cy="18" r="6" fill="#f2b838" stroke="#4d3608" strokeWidth="1.3" />
          <circle cx="13" cy="18" r="1.8" fill="#fff0cc" opacity="0.85" />
          <circle cx="20" cy="16" r="1.6" fill="#fff0cc" opacity="0.85" />
        </>
      );
    }
    if (key.includes('té calmante')) {
      return (
        <>
          <path d="M9 16H24V22C24 26 21 28 16.5 28C12 28 9 26 9 22V16Z" fill="#689e83" stroke="#1b3026" strokeWidth="1.5" />
          <path d="M24 18C28 18 28 24 24 24" stroke="#1b3026" strokeWidth="1.8" fill="none" />
          <path d="M14 11Q13 8 15 7M19 11Q18 8 20 7" stroke="#f0e8d6" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        </>
      );
    }
    if (key.includes('silla')) {
      return (
        <>
          <rect x="11" y="7" width="14" height="10" rx="2" fill="#a87442" stroke="#362210" strokeWidth="1.5" />
          <rect x="9" y="17" width="18" height="4.5" rx="1.5" fill="#c78e54" stroke="#362210" strokeWidth="1.4" />
          <path d="M11 21.5V29M25 21.5V29" stroke="#5e3c1c" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('mesa')) {
      return (
        <>
          <rect x="4" y="12" width="28" height="6" rx="2" fill="#9e6c3d" stroke="#2f1e0e" strokeWidth="1.5" />
          <path d="M8 18V29M28 18V29" stroke="#5e3c1c" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="13" y="9" width="10" height="3.5" rx="1" fill="#e8dfd0" opacity="0.85" />
        </>
      );
    }
    if (key.includes('banco')) {
      return (
        <>
          <rect x="4" y="15" width="28" height="5.5" rx="2" fill="#b3824c" stroke="#382410" strokeWidth="1.5" />
          <path d="M8 20.5V28M28 20.5V28" stroke="#5c3a1a" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 11H28" stroke="#7a512a" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('cama')) {
      return (
        <>
          <rect x="4" y="14" width="28" height="12" rx="2.5" fill="#7c4f28" stroke="#2c1b0c" strokeWidth="1.5" />
          <rect x="6" y="11" width="9" height="6.5" rx="2" fill="#f0e8d6" stroke="#857862" strokeWidth="1.2" />
          <rect x="14" y="13" width="16" height="9.5" rx="2" fill="#9c4234" stroke="#38140e" strokeWidth="1.2" />
          <path d="M6 26V30M30 26V30" stroke="#4f3218" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('farol')) {
      return (
        <>
          <path d="M18 14V29M12 29H24" stroke="#3d3a36" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="13" y="6" width="10" height="10" rx="2" fill="#ffd970" stroke="#4a3818" strokeWidth="1.5" />
          <path d="M12 6H24L18 3L12 6Z" fill="#4f4840" />
        </>
      );
    }
    if (key.includes('alfombra')) {
      return (
        <>
          <rect x="5" y="10" width="26" height="16" rx="2" fill="#9c4133" stroke="#38140e" strokeWidth="1.5" />
          <rect x="8.5" y="13" width="19" height="10" rx="1" fill="#d9a452" stroke="#633219" strokeWidth="1.2" />
          <rect x="13" y="15.5" width="10" height="5" fill="#3a6b6e" />
        </>
      );
    }
    if (key.includes('velocidad')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#a88154" />
          <path d="M14 10H22L26 23C26 27 23 29 18 29C13 29 10 27 10 23L14 10Z" fill="#46c2a5" stroke="#10362e" strokeWidth="1.5" />
          <path d="M13 18H21M15 22H23" stroke="#d8fff5" strokeWidth="2.1" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('fuerza')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#a88154" />
          <path d="M14 10H22L26 23C26 27 23 29 18 29C13 29 10 27 10 23L14 10Z" fill="#e0702b" stroke="#421a06" strokeWidth="1.5" />
          <path d="M18 14L22 19L18 25L14 19Z" fill="#ffe5a3" />
        </>
      );
    }
    if (key.includes('sombra')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#6b5c7a" />
          <path d="M14 10H22L26 23C26 27 23 29 18 29C13 29 10 27 10 23L14 10Z" fill="#4b2f69" stroke="#1a0d26" strokeWidth="1.5" />
          <circle cx="18" cy="20" r="4.2" fill="#b48be0" opacity="0.78" />
        </>
      );
    }
    if (key.includes('tónico de pesca')) {
      return (
        <>
          <rect x="15" y="6" width="6" height="4" rx="1" fill="#a88154" />
          <path d="M14 10H22L26 23C26 27 23 29 18 29C13 29 10 27 10 23L14 10Z" fill="#2f85a8" stroke="#0d2a36" strokeWidth="1.5" />
          <path d="M13 20C16 17 20 17 23 20C20 23 16 23 13 20Z" fill="#c7f2ff" />
        </>
      );
    }
    if (key.includes('té de volcán')) {
      return (
        <>
          <path d="M9 16H24V22C24 26 21 28 16.5 28C12 28 9 26 9 22V16Z" fill="#5c2820" stroke="#240b08" strokeWidth="1.5" />
          <path d="M24 18C28 18 28 24 24 24" stroke="#240b08" strokeWidth="1.8" fill="none" />
          <ellipse cx="16.5" cy="17" rx="6" ry="2.2" fill="#ff7336" />
          <path d="M14 11Q13 8 15 7M19 11Q18 8 20 7" stroke="#ffd2a6" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('té helado')) {
      return (
        <>
          <path d="M11 11H25L23 28H13L11 11Z" fill="#63b5a8" stroke="#183833" strokeWidth="1.5" />
          <rect x="14" y="14" width="4" height="4" rx="1" fill="#e6fcff" opacity="0.85" />
          <rect x="18.5" y="18" width="3.5" height="3.5" rx="1" fill="#e6fcff" opacity="0.75" />
          <path d="M20 11L25 5" stroke="#d95f43" strokeWidth="2.1" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('aceite de coco')) {
      return (
        <>
          <rect x="14" y="6" width="8" height="4" rx="1" fill="#a88154" />
          <path d="M13 10H23L25 24C25 27.5 22 29 18 29C14 29 11 27.5 11 24L13 10Z" fill="#f0dfa8" stroke="#4f3e19" strokeWidth="1.5" />
          <path d="M14 18H22" stroke="#ffffff" strokeWidth="2" opacity="0.7" />
        </>
      );
    }
    if (key.includes('brea')) {
      return (
        <>
          <path d="M9 22C9 15 13 9 18 9C23 9 27 15 27 22C27 27 23 29 18 29C13 29 9 27 9 22Z" fill="#232226" stroke="#0d0d0f" strokeWidth="1.6" />
          <path d="M13 17C14 14 16 13 18 13" stroke="#5f5d66" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('polvo de cristal')) {
      return (
        <>
          <path d="M7 25L15 11L21 13L29 25Z" fill="#63dcff" stroke="#184a59" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="15" cy="19" r="1.5" fill="#e8fbff" />
          <circle cx="21" cy="21" r="1.4" fill="#e8fbff" />
          <circle cx="18" cy="15" r="1.2" fill="#e8fbff" />
        </>
      );
    }
    if (key.includes('vidrio volcánico')) {
      return (
        <>
          <path d="M10 26L14 9L24 12L28 24L18 29Z" fill="#2c2436" stroke="#120d17" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 9L24 12L19 20L10 26Z" fill="#5e4b73" />
          <path d="M15 12L18 19" stroke="#d5b8f5" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('pólvora')) {
      return (
        <>
          <path d="M8 25L14 13L22 13L28 25Z" fill="#464b4f" stroke="#181b1d" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="15" cy="21" r="1.5" fill="#e8b85c" />
          <circle cx="21" cy="20" r="1.5" fill="#e8b85c" />
          <circle cx="18" cy="17" r="1.3" fill="#ff7f45" />
        </>
      );
    }
    if (key.includes('reliquia')) {
      return (
        <>
          <circle cx="18" cy="18" r="10.5" fill="#d9a845" stroke="#453007" strokeWidth="1.6" />
          <path d="M18 10L23 18L18 26L13 18Z" fill="#54d6e8" stroke="#1a4952" strokeWidth="1.2" />
          <circle cx="18" cy="18" r="2.5" fill="#fff8d6" />
        </>
      );
    }
    if (key.includes('botas')) {
      return (
        <>
          <path d="M10 10H19V21L28 23V28H10V10Z" fill="#8f5a30" stroke="#2c190a" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10 14H19M10 25H28" stroke="#d9a559" strokeWidth="2" />
        </>
      );
    }
    if (key.includes('guantes')) {
      return (
        <>
          <path d="M11 26V15C11 13 13 12 14.5 14V11C14.5 9 17.5 9 17.5 11V14V9C17.5 7 20.5 7 20.5 9V14V11C20.5 9 23.5 9 23.5 11V16C25 14 27 16 25.5 19L23 26H11Z" fill="#a86f3e" stroke="#2e1b0b" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12 22H23" stroke="#e0c08f" strokeWidth="2" />
        </>
      );
    }
    if (key.includes('capa')) {
      return (
        <>
          <path d="M13 8H23L29 29C24 27 21 28 18 29C15 28 12 27 7 29L13 8Z" fill="#704a32" stroke="#21140c" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 8C15 12 21 12 24 8" fill="#dfd4be" stroke="#3b3124" strokeWidth="1.3" />
        </>
      );
    }
    if (key.includes('catalejo')) {
      return (
        <>
          <path d="M7 24L25 10L29 15L11 29Z" fill="#c99640" stroke="#3b2809" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11 20L15 25M18 15L22 20" stroke="#5e4012" strokeWidth="1.8" />
          <ellipse cx="27" cy="12.5" rx="2.2" ry="3.5" transform="rotate(-38 27 12.5)" fill="#8ce7ff" />
        </>
      );
    }
    if (key.includes('collar')) {
      return (
        <>
          <path d="M10 11C10 22 14 26 18 26C22 26 26 22 26 11" stroke="#c9b489" strokeWidth="2.2" fill="none" />
          <circle cx="13" cy="22" r="2.6" fill="#f0e7d1" stroke="#4f4432" strokeWidth="1" />
          <circle cx="18" cy="25" r="3.4" fill="#ff9e82" stroke="#4f2216" strokeWidth="1" />
          <circle cx="23" cy="22" r="2.6" fill="#f0e7d1" stroke="#4f4432" strokeWidth="1" />
        </>
      );
    }
    if (key.includes('amuleto')) {
      return (
        <>
          <path d="M12 10L18 15L24 10" stroke="#d9a552" strokeWidth="2" fill="none" />
          <path d="M18 13L26 21L18 29L10 21Z" fill="#e04c2d" stroke="#3d1108" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 16L22 21L18 26L14 21Z" fill="#ffc95e" />
        </>
      );
    }
    if (key.includes('machete')) {
      return (
        <>
          <path d="M7 27L13 21" stroke="#6b4423" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M12 20L27 6L30 12L17 24Z" fill="#9fb0ba" stroke="#1e2529" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M15 20L27 9" stroke="#e2edf5" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    }
    if (key.includes('bomba de humo')) {
      return (
        <>
          <circle cx="18" cy="20" r="9" fill="#464d52" stroke="#181b1d" strokeWidth="1.5" />
          <path d="M18 11C19 7 22 6 24 8" stroke="#c9b489" strokeWidth="2" strokeLinecap="round" />
          <circle cx="25" cy="8" r="2.4" fill="#d9dfe3" />
          <circle cx="14" cy="17" r="2" fill="#7c878f" opacity="0.7" />
        </>
      );
    }
    if (key.includes('bengala')) {
      return (
        <>
          <rect x="13" y="13" width="10" height="16" rx="2" fill="#c9382b" stroke="#380c08" strokeWidth="1.5" />
          <rect x="13" y="20" width="10" height="3" fill="#f0e8d6" />
          <circle cx="18" cy="9" r="5" fill="#ff7336" opacity="0.85" />
          <circle cx="18" cy="9" r="2.5" fill="#fff3b0" />
        </>
      );
    }
    if (key.includes('empanada')) {
      return (
        <>
          <path d="M6 22C6 12 12 9 18 9C24 9 30 12 30 22Z" fill="#d99643" stroke="#4a2e0b" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 21H27" stroke="#f7cf86" strokeWidth="2" strokeDasharray="3 2" />
        </>
      );
    }
    if (key.includes('pincho')) {
      return (
        <>
          <path d="M7 29L29 7" stroke="#7c5632" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="13" cy="23" r="4" fill="#5b9ab5" stroke="#142b36" strokeWidth="1.2" />
          <circle cx="19" cy="17" r="3.8" fill="#dfd4bf" stroke="#3b3428" strokeWidth="1.2" />
          <circle cx="24" cy="12" r="3.5" fill="#e06b43" stroke="#3d170b" strokeWidth="1.2" />
        </>
      );
    }
    if (key.includes('jalea real')) {
      return (
        <>
          <rect x="12" y="7" width="12" height="4" rx="1.5" fill="#d9a13b" stroke="#452f06" strokeWidth="1.2" />
          <path d="M10 11H26C28 17 28 25 22 28H14C8 25 8 17 10 11Z" fill="#ffbe33" stroke="#593800" strokeWidth="1.5" />
          <path d="M18 14L20 19L25 19.5L21 22.5L22 27L18 24L14 27L15 22.5L11 19.5L16 19Z" fill="#fff8c9" />
        </>
      );
    }
    // Default survival bundle icon
    return (
      <>
        <circle cx="18" cy="18" r="10" fill="#c9a574" stroke="#2e2418" strokeWidth="1.5" />
        <circle cx="15" cy="15" r="2.5" fill="#f5e6cc" opacity="0.6" />
      </>
    );
  };

  return <svg {...s}>{renderArtwork()}</svg>;
}
