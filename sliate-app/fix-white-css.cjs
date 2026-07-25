const fs = require('fs');
let content = fs.readFileSync('src/assets/style.css', 'utf8');

// 1. Remove --white: #1e293b; from dark theme block
content = content.replace(/--white:\s*#1e293b;/g, '');

// 2. Change background: var(--white); to background: var(--card-bg);
//    in .stat-card, .quick-card, .loginfrm
content = content.replace(/\.stat-card\s*\{[\s\S]*?background:\s*var\(--white\);/g, match => match.replace('var(--white)', 'var(--card-bg)'));
content = content.replace(/\.quick-card\s*\{[\s\S]*?background:\s*var\(--white\);/g, match => match.replace('var(--white)', 'var(--card-bg)'));
content = content.replace(/\.loginfrm\s*\{[\s\S]*?background:\s*var\(--white\);/g, match => match.replace('var(--white)', 'var(--card-bg)'));

// Also check if .nav-links a is overriding correctly. Since we removed the dark override for --white, it will naturally be #ffffff again!
// Let's also check .input-icon input focus
content = content.replace(/background-color:\s*var\(--white\);/g, 'background-color: var(--card-bg);');

fs.writeFileSync('src/assets/style.css', content, 'utf8');
console.log('Fixed --white variable usage in style.css');
