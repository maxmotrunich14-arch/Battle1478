// Hand-illustrated medallion artwork for the eleven upgrade subclasses.
// Every scene is a self-contained 120x120 SVG so it stays crisp at any UI scale.
export const subArt={
  forest:`<defs>
      <radialGradient id="f-sky" cx="65%" cy="32%" r="82%"><stop stop-color="#2e7262"/><stop offset=".5" stop-color="#10312d"/><stop offset="1" stop-color="#050f0e"/></radialGradient>
      <radialGradient id="f-moon"><stop stop-color="#d9ffe8"/><stop offset=".34" stop-color="#83dfaf" stop-opacity=".52"/><stop offset="1" stop-color="#3a8a6e" stop-opacity="0"/></radialGradient>
      <linearGradient id="f-cloak" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="#3d7a63"/><stop offset=".5" stop-color="#173a32"/><stop offset="1" stop-color="#061513"/></linearGradient>
      <linearGradient id="f-cloak2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#28564a"/><stop offset="1" stop-color="#0a1f1c"/></linearGradient>
      <linearGradient id="f-skin" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e0b892"/><stop offset="1" stop-color="#8e5d42"/></linearGradient>
      <linearGradient id="f-wood" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0bd76"/><stop offset=".5" stop-color="#a56434"/><stop offset="1" stop-color="#4d2a18"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#f-sky)"/>
    <circle cx="82" cy="31" r="37" fill="url(#f-moon)"/>
    <circle cx="82" cy="31" r="11" fill="#b5f2cc" opacity=".6"/>
    <circle cx="78" cy="27" r="9" fill="#3c8f76" opacity=".42"/>
    <path d="M0 0H120V22Q98 11 78 19Q52 7 32 18Q15 13 0 23Z" fill="#061211" opacity=".85"/>
    <path d="M4 0H15L19 28L15 54L12 86L15 120H3Z M105 0H116V120H105L101 82L107 48L100 22Z" fill="#071310"/>
    <path d="M15 27 26 12 22 27 32 20 23 42 13 40Z M89 4 79 20 92 18 85 34 101 28 107 8Z" fill="#0b201c"/>
    <g opacity=".85">
      <path d="M17 92C19 79 26 71 34 68L35 74C29 78 25 85 24 94Z" fill="#122c27" stroke="#4d9479" stroke-width="1.3"/>
      <path d="M19 88C15 84 12 82 8 83C12 89 15 92 20 93Z" fill="#173b32" stroke="#4d9479" stroke-width="1.1"/>
      <path d="M102 91C100 78 93 70 86 67L85 73C91 77 95 84 96 93Z" fill="#122c27" stroke="#4d9479" stroke-width="1.3"/>
      <circle cx="19" cy="63" r="8" fill="#0d211f" stroke="#4f9a80" stroke-width="1.4"/>
      <path d="M14 63 17 55 22 51 27 57 25 65 27 74 16 78 8 75Z" fill="#14352f"/>
      <ellipse cx="19.5" cy="65" rx="4.6" ry="5.4" fill="#7f6049"/>
      <path d="M16 64h2.6M21 64h2.6" stroke="#b8ffd3" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M16 68h7" stroke="#1b2a26" stroke-width="2"/>
      <path d="M100 64C100 55 94 49 87 51C83 54 84 61 86 66L86 77 99 77 98 67Z" fill="#14352f" stroke="#4f9a80" stroke-width="1.3"/>
      <ellipse cx="92" cy="65" rx="4.4" ry="5.2" fill="#7f6049"/>
      <path d="M89 64h2.4M94 64h2.4" stroke="#b8ffd3" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M88 47C92 52 99 51 102 46" fill="none" stroke="#b88952" stroke-width="2"/>
      <path d="M103 48 110 40M102 49 111 47" stroke="#7b583b" stroke-width="1.4"/>
    </g>
    <g>
      <path d="M35 36 42 24M37 36 45 27" stroke="#d9bc80" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M34 37 41 23 44 25 39 38Z M37 39 45 27 48 29 41 40Z" fill="#386d58" stroke="#b3f1d2" stroke-width=".8"/>
      <path d="M28 114C28 90 35 70 46 60L51 56 70 55 77 62C92 72 97 90 97 114Z" fill="url(#f-cloak)" stroke="#79c7a5" stroke-width="1.6"/>
      <path d="M34 113C36 92 43 78 52 70L56 110Z" fill="#0a1d1b" opacity=".7"/>
      <path d="M50 112C52 88 57 74 60 64L64 112Z" fill="#4f9278" opacity=".4"/>
      <path d="M42 64 48 72 53 62 58 72 63 61 68 71 76 63 80 70" fill="none" stroke="#a6dfbf" stroke-width="1.6" opacity=".65"/>
      <path d="M40 57C39 41 48 25 60 18C72 25 80 40 78 57C71 65 49 65 40 57Z" fill="url(#f-cloak2)" stroke="#8bd5b2" stroke-width="1.8"/>
      <path d="M60 18C65 28 68 42 65 62" fill="none" stroke="#0a1e1b" stroke-width="2" opacity=".7"/>
      <ellipse cx="60" cy="47" rx="11.4" ry="12.6" fill="url(#f-skin)" stroke="#3e251b" stroke-width="1.2"/>
      <path d="M49 50C52 56 55 59 60 59C65 59 68 56 71 50L69 58 60 63 51 58Z" fill="#16211f"/>
      <path d="M50 45 57 47M63 47 70 45" stroke="#c8ffe0" stroke-width="3" stroke-linecap="round"/>
      <path d="M48 41 58 43M62 43 72 41" stroke="#0c1917" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
      <path d="M57 51 60 53 63 51" fill="none" stroke="#7f4e37" stroke-width="1.1"/>
      <path d="M43 105C49 94 68 91 78 99M40 98C48 87 65 86 75 92" fill="none" stroke="#a9e4c6" stroke-width="1.2" opacity=".4"/>
    </g>
    <g>
      <path d="M82 27Q108 62 82 99" fill="none" stroke="#4a2816" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M82 27Q106 62 82 99" fill="none" stroke="url(#f-wood)" stroke-width="3" stroke-linecap="round"/>
      <path d="M82 27 70 63 82 99" fill="none" stroke="#f4e4be" stroke-width="1.3"/>
      <path d="M47 63H110" stroke="#ffe8af" stroke-width="2"/>
      <path d="M104 58 117 63 104 68 107 63Z" fill="#e9f5ff" stroke="#5e8ba1" stroke-width=".8"/>
      <path d="M66 63 73 58 75 63 73 68Z M66 63 74 60 76 63 74 66Z" fill="#d8564c"/>
      <path d="M67 63 73 58 76 63Z" fill="#5ac48e"/>
      <ellipse cx="72" cy="64" rx="4.6" ry="5.2" fill="url(#f-skin)" stroke="#4b2a1d" stroke-width="1"/>
      <path d="M72 68C76 75 84 78 89 75L94 66 86 64 81 69 76 66Z" fill="url(#f-cloak2)" stroke="#8bd5b2" stroke-width="1.4"/>
      <ellipse cx="94" cy="64" rx="5" ry="5.4" fill="url(#f-skin)" stroke="#4b2a1d" stroke-width="1"/>
      <path d="M82 27 78 22 85 25Z M82 99 78 104 86 101Z" fill="#e8bd6d"/>
    </g>
    <g fill="#10312a">
      <path d="M0 120C2 102 10 92 22 87C16 97 13 107 14 120Z"/>
      <path d="M120 120C118 102 110 92 100 88C105 97 108 107 108 120Z"/>
      <path d="M20 120C24 108 32 101 42 99C34 106 30 112 29 120Z"/>
      <path d="M99 120C96 108 88 102 80 100C88 107 91 112 92 120Z"/>
    </g>
    <path d="M22 96C30 90 38 90 44 93M98 97C90 91 84 90 78 92" fill="none" stroke="#79c7a5" stroke-width="1.2" opacity=".5"/>
    <g fill="#b6ffd0">
      <circle cx="27" cy="34" r="1.5"/><circle cx="101" cy="36" r="1.2"/><circle cx="14" cy="80" r="1"/>
      <circle cx="45" cy="15" r="1.1"/><circle cx="90" cy="82" r="1.3"/><circle cx="32" cy="47" r=".9"/>
    </g>
    <g fill="#b6ffd0" opacity=".3"><circle cx="27" cy="34" r="4"/><circle cx="101" cy="36" r="3.4"/><circle cx="90" cy="82" r="3.6"/></g>`,

  beasts:`<defs>
      <radialGradient id="b-bg" cx="50%" cy="56%" r="72%"><stop stop-color="#3a6a3c"/><stop offset=".48" stop-color="#173823"/><stop offset="1" stop-color="#07130e"/></radialGradient>
      <radialGradient id="b-glow"><stop stop-color="#ffe7a3" stop-opacity=".6"/><stop offset=".55" stop-color="#e9b34e" stop-opacity=".2"/><stop offset="1" stop-color="#e9b34e" stop-opacity="0"/></radialGradient>
      <linearGradient id="b-paw" x1=".15" y1=".05" x2=".8" y2="1"><stop stop-color="#fff0b4"/><stop offset=".35" stop-color="#f5c35c"/><stop offset=".78" stop-color="#d4872e"/><stop offset="1" stop-color="#8f4a1c"/></linearGradient>
      <linearGradient id="b-leaf" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6bbd72"/><stop offset=".55" stop-color="#2e7c54"/><stop offset="1" stop-color="#123e35"/></linearGradient>
      <linearGradient id="b-leaf2" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#a5d785"/><stop offset="1" stop-color="#356b45"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#b-bg)"/>
    <path d="M60 0 40 38 76 32 90 0ZM120 42 78 44 94 84 120 70ZM0 46 36 48 12 92 0 82Z" fill="#d7e7a1" opacity=".07"/>
    <circle cx="60" cy="66" r="52" fill="url(#b-glow)"/>
    <g opacity=".85">
      <path d="M18 42C21 31 27 24 35 20L39 27C33 30 29 36 27 44Z" fill="#8a6a3d" stroke="#e0bd7a" stroke-width="1.2"/>
      <path d="M27 25 24 16 31 20 34 12 37 21Z" fill="none" stroke="#e0bd7a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M102 42C99 31 93 24 85 20L81 27C87 30 91 36 93 44Z" fill="#8a6a3d" stroke="#e0bd7a" stroke-width="1.2"/>
      <path d="M93 25 96 16 89 20 86 12 83 21Z" fill="none" stroke="#e0bd7a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M22 52C26 38 41 34 60 42C79 34 94 38 98 52L102 62 84 72 60 66 36 72 18 62Z" fill="#6d4e2e" opacity=".55"/>
      <path d="M23 58 22 46 30 52 33 42 38 53 48 50 43 61 30 65Z" fill="#b58a4e" opacity=".65"/>
      <ellipse cx="36" cy="64" rx="9" ry="7" fill="#c59a58"/>
      <ellipse cx="84" cy="64" rx="9" ry="7" fill="#c59a58"/>
    </g>
    <g opacity=".6">
      <path d="M97 84C101 73 107 67 116 66C113 76 107 82 97 84Z" fill="url(#b-leaf2)" stroke="#c6e9a3" stroke-width="1.1"/>
      <path d="M101 80 112 69" stroke="#d9f0b7" stroke-width="1"/>
      <path d="M20 87C15 75 8 69 1 68C4 78 11 85 20 87Z" fill="url(#b-leaf2)" stroke="#c6e9a3" stroke-width="1.1"/>
      <path d="M16 82 5 71" stroke="#d9f0b7" stroke-width="1"/>
    </g>
    <path d="M12 105C8 94 12 82 22 75C24 86 20 97 12 105Z" fill="url(#b-leaf)" stroke="#9cdf9d" stroke-width="1.4"/>
    <path d="M14 98C15 90 18 83 22 77M14 98 10 90M15 93 20 90" fill="none" stroke="#c5efb2" stroke-width="1.1"/>
    <path d="M108 104C112 92 108 82 99 76C96 87 100 97 108 104Z" fill="url(#b-leaf)" stroke="#9cdf9d" stroke-width="1.4"/>
    <path d="M105 97C104 90 102 83 99 78M105 96 110 89M104 92 100 89" fill="none" stroke="#c5efb2" stroke-width="1.1"/>
    <path d="M23 107C31 96 32 86 30 80C40 88 42 98 38 109Z" fill="url(#b-leaf2)" stroke="#b7e6a0" stroke-width="1.2"/>
    <path d="M30 84C33 92 33 100 31 107M32 96 27 96" fill="none" stroke="#e0f4c1" stroke-width="1"/>
    <path d="M97 107C89 96 88 86 90 80C80 88 78 98 82 109Z" fill="url(#b-leaf)" stroke="#b7e6a0" stroke-width="1.2"/>
    <path d="M90 84C87 92 87 100 89 107M88 96 93 96" fill="none" stroke="#e0f4c1" stroke-width="1"/>
    <path d="M8 113C28 103 44 110 60 110C76 110 92 103 112 113L116 120H4Z" fill="#0a1d15"/>
    <g opacity=".38" fill="#ffd47a">
      <ellipse cx="33" cy="55" rx="8.4" ry="12.6" transform="rotate(-36 33 55)"/>
      <ellipse cx="48" cy="42" rx="8" ry="12.4" transform="rotate(-12 48 42)"/>
      <ellipse cx="72" cy="42" rx="8" ry="12.4" transform="rotate(12 72 42)"/>
      <ellipse cx="87" cy="55" rx="8.4" ry="12.6" transform="rotate(36 87 55)"/>
      <path d="M60 63C49 63 40 70 41 80C42 89 51 95 60 97C69 95 78 89 79 80C80 70 71 63 60 63Z"/>
    </g>
    <g>
      <ellipse cx="34" cy="56" rx="7.4" ry="11.2" transform="rotate(-36 34 56)" fill="url(#b-paw)" stroke="#5a3216" stroke-width="1.2"/>
      <ellipse cx="49" cy="43" rx="7.2" ry="11.4" transform="rotate(-13 49 43)" fill="url(#b-paw)" stroke="#5a3216" stroke-width="1.2"/>
      <ellipse cx="71" cy="43" rx="7.2" ry="11.4" transform="rotate(13 71 43)" fill="url(#b-paw)" stroke="#5a3216" stroke-width="1.2"/>
      <ellipse cx="86" cy="56" rx="7.4" ry="11.2" transform="rotate(36 86 56)" fill="url(#b-paw)" stroke="#5a3216" stroke-width="1.2"/>
      <path d="M60 64C50 64 41 71 42 80C43 89 51 94 60 96C69 94 77 89 78 80C79 71 70 64 60 64Z" fill="url(#b-paw)" stroke="#5a3216" stroke-width="1.3"/>
      <g fill="#fff6cf" opacity=".8">
        <ellipse cx="32.4" cy="53" rx="1.8" ry="4.6" transform="rotate(-36 32.4 53)"/>
        <ellipse cx="47.2" cy="40" rx="1.8" ry="4.6" transform="rotate(-13 47.2 40)"/>
        <ellipse cx="72.8" cy="40" rx="1.8" ry="4.6" transform="rotate(13 72.8 40)"/>
        <ellipse cx="87.6" cy="53" rx="1.8" ry="4.6" transform="rotate(36 87.6 53)"/>
      </g>
      <path d="M52 73C53 69 57 68 60 72C63 68 67 69 68 73C69 80 64 86 60 88C56 86 51 80 52 73Z" fill="#9a5724" opacity=".55"/>
      <path d="M51 76C53 84 56 88 60 90" fill="none" stroke="#ffe8a6" stroke-width="1.4" opacity=".55"/>
    </g>
    <g fill="none" stroke="#a9e69e" stroke-width="1.5" opacity=".55" stroke-linecap="round">
      <path d="M12 49C20 46 26 42 30 36"/><path d="M90 34C96 39 102 41 109 40"/>
      <path d="M99 95C104 92 108 88 111 83"/><path d="M9 84C13 88 15 93 16 98"/>
    </g>
    <g fill="#ffd77d">
      <circle cx="17" cy="33" r="1.5"/><circle cx="101" cy="24" r="1.7"/><circle cx="107" cy="55" r="1.1"/>
      <circle cx="11" cy="67" r="1.2"/><circle cx="40" cy="20" r="1.3"/><circle cx="78" cy="20" r="1.1"/>
      <circle cx="94" cy="72" r="1.2"/>
    </g>
    <g fill="#ffd77d" opacity=".28"><circle cx="17" cy="33" r="4"/><circle cx="101" cy="24" r="4.4"/><circle cx="40" cy="20" r="3.4"/><circle cx="94" cy="72" r="3.2"/></g>`,

  unknown:`<defs>
      <radialGradient id="u-bg" cx="50%" cy="46%" r="72%"><stop stop-color="#1e5a64"/><stop offset=".48" stop-color="#0a2935"/><stop offset="1" stop-color="#030b13"/></radialGradient>
      <linearGradient id="u-q" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff7dc"/><stop offset=".45" stop-color="#ffd978"/><stop offset="1" stop-color="#8fe8ee"/></linearGradient>
      <radialGradient id="u-glow"><stop stop-color="#6fd8e6" stop-opacity=".45"/><stop offset=".6" stop-color="#3d9fb6" stop-opacity=".16"/><stop offset="1" stop-color="#3d9fb6" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="120" height="120" fill="url(#u-bg)"/>
    <circle cx="62" cy="58" r="53" fill="url(#u-glow)"/>
    <g fill="none" stroke="#75d3de">
      <circle cx="62" cy="58" r="41" stroke-opacity=".25" stroke-width="1.2" stroke-dasharray="2 6"/>
      <circle cx="62" cy="58" r="48" stroke-opacity=".2" stroke-width="1"/>
      <path d="M13 58A49 49 0 0 1 108 45" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M113 70A49 49 0 0 1 26 100" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M7 76C16 93 37 107 58 107M96 37C106 45 112 55 114 66" stroke-opacity=".28" stroke-width="1" stroke-dasharray="1 5"/>
    </g>
    <g fill="#f3e6bb">
      <path d="M20 23 22 29 28 31 22 33 20 39 18 33 12 31 18 29Z"/>
      <path d="M98 22 100 27 105 29 100 31 98 36 96 31 91 29 96 27Z" fill="#86dce8"/>
      <path d="M99 86 101 91 106 93 101 95 99 100 97 95 92 93 97 91Z" fill="#86dce8"/>
      <path d="M22 82 23.6 86.4 28 88 23.6 89.6 22 94 20.4 89.6 16 88 20.4 86.4Z"/>
    </g>
    <g fill="#bfeff5">
      <circle cx="35" cy="14" r="1.1"/><circle cx="86" cy="8" r="1.2"/><circle cx="111" cy="55" r="1"/>
      <circle cx="10" cy="61" r="1.2"/><circle cx="47" cy="106" r="1"/><circle cx="82" cy="108" r="1.3"/>
      <circle cx="105" cy="78" r=".9"/><circle cx="38" cy="102" r=".9"/>
    </g>
    <path d="M16 106C27 99 38 99 48 104C36 104 26 108 18 114Z" fill="#4b9eab" opacity=".22"/>
    <path d="M80 103C92 96 102 96 114 102C102 101 92 106 86 112Z" fill="#4b9eab" opacity=".2"/>
    <g fill="none" stroke-linecap="round">
      <path d="M42 45C42 29 52 21 63 21C75 21 86 30 86 43C86 55 76 60 68 67C64 70 62 74 62 80" stroke="#04202b" stroke-width="18" opacity=".55" transform="translate(0 3)"/>
      <path d="M42 45C42 29 52 21 63 21C75 21 86 30 86 43C86 55 76 60 68 67C64 70 62 74 62 80" stroke="#8ce3ea" stroke-width="17" opacity=".22"/>
      <path d="M42 45C42 29 52 21 63 21C75 21 86 30 86 43C86 55 76 60 68 67C64 70 62 74 62 80" stroke="url(#u-q)" stroke-width="12"/>
      <path d="M45 41C47 30 55 25 63 25" stroke="#fffdf0" stroke-width="2.4" opacity=".8"/>
    </g>
    <circle cx="62" cy="96" r="11" fill="#04202b" opacity=".55"/>
    <circle cx="62" cy="96" r="12" fill="#8ce3ea" opacity=".22"/>
    <circle cx="62" cy="96" r="8" fill="url(#u-q)"/>
    <circle cx="59.4" cy="93.4" r="2.2" fill="#fffdf0" opacity=".85"/>
    <path d="M92 104C96 99 100 96 106 93M103 108C105 104 108 101 113 100" fill="none" stroke="#6fd3df" stroke-width="1.2" opacity=".4" stroke-linecap="round"/>`
,

  hellfire:`<defs>
      <radialGradient id="h-bg" cx="50%" cy="63%" r="72%"><stop stop-color="#a72a1d"/><stop offset=".46" stop-color="#47101a"/><stop offset="1" stop-color="#10030a"/></radialGradient>
      <radialGradient id="h-halo"><stop stop-color="#ffb347" stop-opacity=".65"/><stop offset=".5" stop-color="#ff4d1e" stop-opacity=".22"/><stop offset="1" stop-color="#ff4d1e" stop-opacity="0"/></radialGradient>
      <linearGradient id="h-flame" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#7f141a"/><stop offset=".55" stop-color="#df3a20"/><stop offset="1" stop-color="#ffb13c"/></linearGradient>
      <radialGradient id="h-disc" cx="50%" cy="42%" r="68%"><stop stop-color="#3c0c10"/><stop offset=".65" stop-color="#1b0509"/><stop offset="1" stop-color="#0d0205"/></radialGradient>
      <linearGradient id="h-star" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff2ad"/><stop offset=".5" stop-color="#ffc14f"/><stop offset="1" stop-color="#ff6a2b"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#h-bg)"/>
    <circle cx="60" cy="62" r="55" fill="url(#h-halo)"/>
    <path d="M40 31C26 25 18 13 17 2C27 10 38 12 49 21Z" fill="#1c0509" stroke="#7d1b22" stroke-width="1.2"/>
    <path d="M80 31C94 25 102 13 103 2C93 10 82 12 71 21Z" fill="#1c0509" stroke="#7d1b22" stroke-width="1.2"/>
    <g>
      <path d="M10 120C3 97 17 83 21 65C24 77 34 74 34 58C40 68 44 58 44 40C52 54 56 46 58 30C62 48 68 48 68 38C74 52 78 64 82 58C80 74 92 72 94 62C100 82 114 94 110 120Z" fill="url(#h-flame)" stroke="#ff6a2f" stroke-width="1.6"/>
      <path d="M24 120C20 102 32 94 36 80C40 90 48 84 50 70C56 80 60 74 62 60C66 76 70 82 74 72C78 86 88 90 90 80C94 96 104 102 100 120Z" fill="#ec4a22"/>
      <path d="M36 120C34 106 42 100 46 90C50 98 56 94 58 80C62 92 66 94 70 86C74 98 82 102 82 120Z" fill="#ff8f2c"/>
      <path d="M50 102C52 94 56 92 58 84C61 92 64 96 66 102Z" fill="#ffdc6b"/>
      <path d="M30 74C30 64 34 60 36 52C39 61 42 65 42 74Z" fill="#ffcf5d" opacity=".7"/>
      <path d="M84 76C82 65 78 61 78 52C75 62 72 66 72 76Z" fill="#ffcf5d" opacity=".65"/>
    </g>
    <circle cx="60" cy="59" r="35" fill="#ff6a24" opacity=".22"/>
    <circle cx="60" cy="59" r="32" fill="url(#h-disc)" stroke="#ffb347" stroke-width="1.8"/>
    <circle cx="60" cy="59" r="27.5" fill="none" stroke="#ff8c3a" stroke-width="1.2" stroke-dasharray="2 4" opacity=".8"/>
    <circle cx="60" cy="59" r="22" fill="none" stroke="#ff6b2c" stroke-width=".9" opacity=".55"/>
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="M60 33 75.4 80 35 51.4 85 51.4 44.6 80Z" stroke="#a92517" stroke-width="6.5" opacity=".5"/>
      <path d="M60 33 75.4 80 35 51.4 85 51.4 44.6 80Z" stroke="url(#h-star)" stroke-width="2.7"/>
      <path d="M60 42 68.4 65.6 44.8 49.8 75.2 49.8 51.6 65.6Z" stroke="#ffe6a0" stroke-width="1.2" opacity=".85"/>
    </g>
    <circle cx="60" cy="59" r="5.2" fill="#240608" stroke="#ffd36e" stroke-width="1.8"/>
    <circle cx="60" cy="59" r="1.8" fill="#fff3bd"/>
    <g fill="#ffc75e">
      <path d="M60 21 63 26 60 31 57 26Z"/><path d="M21 59 25 56 29 59 25 62Z"/>
      <path d="M91 59 95 56 99 59 95 62Z"/><path d="M25 86 28 83 31 86 28 89Z" fill="#ff9d41"/>
      <path d="M89 86 92 83 95 86 92 89Z" fill="#ff9d41"/>
    </g>
    <g>
      <path d="M18 120C22 107 33 104 38 95C40 105 49 99 54 91C58 102 64 102 69 93C73 103 82 104 85 98C89 108 99 109 102 120Z" fill="#e84321" stroke="#ff8b34" stroke-width="1.2"/>
      <path d="M32 120C36 110 43 109 47 102C51 109 56 107 60 98C64 108 69 108 73 103C77 111 85 112 88 120Z" fill="#ff9a32"/>
      <path d="M43 120C46 113 51 114 55 108C58 114 63 113 67 110C70 115 75 116 78 120Z" fill="#ffd15c"/>
    </g>
    <g fill="#ffd36a">
      <circle cx="16" cy="52" r="1.7"/><circle cx="102" cy="48" r="1.4"/><circle cx="25" cy="34" r="1.2"/>
      <circle cx="94" cy="31" r="1.8"/><circle cx="60" cy="9" r="1.4"/><circle cx="43" cy="14" r="1.1"/>
      <circle cx="78" cy="11" r="1.1"/><circle cx="108" cy="68" r="1.2"/><circle cx="11" cy="77" r="1.3"/>
      <path d="M34 23 36 28 41 30 36 32 34 37 32 32 27 30 32 28Z" fill="#ff9d3c"/>
      <path d="M88 18 89.4 22 93 23.4 89.4 24.8 88 29 86.6 24.8 83 23.4 86.6 22Z" fill="#ff9d3c"/>
    </g>
    <path d="M8 112C10 104 12 100 16 96M112 112C110 104 108 100 104 96" stroke="#ff7a2e" stroke-width="1.4" opacity=".55" fill="none" stroke-linecap="round"/>`,

  darkArts:`<defs>
      <radialGradient id="d-bg" cx="50%" cy="49%" r="72%"><stop stop-color="#3b1d6b"/><stop offset=".46" stop-color="#190b35"/><stop offset="1" stop-color="#05020d"/></radialGradient>
      <radialGradient id="d-glow"><stop stop-color="#a66bff" stop-opacity=".42"/><stop offset=".58" stop-color="#6a35c7" stop-opacity=".15"/><stop offset="1" stop-color="#6a35c7" stop-opacity="0"/></radialGradient>
      <radialGradient id="d-sclera" cx="50%" cy="48%" r="62%"><stop stop-color="#5b3596"/><stop offset=".62" stop-color="#2a1352"/><stop offset="1" stop-color="#130827"/></radialGradient>
      <radialGradient id="d-iris" cx="44%" cy="38%" r="68%"><stop stop-color="#fff1ff"/><stop offset=".3" stop-color="#d9a8ff"/><stop offset=".72" stop-color="#9b4cf2"/><stop offset="1" stop-color="#4a1b90"/></radialGradient>
    </defs>
    <rect width="120" height="120" fill="url(#d-bg)"/>
    <circle cx="60" cy="60" r="55" fill="url(#d-glow)"/>
    <g fill="none" stroke-linecap="round">
      <path d="M5 35C18 11 70 2 100 21C108 27 112 36 112 45" stroke="#8d55e0" stroke-width="2.2" opacity=".55"/>
      <path d="M115 82C104 105 68 116 34 108C24 106 15 99 10 90" stroke="#8d55e0" stroke-width="2.2" opacity=".5"/>
      <path d="M18 28C14 34 13 42 15 49M102 92C106 86 108 79 106 72M23 50C31 38 43 32 54 31M97 72C89 83 78 89 67 90" stroke="#b583ff" stroke-width="1.2" opacity=".5"/>
      <path d="M8 58C14 38 32 24 52 21M112 64C106 84 88 98 68 101" stroke="#6f3fc4" stroke-width="1" stroke-dasharray="2 5" opacity=".65"/>
      <path d="M16 100C24 86 32 78 42 73M104 22C96 34 88 41 79 46" stroke="#b583ff" stroke-width="1.4" opacity=".45"/>
    </g>
    <path d="M2 112C10 92 22 78 36 74C34 88 28 102 22 120H2Z" fill="#130828" stroke="#6f3fc4" stroke-width="1.1"/>
    <path d="M118 112C110 92 98 78 84 74C86 88 92 102 98 120H118Z" fill="#130828" stroke="#6f3fc4" stroke-width="1.1"/>
    <path d="M10 104C20 90 28 82 36 78M110 104C100 90 92 82 84 78" fill="none" stroke="#a66bff" stroke-width="1" opacity=".45"/>
    <g>
      <path d="M32 19A11.5 11.5 0 1 0 46 33A9 9 0 1 1 32 19Z" fill="#d9b8ff" opacity=".9"/>
      <circle cx="32" cy="19" r="15" fill="#9b5cf2" opacity=".16"/>
      <path d="M92 12 94 18 100 20 94 22 92 28 90 22 84 20 90 18Z" fill="#d9b8ff"/>
    </g>
    <path d="M13 60C28 32 92 32 107 60C92 88 28 88 13 60Z" fill="#05020d" opacity=".65"/>
    <g fill="#b378ff">
      <path d="M27 41 22 29 34 37Z"/><path d="M42 35 40 24 49 33Z"/>
      <path d="M60 32 60 20 66 32Z"/><path d="M78 35 80 24 71 33Z"/>
      <path d="M93 41 98 29 86 37Z"/>
      <path d="M33 82 28 91 39 85Z"/><path d="M60 88 60 98 66 88Z" opacity=".75"/><path d="M87 82 92 91 81 85Z"/>
    </g>
    <path d="M13 60C31 34 89 34 107 60C89 86 31 86 13 60Z" fill="#190a33" stroke="#c18fff" stroke-width="2.2"/>
    <path d="M22 60C37 42 83 42 98 60C83 78 37 78 22 60Z" fill="url(#d-sclera)"/>
    <path d="M22 60C30 54 37 52 45 53M98 60C90 66 83 68 75 67" fill="none" stroke="#7f55b7" stroke-width="1" opacity=".65"/>
    <circle cx="60" cy="60" r="18" fill="url(#d-iris)" stroke="#2a1148" stroke-width="1.4"/>
    <g stroke="#f3e2ff" stroke-width=".8" opacity=".55">
      <path d="M60 42V48M60 72V78M42 60H48M72 60H78M47.3 47.3 51.5 51.5M68.5 68.5 72.7 72.7M72.7 47.3 68.5 51.5M51.5 68.5 47.3 72.7"/>
    </g>
    <ellipse cx="60" cy="60" rx="4.6" ry="15.5" fill="#08030f"/>
    <ellipse cx="55.2" cy="53" rx="3.1" ry="4.6" fill="#fff" opacity=".9" transform="rotate(-24 55.2 53)"/>
    <circle cx="65.2" cy="67" r="1.7" fill="#f7dcff" opacity=".8"/>
    <path d="M11 58C29 28 91 28 109 58" fill="none" stroke="#b378ff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
    <path d="M14 62C32 88 88 88 106 62" fill="none" stroke="#8a4ddd" stroke-width="2" stroke-linecap="round" opacity=".85"/>
    <g>
      <path d="M60 8 66.5 15 60 22 53.5 15Z" fill="#1a0b33" stroke="#c18fff" stroke-width="1.5"/>
      <ellipse cx="60" cy="15" rx="1.4" ry="4" fill="#e9ccff"/>
    </g>
    <g fill="#e2c6ff">
      <circle cx="22" cy="18" r="1.2"/><circle cx="106" cy="34" r="1.3"/><circle cx="14" cy="78" r="1"/>
      <circle cx="104" cy="92" r="1.1"/><circle cx="43" cy="108" r="1.2"/><circle cx="76" cy="11" r="1"/>
      <circle cx="12" cy="24" r=".9"/><circle cx="109" cy="55" r=".9"/>
    </g>
    <g fill="#a66bff" opacity=".22"><circle cx="22" cy="18" r="3.4"/><circle cx="106" cy="34" r="3.6"/><circle cx="14" cy="78" r="3"/></g>
    <path d="M26 108C38 102 50 104 60 108C70 104 82 102 94 108" fill="none" stroke="#a66bff" stroke-width="1.2" opacity=".4" stroke-linecap="round"/>`
,

  lightMagic:`<defs>
      <radialGradient id="l-bg" cx="50%" cy="46%" r="74%"><stop stop-color="#fff9e3"/><stop offset=".26" stop-color="#ffe4a4"/><stop offset=".56" stop-color="#eab158"/><stop offset=".82" stop-color="#5b8fa4"/><stop offset="1" stop-color="#173f5f"/></radialGradient>
      <linearGradient id="l-core" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffef5"/><stop offset=".45" stop-color="#ffe289"/><stop offset="1" stop-color="#e89a36"/></linearGradient>
      <linearGradient id="l-feather" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="#fffdf1"/><stop offset=".55" stop-color="#f6d999"/><stop offset="1" stop-color="#c28c4e"/></linearGradient>
      <path id="l-ray" d="M57 60 52-2 60-6 68-2 63 60Z"/>
      <g id="l-wing">
        <path d="M54 56C42 38 26 31 8 33C20 40 32 47 42 58Z" fill="url(#l-feather)" stroke="#b98349" stroke-width="1"/>
        <path d="M51 58C37 46 22 42 4 46C18 50 31 56 43 64Z" fill="url(#l-feather)" stroke="#b98349" stroke-width="1"/>
        <path d="M51 61C38 54 22 54 6 61C21 62 33 66 45 71Z" fill="url(#l-feather)" stroke="#b98349" stroke-width="1"/>
        <path d="M52 65C40 63 27 67 14 78C27 74 39 72 50 73Z" fill="url(#l-feather)" stroke="#b98349" stroke-width="1"/>
        <path d="M54 69C45 72 37 80 29 90C40 83 49 79 57 76Z" fill="url(#l-feather)" stroke="#b98349" stroke-width="1"/>
        <path d="M13 35C26 40 37 48 45 57M10 48C22 50 34 55 43 62M12 61C24 61 35 64 44 69M20 75C31 71 41 70 49 71M33 86C42 81 49 77 54 74" fill="none" stroke="#c99a5c" stroke-width=".9" opacity=".8"/>
      </g>
    </defs>
    <rect width="120" height="120" fill="url(#l-bg)"/>
    <g fill="#fff7cf">
      <use href="#l-ray" opacity=".36"/>
      <use href="#l-ray" opacity=".28" transform="rotate(22.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(45 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(67.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(90 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(112.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(135 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(157.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(180 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(202.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(225 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(247.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(270 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(292.5 60 60)"/>
      <use href="#l-ray" opacity=".36" transform="rotate(315 60 60)"/>
      <use href="#l-ray" opacity=".28" transform="rotate(337.5 60 60)"/>
    </g>
    <circle cx="60" cy="60" r="46" fill="#fff6cf" opacity=".3"/>
    <circle cx="60" cy="60" r="31" fill="#fff6cf" opacity=".38"/>
    <g opacity=".9">
      <use href="#l-wing"/>
      <use href="#l-wing" transform="translate(120 0) scale(-1 1)"/>
    </g>
    <g fill="none">
      <circle cx="60" cy="60" r="34" stroke="#fff6d5" stroke-width="1.2" stroke-dasharray="2 5" opacity=".8"/>
      <circle cx="60" cy="60" r="38" stroke="#fff2bf" stroke-width="1" opacity=".35"/>
    </g>
    <circle cx="60" cy="60" r="30" fill="#fff8d6" opacity=".34"/>
    <path d="M60 8 67.5 47 96 60 67.5 73 60 112 52.5 73 24 60 52.5 47Z" fill="#b97827" opacity=".45" transform="translate(0 2)"/>
    <path d="M60 8 67.5 47 96 60 67.5 73 60 112 52.5 73 24 60 52.5 47Z" fill="url(#l-core)" stroke="#fffdf0" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M60 31 65 54 84 60 65 66 60 89 55 66 36 60 55 54Z" fill="#fffdf0" opacity=".92"/>
    <circle cx="60" cy="60" r="9.5" fill="#fffef8" stroke="#e7ac49" stroke-width="1.8"/>
    <circle cx="60" cy="60" r="4.2" fill="#ffe58f"/>
    <g fill="#fffdf2">
      <path d="M19 22 21 27 26 29 21 31 19 36 17 31 12 29 17 27Z"/>
      <path d="M99 19 101 24 106 26 101 28 99 33 97 28 92 26 97 24Z"/>
      <path d="M100 82 101.6 86 105.6 87.6 101.6 89.2 100 93.2 98.4 89.2 94.4 87.6 98.4 86Z"/>
      <path d="M20 82 21.6 86 25.6 87.6 21.6 89.2 20 93.2 18.4 89.2 14.4 87.6 18.4 86Z" fill="#fff4bf"/>
    </g>
    <g fill="#fffbdc">
      <circle cx="34" cy="12" r="1.2"/><circle cx="87" cy="10" r="1.1"/><circle cx="111" cy="47" r="1.2"/>
      <circle cx="8" cy="45" r="1.1"/><circle cx="108" cy="70" r="1"/><circle cx="14" cy="68" r="1"/>
    </g>
    <path d="M2 108C12 99 22 99 30 104C36 95 47 93 56 100C65 94 76 95 83 102C91 96 102 97 110 104C114 103 118 105 122 109V124H-2Z" fill="#fff2cc" opacity=".5"/>
    <path d="M0 114C12 108 22 110 32 113C42 108 53 109 60 113C70 108 82 109 90 114C98 110 108 111 120 115V124H0Z" fill="#fff9e5" opacity=".55"/>`,

  bandit:`<defs>
      <radialGradient id="bd-bg" cx="50%" cy="40%" r="74%"><stop stop-color="#c04422"/><stop offset=".48" stop-color="#591817"/><stop offset="1" stop-color="#140609"/></radialGradient>
      <radialGradient id="bd-glow"><stop stop-color="#ffb24a" stop-opacity=".5"/><stop offset=".6" stop-color="#ff6a2a" stop-opacity=".15"/><stop offset="1" stop-color="#ff6a2a" stop-opacity="0"/></radialGradient>
      <linearGradient id="bd-jacket" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4f2d25"/><stop offset=".5" stop-color="#2b1615"/><stop offset="1" stop-color="#12090b"/></linearGradient>
      <linearGradient id="bd-skin" x1=".15" y1=".05" x2=".85" y2="1"><stop stop-color="#ffd3a2"/><stop offset=".42" stop-color="#e3a072"/><stop offset=".82" stop-color="#b66d4c"/><stop offset="1" stop-color="#834633"/></linearGradient>
      <linearGradient id="bd-band" x1="0" y1="0" x2="1" y2=".4"><stop stop-color="#ff6a4a"/><stop offset=".42" stop-color="#d42f35"/><stop offset="1" stop-color="#7d1026"/></linearGradient>
      <linearGradient id="bd-blade" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#5e6f80"/><stop offset=".45" stop-color="#b9ccda"/><stop offset=".8" stop-color="#f8fcff"/><stop offset="1" stop-color="#fff"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#bd-bg)"/>
    <circle cx="60" cy="58" r="56" fill="url(#bd-glow)"/>
    <g opacity=".55">
      <path d="M-6 22 126 2V9L-6 29Z" fill="#ff9a3c" opacity=".34"/>
      <path d="M-6 36 126 15V19L-6 40Z" fill="#ffcf6a" opacity=".24"/>
      <path d="M-6 94 126 78V84L-6 101Z" fill="#ff6a2a" opacity=".25"/>
      <path d="M96 120 124 28V40L104 120Z" fill="#221016" opacity=".65"/>
    </g>
    <g fill="#ffcf6a">
      <circle cx="13" cy="30" r="1.6"/><circle cx="103" cy="18" r="1.9"/><circle cx="110" cy="44" r="1.3"/>
      <circle cx="18" cy="78" r="1.4"/><circle cx="13" cy="98" r="1.8"/><circle cx="106" cy="92" r="1.5"/>
      <circle cx="38" cy="13" r="1.1"/><circle cx="87" cy="7" r="1.2"/><path d="M104 66 106 71 111 73 106 75 104 80 102 75 97 73 102 71Z" fill="#ffb24a"/>
    </g>
    <g fill="#ffcf6a" opacity=".25"><circle cx="13" cy="30" r="4.2"/><circle cx="103" cy="18" r="4.8"/><circle cx="13" cy="98" r="4.6"/></g>
    <path d="M2 124C4 104 18 91 38 88L82 88C102 91 115 105 118 124Z" fill="url(#bd-jacket)" stroke="#874534" stroke-width="1.6"/>
    <path d="M18 122C22 108 32 99 44 96M102 122C98 108 88 99 76 96" fill="none" stroke="#8a5140" stroke-width="1.2" opacity=".55"/>
    <path d="M49 81 47 97C54 103 69 103 76 97L72 81Z" fill="#a56044"/>
    <path d="M51 91C57 96 68 96 74 91L76 99C68 104 56 103 47 97Z" fill="#6f382a" opacity=".8"/>
    <g transform="rotate(-6 62 58)">
      <path d="M27 62C21 49 23 37 20 27L31 29C32 18 42 14 46 7L54 14C60 6 69 7 74 13L82 7C84 15 92 17 96 25L102 23C100 36 102 47 95 62L89 67 89 36 34 36 34 67Z" fill="#180d13"/>
      <path d="M31 24 20 10 37 17ZM45 12 43 1 56 9ZM60 9 67 1 73 12ZM78 13 89 6 87 21ZM94 31 106 27 96 41ZM27 35 15 30 26 44Z" fill="#1c1016"/>
      <path d="M31 21 23 12 35 17M47 11 46 4 54 9M62 9 66 4 70 10M81 13 86 9 86 17" fill="none" stroke="#6d3e2f" stroke-width="1.1" opacity=".75" stroke-linecap="round"/>
      <path d="M96 38C105 28 111 23 119 21C114 29 108 36 100 43Z" fill="#e33a38" stroke="#6e0e1d" stroke-width="1.1"/>
      <path d="M98 42C106 44 113 49 119 56C110 54 104 51 95 47Z" fill="#b72433" stroke="#6e0e1d" stroke-width="1.1"/>
      <path d="M112 25 115 26 113 30ZM113 51 116 53 112 55Z" fill="#ffb38a" opacity=".6"/>
      <ellipse cx="34" cy="61" rx="5.2" ry="8.2" fill="#cf865c" stroke="#5c2b22" stroke-width="1.3"/>
      <path d="M33 57C36 59 36 64 33 66" fill="none" stroke="#874a36" stroke-width="1.1"/>
      <circle cx="32" cy="74" r="6" fill="none" stroke="#ffd15a" stroke-width="2.5"/>
      <path d="M28.4 71.4C29.2 68.8 31 67.2 33 66.6" fill="none" stroke="#fff3b5" stroke-width="1" stroke-linecap="round"/>
      <circle cx="32.6" cy="67.6" r="2" fill="#ffd15a" stroke="#8f5d22" stroke-width=".7"/>
      <ellipse cx="90.5" cy="57" rx="3.6" ry="6.2" fill="#c27b54" stroke="#5c2b22" stroke-width="1.2"/>
      <path d="M35 43C36 33 47 27 61 27C76 27 89 33 89 45L88 61C87 73 81 83 70 90C64 93 58 92 52 88C43 82 37 73 35 60Z" fill="url(#bd-skin)" stroke="#4a231c" stroke-width="1.5"/>
      <path d="M36 59C38 73 45 85 57 91C48 85 42 74 40 59Z" fill="#7a3e31" opacity=".28"/>
      <path d="M79 44C86 51 86 62 82 72" fill="none" stroke="#ffe0b8" stroke-width="1.6" opacity=".32" stroke-linecap="round"/>
      <path d="M27 36C42 27 79 26 95 35L93 49C78 41 46 41 29 50Z" fill="url(#bd-band)" stroke="#5f0c1b" stroke-width="1.5"/>
      <path d="M33 39C49 32 74 31 88 37" fill="none" stroke="#ffa27a" stroke-width="1.4" opacity=".7" stroke-linecap="round"/>
      <path d="M39 43C52 37 72 37 84 41" fill="none" stroke="#7d1026" stroke-width="1.2" opacity=".8" stroke-linecap="round"/>
      <path d="M33 38C28 27 34 16 43 12C42 6 52 3 58 9C65 2 78 5 81 14C92 11 99 24 94 37C88 29 80 25 72 24C62 31 50 30 43 27C39 31 36 34 33 38Z" fill="#1d1117"/>
      <path d="M45 14C50 10 55 10 58 12M65 10C72 8 77 10 80 15M43 25C51 27 62 27 71 23M87 25C91 28 93 31 94 35" fill="none" stroke="#6d3e2f" stroke-width="1.3" opacity=".8" stroke-linecap="round"/>
      <path d="M35 34C32 41 33 49 38 55L42 42Z M93 34C98 41 97 51 92 57L88 44Z" fill="#1a0e14"/>
      <circle cx="96" cy="40" r="5.2" fill="#d83436" stroke="#640b1a" stroke-width="1.3"/>
      <path d="M94 37C96 36 98 37 99 39" fill="none" stroke="#ff9f7d" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M38 50Q47 43 57 49" fill="none" stroke="#21100f" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M64 44Q75 36 87 46" fill="none" stroke="#21100f" stroke-width="4.8" stroke-linecap="round"/>
      <ellipse cx="47" cy="56" rx="9.6" ry="5.6" fill="#6d392c" opacity=".38"/>
      <ellipse cx="73.5" cy="53.5" rx="9.8" ry="6" fill="#6d392c" opacity=".3"/>
      <path d="M39 56Q46.5 50 55 56Q47 61.5 39 56Z" fill="#fff6e2" stroke="#321713" stroke-width=".8"/>
      <path d="M65 54Q73 46.5 84 53Q74.5 61 65 54Z" fill="#fff6e2" stroke="#321713" stroke-width=".8"/>
      <circle cx="47.5" cy="55.8" r="4.1" fill="#79a947" stroke="#2c3d17" stroke-width=".8"/>
      <circle cx="47.5" cy="55.8" r="2.4" fill="#d9f072" opacity=".85"/>
      <ellipse cx="47.7" cy="55.8" rx="1.6" ry="2.7" fill="#120807"/>
      <circle cx="46.3" cy="54.4" r="1.15" fill="#fff"/>
      <circle cx="73.8" cy="53.2" r="4.2" fill="#79a947" stroke="#2c3d17" stroke-width=".8"/>
      <circle cx="73.8" cy="53.2" r="2.5" fill="#d9f072" opacity=".85"/>
      <ellipse cx="74" cy="53.2" rx="1.8" ry="2.9" fill="#120807"/>
      <circle cx="72.6" cy="51.7" r="1.2" fill="#fff"/>
      <path d="M40.5 55.4Q47 52 54 55.6M65.6 53.4Q73.4 49 83 52.8" fill="none" stroke="#2b1511" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M88 38 83 44 82 51 77 60 73 68 71 73" fill="none" stroke="#78372e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
      <path d="M88 38 83 44 82 51 77 60 73 68 71 73" fill="none" stroke="#ffd5bf" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M82 43 86 45M80.6 49 84.6 51M76.6 58.6 80.4 60.6M72.4 67 76 69" fill="none" stroke="#7d3a30" stroke-width="1.05" stroke-linecap="round"/>
      <path d="M61 52C59 57 57 62 57 65" fill="none" stroke="#f8c99c" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>
      <path d="M56 66Q60 71 66 67" fill="none" stroke="#6d382b" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M55.6 67.4Q56 68.6 57.4 68.2M64.6 68.2Q66 68.8 66.6 67.4" fill="none" stroke="#4a221b" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M37 68Q33.5 75 41 81M86 65Q91 72 83 80" fill="none" stroke="#8c4a37" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M41 75Q62 82 86 71Q80 91 62 93Q49 91 41 75Z" fill="#37101a" stroke="#4f1b20" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M45 77Q63 82 82 74L79 81Q63 87 48 83Z" fill="#fff3d9" stroke="#a97e64" stroke-width=".6"/>
      <path d="M52.5 79.4 53.4 84.6M58.5 81 59.2 86M64.5 81.4 64.6 86.6M70.6 80.8 70.2 85.8M76.4 79.2 75.4 83.8" fill="none" stroke="#9c715c" stroke-width=".65"/>
      <path d="M67 83.6 73.2 82.6 72.2 87.6 68 88.2Z" fill="#ffd15a" stroke="#99621f" stroke-width=".55"/>
      <path d="M52 88Q62 90.4 75 85.2L73 89.4Q62 92.4 54 90.2Z" fill="#f0dcc0"/>
      <path d="M57 89Q62 87 68 88.8Q62 92 57 89Z" fill="#b43f4a" opacity=".65"/>
      <path d="M45 85Q54 95 70 94Q80 90 85 81Q81 95 62 97Q50 95 45 85Z" fill="#3b1e1b" opacity=".32"/>
      <g fill="#3a1c19" opacity=".5">
        <circle cx="49" cy="89" r=".7"/><circle cx="54" cy="92" r=".65"/><circle cx="61" cy="94" r=".6"/>
        <circle cx="68" cy="93.6" r=".65"/><circle cx="75" cy="91" r=".65"/><circle cx="80" cy="87" r=".6"/>
      </g>
    </g>
    <g>
      <path d="M95 95C99 82 101 71 106 59C105 72 103 85 101 98Z" fill="url(#bd-blade)" stroke="#f1f7fb" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M99 93C101 82 102.6 73 105 63" fill="none" stroke="#fff" stroke-width=".9" opacity=".8"/>
      <path d="M88 95 104 101" stroke="#ffd15a" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M87.6 93.6 104.2 99.6" stroke="#8e5a20" stroke-width=".9" stroke-linecap="round"/>
      <path d="M95 98 89 110" stroke="#4b241c" stroke-width="4.8" stroke-linecap="round"/>
      <path d="M94 100 91.6 106M92.6 104.5 95.4 105.4" stroke="#996341" stroke-width="1" stroke-linecap="round"/>
      <circle cx="87.6" cy="111.8" r="3" fill="#ffd15a" stroke="#8e5a20" stroke-width=".8"/>
      <ellipse cx="92.4" cy="103.4" rx="6.2" ry="7.6" transform="rotate(24 92.4 103.4)" fill="url(#bd-skin)" stroke="#4a231c" stroke-width="1.2"/>
      <path d="M88 101.4Q92.4 99.2 97.4 101.6M87.6 105.2Q92.4 102.8 98 105.6M88.6 108.8Q92.8 106.8 97 108.8" fill="none" stroke="#834633" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M91 98.2C92 96 94 95.4 96 96.8" fill="none" stroke="#ffd2a4" stroke-width="1.2" opacity=".65" stroke-linecap="round"/>
    </g>
    <g fill="#ffcf6a">
      <circle cx="26" cy="106" r="1.3"/><circle cx="33" cy="93" r="1"/><circle cx="82" cy="15" r="1.1"/>
      <circle cx="17" cy="56" r="1.2"/><circle cx="112" cy="108" r="1.4"/>
    </g>
    <path d="M4 12C14 18 22 22 32 24M116 8C108 14 102 18 94 20" fill="none" stroke="#ffb24a" stroke-width="1.3" opacity=".45" stroke-linecap="round"/>`
,

  royalGuard:`<defs>
      <radialGradient id="rg-bg" cx="46%" cy="35%" r="76%"><stop stop-color="#4d93d4"/><stop offset=".42" stop-color="#1b3e74"/><stop offset=".8" stop-color="#0b1838"/><stop offset="1" stop-color="#050a1c"/></radialGradient>
      <linearGradient id="rg-steel" x1=".05" y1="0" x2=".95" y2="1"><stop stop-color="#fafdff"/><stop offset=".24" stop-color="#c8dcec"/><stop offset=".52" stop-color="#7b9cbe"/><stop offset=".8" stop-color="#37547a"/><stop offset="1" stop-color="#142744"/></linearGradient>
      <linearGradient id="rg-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3b8"/><stop offset=".45" stop-color="#eabd55"/><stop offset="1" stop-color="#8d5d20"/></linearGradient>
      <linearGradient id="rg-blue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4d98e6"/><stop offset=".55" stop-color="#1d519c"/><stop offset="1" stop-color="#0b2452"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#rg-bg)"/>
    <g fill="#bfe4ff" opacity=".075">
      <path d="M58 34 18 0H42Z"/><path d="M60 34 76 0H94Z"/><path d="M62 36 120 8V26Z"/>
      <path d="M57 36 0 12V30Z"/><path d="M60 34 52 0H66Z"/>
    </g>
    <g fill="#081630" opacity=".82">
      <path d="M0 124V57H4V50H8V57H12V48H16V57H20V68H24V124Z"/>
      <path d="M100 124V61H104V54H108V61H112V49H116V61H120V124Z"/>
      <path d="M4 54 8 47 12 54ZM30 75 38 65 46 75V82H30Z" opacity=".55"/>
    </g>
    <g>
      <path d="M19 19 28 121" stroke="#8a5b20" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M19 19 28 121" stroke="url(#rg-gold)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M19 11 23 18 19 25 15 18Z" fill="url(#rg-gold)" stroke="#fff2b8" stroke-width=".8"/>
      <path d="M20 21 3 30 9 43 3 57 20 55Z" fill="#1c4c93" stroke="#8ac2ff" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M9 35 11 41 16 41 12 44 13 50 9 46 5 50 6 44 2 41 7 41Z" fill="url(#rg-gold)" opacity=".95" transform="translate(2 0) scale(.9)"/>
      <path d="M101 17 92 121" stroke="#8a5b20" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M101 17 92 121" stroke="url(#rg-gold)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M101 9 105 16 101 23 97 16Z" fill="url(#rg-gold)" stroke="#fff2b8" stroke-width=".8"/>
      <path d="M100 19 117 28 111 42 117 56 100 54Z" fill="#1a468a" stroke="#8ac2ff" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M110 34 108 40 103 40 107 43 106 49 110 45 114 49 113 43 117 40 112 40Z" fill="url(#rg-gold)" opacity=".95"/>
    </g>
    <g>
      <path d="M62 28C66 10 86 2 106 11C94 11 82 18 74 35Z" fill="#3e8de0" stroke="#a7d8ff" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M66 32C78 15 98 14 113 25C98 24 85 28 76 42Z" fill="#2a6dc1" stroke="#8fc7ff" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M68 38C82 26 99 28 110 40C97 36 84 38 76 48Z" fill="#19498f" stroke="#74b1ee" stroke-width="1" stroke-linejoin="round"/>
      <path d="M74 27C84 15 95 11 105 12M78 31C88 21 99 20 108 24M79 38C88 31 98 31 105 35" fill="none" stroke="#c8e9ff" stroke-width="1" opacity=".65" stroke-linecap="round"/>
    </g>
    <g>
      <path d="M10 124C14 103 32 92 48 88L72 88C88 92 106 103 110 124Z" fill="#16386b" stroke="#7fb0e4" stroke-width="1.5"/>
      <path d="M18 124C21 107 33 98 46 95L48 115 42 124Z" fill="#255693" stroke="#93c1ee" stroke-width="1.2"/>
      <path d="M102 124C99 107 87 98 74 95L72 115 78 124Z" fill="#1e4781" stroke="#82b2e4" stroke-width="1.2"/>
      <path d="M25 113C28 104 35 99 43 97M95 113C92 104 85 99 77 97" fill="none" stroke="#c1e0ff" stroke-width="1.1" opacity=".55"/>
      <path d="M42 91C46 100 74 100 78 91L83 104C73 111 47 111 37 104Z" fill="#102c56" stroke="#86b7e8" stroke-width="1.2"/>
      <path d="M40 99C50 105 70 105 80 99" fill="none" stroke="url(#rg-gold)" stroke-width="2"/>
      <path d="M60 96 66 103 60 110 54 103Z" fill="#50b4ff" stroke="#ffe8a1" stroke-width="1.4"/>
      <path d="M60 99 63 103 60 107 57 103Z" fill="#c4f1ff" opacity=".8"/>
    </g>
    <g>
      <path d="M33 57C32 39 44 28 60 28C76 28 88 39 87 57L86 68C85 79 79 88 72 92L60 97 48 92C41 88 35 79 34 68Z" fill="url(#rg-steel)" stroke="#eaf7ff" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M60 28C76 28 88 39 87 57L86 68C85 79 79 88 72 92L60 97Z" fill="#071a36" opacity=".22"/>
      <path d="M42 37C37 44 36 52 37 60M49 32C44 38 42 45 42 52" fill="none" stroke="#fff" stroke-width="1.6" opacity=".52" stroke-linecap="round"/>
      <path d="M60 29V53" fill="none" stroke="#fff" stroke-width="2.2" opacity=".65"/>
      <path d="M62 30V52" fill="none" stroke="#0b2244" stroke-width="1.2" opacity=".35"/>
      <path d="M38 74C41 83 46 89 51 92M82 74C79 83 74 89 69 92" fill="none" stroke="#102848" stroke-width="1.2" opacity=".5"/>
      <path d="M37 58C48 53 72 53 83 58L83 65C76 68 68 67 64 66L63 80C62 86 58 86 57 80L56 66C52 67 44 68 37 65Z" fill="#061323" stroke="#dcb55e" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M44 61Q49 59 54 61.6M76 61Q71 59 66 61.6" fill="none" stroke="#78d6ff" stroke-width="4.8" stroke-linecap="round" opacity=".25"/>
      <path d="M44 61Q49 59 54 61.6M76 61Q71 59 66 61.6" fill="none" stroke="#b3edff" stroke-width="2" stroke-linecap="round"/>
      <path d="M34 52C44 45 50 47 60 47C70 47 76 45 86 52L86 58C77 52 68 52 60 53C52 52 43 52 34 58Z" fill="url(#rg-gold)" stroke="#fff3bd" stroke-width="1" stroke-linejoin="round"/>
      <path d="M60 43 66 50 60 57 54 50Z" fill="#55b9ff" stroke="#fff7d2" stroke-width="1.3"/>
      <path d="M60 46 63 50 60 54 57 50Z" fill="#c9f2ff" opacity=".8"/>
      <path d="M52 32 49 18 56 24 60 10 64 24 71 18 68 32Z" fill="url(#rg-gold)" stroke="#fff2b8" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="60" cy="26" r="2.4" fill="#5dc2ff" stroke="#fff5cc" stroke-width=".8"/>
      <circle cx="39.5" cy="71.5" r="1.6" fill="#ffe6a0"/><circle cx="80.5" cy="71.5" r="1.6" fill="#ffe6a0"/>
      <path d="M51 86H56M64 86H69M53 90H58M62 90H67" fill="none" stroke="#0a1b34" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M36 67C36 78 42 89 50 93M84 67C84 78 78 89 70 93" fill="none" stroke="#eff9ff" stroke-width="1.1" opacity=".45"/>
    </g>
    <g fill="#e8f7ff">
      <path d="M25 36 27 42 33 44 27 46 25 52 23 46 17 44 23 42Z" opacity=".85"/>
      <path d="M98 78 99.4 82 103 83.4 99.4 84.8 98 89 96.6 84.8 93 83.4 96.6 82Z" opacity=".75"/>
      <path d="M29 92 30 95 33 96 30 97 29 100 28 97 25 96 28 95Z" fill="#a8d8ff"/>
      <path d="M88 12 89 15 92 16 89 17 88 20 87 17 84 16 87 15Z" fill="#ffe7a1"/>
    </g>
    <g fill="#c7e9ff" opacity=".6"><circle cx="15" cy="34" r="1.1"/><circle cx="110" cy="64" r="1.2"/><circle cx="34" cy="20" r="1"/><circle cx="94" cy="102" r="1.1"/></g>`,

  militia:`<defs>
      <radialGradient id="m-bg" cx="50%" cy="30%" r="80%"><stop stop-color="#ffe9b4"/><stop offset=".24" stop-color="#f2aa54"/><stop offset=".52" stop-color="#b45b30"/><stop offset=".8" stop-color="#5a2a22"/><stop offset="1" stop-color="#1d1010"/></radialGradient>
      <radialGradient id="m-sun"><stop stop-color="#fff9dd" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd374" stop-opacity=".58"/><stop offset="1" stop-color="#ffb24a" stop-opacity="0"/></radialGradient>
      <linearGradient id="m-skin" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4c18c"/><stop offset=".55" stop-color="#d18e5d"/><stop offset="1" stop-color="#965a3b"/></linearGradient>
      <linearGradient id="m-steel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7f0d9"/><stop offset=".45" stop-color="#b8b19d"/><stop offset="1" stop-color="#555043"/></linearGradient>
      <linearGradient id="m-brown" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#77593d"/><stop offset=".55" stop-color="#453125"/><stop offset="1" stop-color="#211612"/></linearGradient>
      <linearGradient id="m-green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#66714d"/><stop offset=".5" stop-color="#3b4632"/><stop offset="1" stop-color="#182018"/></linearGradient>
      <linearGradient id="m-wood" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e4b06b"/><stop offset=".5" stop-color="#a36a3c"/><stop offset="1" stop-color="#5b361f"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#m-bg)"/>
    <circle cx="60" cy="34" r="42" fill="url(#m-sun)"/>
    <circle cx="60" cy="34" r="20" fill="#fff0bd" opacity=".72"/>
    <g fill="none" stroke="#ffe7ad" stroke-width="1.4" opacity=".55" stroke-linecap="round">
      <path d="M27 22C30 19 33 19 36 21M86 18C89 16 92 16 95 18M76 27C79 25 82 26 84 28"/>
    </g>
    <g fill="#4b241e" opacity=".86">
      <path d="M0 78V65L13 55 24 62 31 58 40 66 40 79Z"/>
      <path d="M78 79 80 69 89 61 99 68 108 62 120 69V79Z"/>
      <path d="M14 66V56H18V65ZM92 67V58H96V67Z"/>
      <path d="M34 79 36 72 43 68 51 73 51 80Z" opacity=".7"/>
    </g>
    <g fill="#ffe1a2" opacity=".65">
      <rect x="10" y="67" width="4" height="5" rx=".5"/><rect x="20" y="69" width="4" height="5" rx=".5"/>
      <rect x="89" y="70" width="4" height="5" rx=".5"/><rect x="101" y="71" width="4" height="5" rx=".5"/>
    </g>
    <path d="M0 124V95C24 91 45 95 60 96C78 94 100 91 120 96V124Z" fill="#2b1814"/>
    <path d="M0 100C22 95 42 99 60 100C80 98 100 95 120 100" fill="none" stroke="#7f4a2d" stroke-width="1.1" opacity=".7"/>
    <g>
      <circle cx="12" cy="40" r="18" fill="#ffb347" opacity=".2"/>
      <path d="M13 119 15 50" stroke="#4c2c1a" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M13 119 15 50" stroke="url(#m-wood)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M14 51C6 43 10 36 12 29C13 34 18 34 16 22C24 33 23 44 14 51Z" fill="#ff9a32" stroke="#ffe49c" stroke-width="1" stroke-linejoin="round"/>
      <path d="M14 49C11 45 12 40 14 36C16 41 18 43 14 49Z" fill="#fff0ad"/>
      <path d="M2 124C4 101 10 84 24 79L37 84C45 94 48 109 48 124Z" fill="url(#m-brown)" stroke="#b78c60" stroke-width="1.3"/>
      <path d="M12 89C17 86 22 86 27 88M8 102C14 97 21 96 28 97" fill="none" stroke="#c59b6b" stroke-width="1.1" opacity=".45" stroke-linecap="round"/>
      <path d="M18 94C19 87 15 83 11 81L18 78C25 82 28 89 26 96Z" fill="#4b3428" stroke="#a17a56" stroke-width="1.2"/>
      <circle cx="14" cy="80" r="3.8" fill="url(#m-skin)" stroke="#5a3324" stroke-width="1"/>
      <path d="M11 79C9 67 16 57 26 57C36 57 43 66 41 79L37 85 26 82 17 86Z" fill="#6d4b33" stroke="#c89d6d" stroke-width="1.2"/>
      <ellipse cx="26" cy="69" rx="9" ry="10.8" fill="url(#m-skin)" stroke="#5a3324" stroke-width="1.1"/>
      <path d="M18 66C21 63 25 62 28 63C31 62 34 64 35 67" fill="none" stroke="#3b2620" stroke-width="2" stroke-linecap="round"/>
      <path d="M28 63C29 69 29 75 27 80" fill="none" stroke="#8c5338" stroke-width="1.9" stroke-linecap="round"/>
      <circle cx="21.5" cy="70" r="1.25" fill="#26150f"/><circle cx="31" cy="70" r="1.25" fill="#26150f"/>
      <path d="M18 62C21 60 24 59 27 60M26 60C29 59 33 60 35 63" fill="none" stroke="#33201b" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M21 77C25 74 31 74 34 77" fill="none" stroke="#3a2520" stroke-width="2" stroke-linecap="round"/>
      <path d="M14 82C20 86 33 86 39 81" fill="none" stroke="#9c7452" stroke-width="1.3"/>
    </g>
    <g>
      <path d="M109 118 113 21" stroke="#4a2918" stroke-width="4" stroke-linecap="round"/>
      <path d="M109 118 113 21" stroke="url(#m-wood)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M113 2 118.4 16 113 22 107.6 16Z" fill="url(#m-steel)" stroke="#faf4df" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M113 6 113 19" fill="none" stroke="#fff" stroke-width=".9" opacity=".7"/>
      <path d="M108 22 113 27 118 22 113 19Z" fill="#c85238" stroke="#f2b17f" stroke-width=".8"/>
      <path d="M77 124C78 103 85 86 96 81L110 88C117 97 120 110 120 124Z" fill="url(#m-green)" stroke="#a8ad7f" stroke-width="1.3"/>
      <path d="M90 95C96 91 103 91 109 95M88 108C96 103 106 104 114 109" fill="none" stroke="#a5ac7c" stroke-width="1.1" opacity=".45" stroke-linecap="round"/>
      <path d="M101 100C107 96 112 92 112 87L106 85C102 91 97 96 93 99Z" fill="#3a4631" stroke="#93a278" stroke-width="1.2"/>
      <circle cx="110.5" cy="88" r="3.6" fill="url(#m-skin)" stroke="#5a3324" stroke-width="1"/>
      <ellipse cx="96" cy="67" rx="10.4" ry="12.2" fill="url(#m-skin)" stroke="#5a3324" stroke-width="1.2"/>
      <path d="M86 65C88 82 92 91 98 92C105 90 110 82 108 66C105 77 100 82 95 77C91 75 88 70 86 65Z" fill="#b3a696" stroke="#6e6255" stroke-width=".9"/>
      <path d="M85 61C86 52 93 47 100 49C107 51 111 57 109 64L106 68C99 64 92 63 85 65Z" fill="#7a5a3a" stroke="#d4a76d" stroke-width="1.2"/>
      <path d="M86 63C93 60 102 61 109 65" fill="none" stroke="#4f3725" stroke-width="1.5"/>
      <path d="M89 68Q92 66 95 68M99 68Q102 66 105 68" fill="none" stroke="#34201a" stroke-width="2" stroke-linecap="round"/>
      <circle cx="92.5" cy="70.5" r="1.2" fill="#24130e"/><circle cx="102" cy="70.5" r="1.2" fill="#24130e"/>
      <path d="M97.5 68.5 96.5 74 99 75" fill="none" stroke="#8a5237" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M93 79C96 77 100 77 103 79" fill="none" stroke="#5c4035" stroke-width="1.8" stroke-linecap="round"/>
    </g>
    <g>
      <path d="M27 124C29 104 40 91 54 87L68 87C82 91 93 104 95 124Z" fill="url(#m-green)" stroke="#b6b681" stroke-width="1.5"/>
      <path d="M33 108C38 98 46 93 53 90M89 108C84 98 76 93 69 90" fill="none" stroke="#d3d09f" stroke-width="1.2" opacity=".5" stroke-linecap="round"/>
      <path d="M44 90 69 124" stroke="#6b462c" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M44 90 69 124" stroke="#b17b4b" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
      <circle cx="52" cy="101" r="1.3" fill="#ffd475"/><circle cx="58" cy="109.5" r="1.3" fill="#ffd475"/>
      <path d="M47 88C53 95 68 95 74 88L78 97C68 103 52 103 43 97Z" fill="#3a2922" stroke="#a07a5a" stroke-width="1.2"/>
      <ellipse cx="60" cy="68" rx="13" ry="15.5" fill="url(#m-skin)" stroke="#5a2e20" stroke-width="1.4"/>
      <ellipse cx="46.6" cy="69" rx="2.4" ry="4.4" fill="#cf8b5f" stroke="#5a2e20" stroke-width="1"/>
      <ellipse cx="73.4" cy="69" rx="2.4" ry="4.4" fill="#b87751" stroke="#5a2e20" stroke-width="1"/>
      <path d="M46 60C45 52 50 43 60 42C70 43 75 52 74 60Z" fill="url(#m-steel)" stroke="#f5efd8" stroke-width="1.4"/>
      <path d="M50 48C52 46 55 44 58 44" fill="none" stroke="#fff" stroke-width="1.4" opacity=".65" stroke-linecap="round"/>
      <path d="M40 57C47 53 73 53 80 57L79.4 61.4C70 58.4 50 58.4 40.6 61.4Z" fill="#9c9684" stroke="#f2ead2" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M42 59C51 56.6 69 56.6 78 59" fill="none" stroke="#5b574b" stroke-width="1.1" opacity=".65"/>
      <circle cx="61" cy="46.5" r="1.2" fill="#5d584b"/>
      <path d="M50 62Q55 59 59 62M62 62Q66 59 71 62.5" fill="none" stroke="#2e1c16" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="55" cy="67" rx="3.2" ry="2.2" fill="#fff3df"/><ellipse cx="65.6" cy="67" rx="3.2" ry="2.2" fill="#fff3df"/>
      <circle cx="55.4" cy="67.1" r="1.45" fill="#2c1912"/><circle cx="65.2" cy="67.1" r="1.45" fill="#2c1912"/>
      <circle cx="54.9" cy="66.6" r=".45" fill="#fff"/><circle cx="64.7" cy="66.6" r=".45" fill="#fff"/>
      <path d="M60 67C59.5 70 58.6 73 58.4 74.4 59.6 75.4 61.4 75.4 62.4 74.4" fill="none" stroke="#8a4e36" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M48 75C52 86 68 86 72 75C70 88 50 88 48 75Z" fill="#4a2d22" opacity=".38"/>
      <path d="M53 79.5Q60 83 67 78.5" fill="none" stroke="#582a20" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M55 83.5Q60 85.5 65 83" fill="none" stroke="#8c5338" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>
      <path d="M47 58C46 64 46.5 70 49 75M73 58C74 64 73.5 70 71 75" fill="none" stroke="#3c261e" stroke-width="2" opacity=".55" stroke-linecap="round"/>
      <path d="M76 122 99 22" stroke="#4c2b19" stroke-width="5" stroke-linecap="round"/>
      <path d="M76 122 99 22" stroke="url(#m-wood)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M92 24 100 22 102 27 94 28Z" fill="#8f958f" stroke="#e4e8df" stroke-width=".8"/>
      <path d="M98 20C92 13 89 8 90 2M98 20C97 13 98 7 100 2M98 20C104 13 107 8 107 3" fill="none" stroke="#a9afa8" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M98 20C92 13 89 8 90 2M98 20C97 13 98 7 100 2M98 20C104 13 107 8 107 3" fill="none" stroke="#f2f4ea" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M82 108C88 103 89 96 84 91L77 94C82 98 82 102 76 106Z" fill="#4b573c" stroke="#c0bd8b" stroke-width="1.2"/>
      <ellipse cx="83.4" cy="93.2" rx="4.8" ry="4.2" fill="url(#m-skin)" stroke="#5a2e20" stroke-width="1.1" transform="rotate(-22 83.4 93.2)"/>
      <path d="M78 97C81 95 84 95 87 97M79.5 100C82 98 85 98 87.5 100" fill="none" stroke="#5a2e20" stroke-width="1.1" stroke-linecap="round"/>
    </g>
    <g fill="none" stroke="#d9a654" stroke-width="1.1" stroke-linecap="round" opacity=".8">
      <path d="M5 124C6 114 8 107 11 101M8 112 4 108M9 107 13 103M10 102 7 99M116 124C115 114 113 107 111 102M113 112 117 108M112 107 108 103"/>
    </g>
    <g fill="#ffe3a0">
      <circle cx="39" cy="30" r="1.2"/><circle cx="84" cy="36" r="1.1"/><circle cx="24" cy="46" r="1"/>
      <circle cx="69" cy="15" r="1.2"/><circle cx="105" cy="48" r="1.3"/><circle cx="15" cy="58" r="1.1"/>
      <circle cx="72" cy="44" r=".9"/><circle cx="44" cy="16" r=".9"/>
    </g>
    <g fill="#ffb347" opacity=".25"><circle cx="39" cy="30" r="3.4"/><circle cx="84" cy="36" r="3"/><circle cx="105" cy="48" r="3.6"/></g>`
,

  brokenCross:`<defs>
      <radialGradient id="bx-bg" cx="50%" cy="42%" r="76%"><stop stop-color="#8c2358"/><stop offset=".4" stop-color="#4a1238"/><stop offset=".78" stop-color="#170a22"/><stop offset="1" stop-color="#06030c"/></radialGradient>
      <radialGradient id="bx-glow"><stop stop-color="#ff5975" stop-opacity=".8"/><stop offset=".42" stop-color="#c41f52" stop-opacity=".38"/><stop offset="1" stop-color="#8b1340" stop-opacity="0"/></radialGradient>
      <linearGradient id="bx-shadow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#351545"/><stop offset=".5" stop-color="#1e0c2c"/><stop offset="1" stop-color="#0d0518"/></linearGradient>
      <linearGradient id="bx-stone" x1=".08" y1="0" x2=".92" y2="1"><stop stop-color="#ede6dc"/><stop offset=".3" stop-color="#bcb4bc"/><stop offset=".64" stop-color="#827b92"/><stop offset="1" stop-color="#443e5a"/></linearGradient>
      <linearGradient id="bx-stone2" x1=".08" y1="0" x2=".92" y2="1"><stop stop-color="#d4ccca"/><stop offset=".3" stop-color="#9e97ab"/><stop offset=".66" stop-color="#655e7e"/><stop offset="1" stop-color="#332e49"/></linearGradient>
      <linearGradient id="bx-hot" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffc06e"/><stop offset=".5" stop-color="#ff4563"/><stop offset="1" stop-color="#931541"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#bx-bg)"/>
    <circle cx="60" cy="58" r="48" fill="url(#bx-glow)"/>
    <g fill="#1a0829" opacity=".72">
      <path d="M0 0H36C28 12 14 18 0 20Z"/><path d="M120 0H84C92 12 106 18 120 20Z"/>
      <path d="M0 8C14 22 30 24 42 18C30 28 12 30 0 26Z" opacity=".7"/>
      <path d="M120 8C106 22 90 24 78 18C90 28 108 30 120 26Z" opacity=".7"/>
    </g>
    <g fill="none" stroke="#ff5a7c" stroke-linecap="round" opacity=".5">
      <path d="M14 44C18 38 20 32 18 24" stroke-width="1.2"/>
      <path d="M105 54C100 46 99 38 103 30" stroke-width="1.1"/>
      <path d="M22 24 28 20 26 26 33 24" stroke-width=".9"/>
    </g>
    <g>
      <path d="M0 124C4 102 18 86 36 78L42 68H78L84 78C102 86 116 102 120 124Z" fill="url(#bx-shadow)" stroke="#b23a73" stroke-width="1.8"/>
      <path d="M8 106C2 95-1 82 3 69C10 80 19 87 28 90Z" fill="#1c0b29" stroke="#b23a73" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M112 106C118 95 121 82 117 69C110 80 101 87 92 90Z" fill="#1c0b29" stroke="#b23a73" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M12 90C17 79 26 72 38 70L42 62H78L82 70C94 72 103 79 108 90" fill="none" stroke="#ff5a7c" stroke-width="1.2" opacity=".45"/>
      <path d="M37 31C21 30 9 20 1 2C17 8 34 11 48 23Z" fill="url(#bx-shadow)" stroke="#b23a73" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M83 31C99 30 111 20 119 2C103 8 86 11 72 23Z" fill="url(#bx-shadow)" stroke="#b23a73" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M39 24C29 22 19 16 11 7M36 28C27 26 19 22 14 16" fill="none" stroke="#e06aa4" stroke-width=".9" opacity=".55" stroke-linecap="round"/>
      <path d="M81 24C91 22 101 16 109 7M84 28C93 26 101 22 106 16" fill="none" stroke="#e06aa4" stroke-width=".9" opacity=".55" stroke-linecap="round"/>
      <path d="M28 53C23 33 37 12 60 12C83 12 97 33 92 53L86 74H34Z" fill="url(#bx-shadow)" stroke="#b23a73" stroke-width="1.8"/>
      <path d="M51 18 53 7 57 14 60 4 63 14 67 7 69 18Z" fill="#1c0a28" stroke="#c14680" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M46 23C51 18 57 17 60 21C63 17 69 18 74 23" fill="none" stroke="#5b1b46" stroke-width="1.5" opacity=".85" stroke-linecap="round"/>
      <ellipse cx="39" cy="33" rx="14" ry="8" fill="#ff2e55" opacity=".5"/>
      <ellipse cx="81" cy="33" rx="14" ry="8" fill="#ff2e55" opacity=".5"/>
      <path d="M29 33 48 26 50 34 38 40Z" fill="#ff3d58" stroke="#ffd2c6" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M91 33 72 26 70 34 82 40Z" fill="#ff3d58" stroke="#ffd2c6" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M33 33 46 29 47 33 39 37Z" fill="#ffd36e"/>
      <path d="M87 33 74 29 71 33 81 37Z" fill="#ffd36e"/>
      <circle cx="38" cy="33" r="1.8" fill="#fff8e0"/><circle cx="82" cy="33" r="1.8" fill="#fff8e0"/>
      <path d="M41 43C44 50 48 57 52 62M79 43C76 50 72 57 68 62M48 47 51 55M72 47 69 55" fill="none" stroke="#e46aa0" stroke-width="1" opacity=".35" stroke-linecap="round"/>
    </g>
    <g fill="none" stroke="#ff4b6b" stroke-linecap="round">
      <path d="M14 99C22 110 35 114 49 107" stroke-width="2" opacity=".55"/>
      <path d="M107 94C98 106 84 110 71 105" stroke-width="1.7" opacity=".45"/>
      <path d="M23 78C14 70 12 60 17 50" stroke-width="1.4" opacity=".35"/>
      <path d="M99 74C108 66 109 56 104 48" stroke-width="1.3" opacity=".3"/>
    </g>
    <g transform="translate(0 6) translate(60 60) scale(.9) translate(-60 -60)">
    <path d="M60 6 58 14 61 20 56 27 60 34 55 40 59 46 54 52 60 58 53 64 58 72 51 80 56 88 49 96 52 110" fill="none" stroke="#ff3e62" stroke-width="11" opacity=".26" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M60 6 58 14 61 20 56 27 60 34 55 40 59 46 54 52 60 58 53 64 58 72 51 80 56 88 49 96 52 110" fill="none" stroke="#ff9a82" stroke-width="2.2" opacity=".8" stroke-linejoin="round" stroke-linecap="round"/>
    <g>
      <path d="M50 6 60 6 58 14 61 20 56 27 60 34 55 40 59 46 54 52 60 58 53 64 58 72 51 80 56 88 49 96 52 110H42L42 98 39 90 42 82 39 74 42 66 38 58 41 52H17L15 36H40L41 28 45 20 47 13Z" fill="url(#bx-stone)" stroke="#f3dcd9" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M51 9H57L56 18 50 18ZM44 38H56L55 49 43 49Z" fill="#fff" opacity=".2"/>
      <path d="M47 16 51 20 48 26M45 39 50 43 46 48M46 59 50 64 45 70M47 82 52 86 46 93M51 99 47 104" fill="none" stroke="#3b3049" stroke-width="1.1" opacity=".8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M56 27 52 32M59 46 55 51M53 64 48 69M56 88 52 94" fill="none" stroke="#ff5a70" stroke-width="1.5" opacity=".9" stroke-linecap="round"/>
      <path d="M20 38H38V39.4H17.4Z" fill="#fff" opacity=".3"/>
    </g>
    <g transform="translate(6 5) rotate(8 62 56)">
      <path d="M60 6H70L71 24V36H102L103 53H70L69 66 70 78 68 92 69 110H52L49 96 56 88 51 80 58 72 53 64 60 58 54 52 59 46 55 40 60 34 56 27 61 20 58 14Z" fill="url(#bx-stone2)" stroke="#e9c9d2" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M62 9H68V17H61ZM75 38H100V40H73Z" fill="#fff" opacity=".16"/>
      <path d="M65 13 62 18 65 23M92 39 86 43 92 47M66 55 70 60 65 66M66 82 61 89 65 95M67 100 63 105" fill="none" stroke="#2f2742" stroke-width="1.1" opacity=".8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M61 20 64 25M60 34 64 40M54 52 58 58M53 64 59 69M58 72 60 78M49 96 54 101" fill="none" stroke="#ff6a80" stroke-width="1.5" opacity=".85" stroke-linecap="round"/>
      <path d="M97 38H101V42H97Z" fill="#ff9d82" opacity=".7"/>
    </g>
    <g stroke="#ff9a8c" stroke-width=".9" stroke-linejoin="round">
      <path d="M59 58 66 55 68 61 62 66Z" fill="url(#bx-stone)"/>
      <path d="M71 62 77 59 80 66 74 70Z" fill="url(#bx-stone2)"/>
      <path d="M49 64 55 61 57 68 51 72Z" fill="url(#bx-stone2)"/>
      <path d="M63 74 68 70 71 77 66 80Z" fill="url(#bx-stone)"/>
      <path d="M42 58 46 55 48 61 44 64Z" fill="url(#bx-stone2)"/>
      <path d="M85 73 90 69 93 75 88 79Z" fill="url(#bx-stone)"/>
      <path d="M56 45 60 43 61 48 57 50Z" fill="url(#bx-stone)" opacity=".9"/>
      <path d="M68 49 72 47 74 52 69 54Z" fill="url(#bx-stone2)" opacity=".9"/>
    </g>
    <g fill="#ff5572">
      <circle cx="64" cy="61" r="1.1"/><circle cx="73" cy="67" r="1.2"/><circle cx="51" cy="69" r="1"/>
      <circle cx="67" cy="78" r="1.1"/><circle cx="89" cy="76" r="1"/><circle cx="57" cy="47" r=".9"/>
    </g>
    </g>
    <g fill="#1a0d26" stroke="#6d214e" stroke-width="1">
      <path d="M74 118 78 110 86 112 90 119Z"/><path d="M31 119 35 113 42 115 45 120Z"/>
      <path d="M97 121 100 114 106 116 109 122Z"/><path d="M16 122 20 117 26 118 28 123Z"/>
    </g>
    <path d="M0 121C15 113 31 117 47 115C65 112 81 116 96 114C106 112 114 113 120 117V124H0Z" fill="#2a0c32" opacity=".85"/>
    <path d="M6 119C20 115 34 117 48 115M73 115C86 112 100 114 113 118" fill="none" stroke="#ff5b7c" stroke-width="1.2" opacity=".5" stroke-linecap="round"/>
    <g fill="#ff6a6f">
      <circle cx="24" cy="48" r="1.4"/><circle cx="99" cy="40" r="1.2"/><circle cx="16" cy="72" r="1.1"/>
      <circle cx="107" cy="64" r="1.5"/><circle cx="36" cy="20" r="1.1"/><circle cx="85" cy="22" r="1.2"/>
      <circle cx="29" cy="108" r="1.3"/><circle cx="94" cy="102" r="1.1"/><circle cx="72" cy="12" r="1"/>
      <path d="M104 28 106 33 111 35 106 37 104 42 102 37 97 35 102 33Z" fill="#ff8a6b"/>
    </g>
    <g fill="#ff5a6f" opacity=".25"><circle cx="24" cy="48" r="3.8"/><circle cx="107" cy="64" r="4"/><circle cx="85" cy="22" r="3.4"/></g>`,

  necromancer:`<defs>
      <radialGradient id="n-bg" cx="50%" cy="40%" r="76%"><stop stop-color="#284c68"/><stop offset=".42" stop-color="#162747"/><stop offset=".78" stop-color="#0b102b"/><stop offset="1" stop-color="#050614"/></radialGradient>
      <radialGradient id="n-halo"><stop stop-color="#8af4ef" stop-opacity=".35"/><stop offset=".58" stop-color="#4db9cc" stop-opacity=".13"/><stop offset="1" stop-color="#4db9cc" stop-opacity="0"/></radialGradient>
      <linearGradient id="n-cloak" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="#4c3a86"/><stop offset=".42" stop-color="#261d4d"/><stop offset="1" stop-color="#090818"/></linearGradient>
      <linearGradient id="n-hood" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="#554394"/><stop offset=".5" stop-color="#2a2058"/><stop offset="1" stop-color="#0d0b22"/></linearGradient>
      <linearGradient id="n-face" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="#e6f5e9"/><stop offset=".38" stop-color="#b7d3d1"/><stop offset=".72" stop-color="#6f92a5"/><stop offset="1" stop-color="#33475f"/></linearGradient>
      <linearGradient id="n-flame" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#247bd0"/><stop offset=".5" stop-color="#4be3f2"/><stop offset="1" stop-color="#edffff"/></linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#n-bg)"/>
    <circle cx="60" cy="54" r="50" fill="url(#n-halo)"/>
    <circle cx="62" cy="50" r="28" fill="#8fe8eb" opacity=".14"/>
    <circle cx="62" cy="50" r="28" fill="none" stroke="#8fe8eb" stroke-width="1" stroke-opacity=".35"/>
    <circle cx="62" cy="50" r="34" fill="none" stroke="#8fe8eb" stroke-width="1" stroke-opacity=".18" stroke-dasharray="2 6"/>
    <g fill="#071021">
      <path d="M0 0H22C18 16 8 26 0 30ZM120 0H100C104 14 112 22 120 26Z"/>
      <path d="M10 28C18 22 24 14 26 4M110 24C102 18 98 12 96 4M16 22 12 12M104 18 106 9" fill="none" stroke="#0a152b" stroke-width="2.4" stroke-linecap="round"/>
    </g>
    <g opacity=".8">
      <path d="M8 124V110C8 105 12 102 16 102C21 102 24 105 24 110V124Z" fill="#0c1124" stroke="#3a5870" stroke-width="1"/>
      <path d="M96 124V108C96 103 100 100 104 100C109 100 112 103 112 108V124Z" fill="#0c1124" stroke="#3a5870" stroke-width="1"/>
      <path d="M102 109H106M102 113H106" stroke="#41617a" stroke-width="1.2"/>
    </g>
    <g fill="#7debf3" opacity=".8">
      <path d="M24 62C20 58 24 54 24 49C27 52 29 55 27 59C29 58 30 56 30 54C33 58 30 63 26 65Z"/>
      <path d="M26 62C23 59 26 56 26 53C28 55 29 57 28 60C29 59 30 58 30 57C31 60 29 63 26 64Z" fill="#d9ffff" opacity=".7"/>
      <circle cx="98" cy="42" r="2.6"/><circle cx="96.4" cy="39.4" r="1" fill="#e4ffff"/>
      <circle cx="31" cy="42" r="1.7" fill="#b8fbff" opacity=".8"/>
      <circle cx="99" cy="67" r="1.3" opacity=".7"/>
    </g>
    <g fill="#9ceff5" opacity=".3"><circle cx="98" cy="42" r="6"/><circle cx="31" cy="42" r="4"/><circle cx="26" cy="57" r="7"/></g>
    <g>
      <path d="M10 124C13 98 27 80 40 70C34 56 36 38 46 28C52 18 60 14 66 12C74 20 84 34 86 48C89 58 85 68 80 72C94 84 104 100 106 124Z" fill="url(#n-cloak)" stroke="#8e7bc8" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M24 110C28 94 36 82 44 76M94 109C90 94 83 83 76 77" fill="none" stroke="#a998e0" stroke-width="1.2" opacity=".45" stroke-linecap="round"/>
      <path d="M40 70C34 56 36 38 46 28C52 18 60 14 66 12C74 20 84 34 86 48C89 58 85 68 80 72C72 81 62 84 58 82C52 80 45 75 40 70Z" fill="url(#n-hood)" stroke="#a391da" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M48 31C54 23 60 19 65 17" fill="none" stroke="#d0c4ff" stroke-width="1.5" opacity=".55" stroke-linecap="round"/>
      <path d="M44 60C42 47 49 33 63 27C73 36 79 48 77 61C73 70 65 76 59 80C53 76 47 69 44 60Z" fill="#070812" stroke="#7866b0" stroke-width="1.3"/>
      <path d="M46 60C44 48 50 35 62 29" fill="none" stroke="#b3a2ec" stroke-width="1" opacity=".5" stroke-linecap="round"/>
      <path d="M49 47C49 37 55 33 62 33C70 33 76 38 75 48L73 61C71 70 66 76 61 78C56 76 51 70 49 61Z" fill="url(#n-face)" stroke="#243448" stroke-width="1.2"/>
      <path d="M51 45C53 38 58 35 63 35C68 36 72 39 73 44C67 41 61 40 56 43Z" fill="#eefbf3" opacity=".55"/>
      <path d="M52 56C52 62 54 68 58 73M70 56C70 62 68 68 64 73" fill="none" stroke="#4b6578" stroke-width="1" opacity=".65" stroke-linecap="round"/>
      <ellipse cx="55.6" cy="50.2" rx="4.5" ry="5.2" fill="#09131f" stroke="#2d455b" stroke-width=".7"/>
      <ellipse cx="68.4" cy="50.2" rx="4.5" ry="5.2" fill="#09131f" stroke="#2d455b" stroke-width=".7"/>
      <ellipse cx="55.8" cy="50.6" rx="4.8" ry="5.5" fill="#46dcf0" opacity=".25"/>
      <ellipse cx="68.2" cy="50.6" rx="4.8" ry="5.5" fill="#46dcf0" opacity=".25"/>
      <circle cx="55.8" cy="50.6" r="2.3" fill="#8ef7ff"/><circle cx="68.2" cy="50.6" r="2.3" fill="#8ef7ff"/>
      <circle cx="56.3" cy="50" r=".9" fill="#f2ffff"/><circle cx="68.7" cy="50" r=".9" fill="#f2ffff"/>
      <path d="M50 44.6Q55 41.4 60 43.8M74 44.6Q69 41.4 64 43.8" fill="none" stroke="#2a3b4d" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M61.5 52 59 60.5H64.4Z" fill="#0a1420" stroke="#3d556b" stroke-width=".7" stroke-linejoin="round"/>
      <path d="M59 62C58.4 63.4 59.2 64.4 60.4 64.2M63.4 61.8C64 63 63.6 64 62.4 64.2" fill="none" stroke="#31495f" stroke-width="1" stroke-linecap="round"/>
      <path d="M53 67C57 69 65 69 69 67" fill="none" stroke="#101d2b" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M57 67.5V70.2M61 68.4V71.2M65 67.8V70.3" fill="none" stroke="#d8ebdf" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M50 66.8C49.4 68 50 69.4 51.4 69.6M72 66.6C72.4 68 72 69.2 70.6 69.6" fill="none" stroke="#263b4e" stroke-width="1" stroke-linecap="round"/>
      <path d="M44 79C48 86 54 90 60 91C67 90 73 86 77 79L86 88C79 97 71 100 60 100C49 100 41 97 34 88Z" fill="#332a61" stroke="#a18fd8" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M36 89C46 98 74 98 84 89" fill="none" stroke="#899bd5" stroke-width="1.1" opacity=".6"/>
      <path d="M60 90 67 97 60 104 53 97Z" fill="#57dcef" stroke="#dffcff" stroke-width="1.2"/>
      <path d="M60 93 63.6 97 60 101 56.4 97Z" fill="#d9ffff"/>
      <path d="M47 101C44 106 40 108 36 109M73 101C76 106 80 108 84 109M53 103C52 108 50 111 47 113M67 103C68 108 70 111 73 113" fill="none" stroke="#c8baf2" stroke-width="1.1" opacity=".5" stroke-linecap="round"/>
    </g>
    <g>
      <path d="M80 108C86 98 88 90 86 82L98 80C102 92 100 104 96 114Z" fill="#1e163e" stroke="#7a67b5" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M88 84C85 78 88 72 92 72C97 73 100 78 99 84L96 88 90 88Z" fill="#d3e7de" stroke="#314a5c" stroke-width="1.1"/>
      <path d="M87 82C84 79 85 76 87 74M91 84C89 80 90 76 92 73M95 84C94 80 95 77 96 75" fill="none" stroke="#cfe6dc" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M86 82C88 86 93 88 97 86" fill="none" stroke="#9cb8bf" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="92" cy="62" r="15" fill="#5ae7f5" opacity=".18"/>
      <path d="M91 74C85 67 89 59 90 51C93 55 97 58 95 65C98 63 100 60 100 57C104 64 102 72 95 76Z" fill="url(#n-flame)" stroke="#ceffff" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M92 73C89 68 91 63 92 58C95 62 96 67 95 72Z" fill="#e9ffff"/>
      <path d="M102 58 104 63 109 65 104 67 102 72 100 67 95 65 100 63Z" fill="#9ff5ff"/>
      <circle cx="82" cy="64" r="1.6" fill="#8deef7"/><circle cx="105" cy="80" r="1.2" fill="#8deef7" opacity=".8"/>
    </g>
    <path d="M0 120C14 112 28 114 42 118C56 121 70 115 84 114C98 113 108 118 120 115V124H0Z" fill="#0c1129" opacity=".85"/>
    <g fill="#bdf5f7">
      <circle cx="18" cy="38" r="1.1"/><circle cx="102" cy="29" r="1.2"/><circle cx="13" cy="56" r="1"/>
      <circle cx="88" cy="16" r="1.1"/><circle cx="42" cy="15" r=".9"/><circle cx="109" cy="52" r=".9"/>
      <path d="M23 34 24.4 37.6 28 39 24.4 40.4 23 44 21.6 40.4 18 39 21.6 37.6Z" fill="#8deef7"/>
    </g>`
};
