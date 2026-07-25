const fs = require('fs');
let content = fs.readFileSync('src/assets/style.css', 'utf8');

content = content.replace(/\.login-header h2 \{\s*color:\s*var\(--primary\);/g, '.login-header h2 { color: var(--text-dark);');
content = content.replace(/\.input-group label \{\s*display:\s*block;\s*font-weight:\s*600;\s*color:\s*var\(--primary\);/g, '.input-group label { display: block; font-weight: 600; color: var(--text-dark);');
content = content.replace(/\.forgot-psw \{\s*color:\s*var\(--primary\);/g, '.forgot-psw { color: var(--gold);');

// Let's also check if input icons are affected
// .input-icon i { position: absolute; left: 15px; color: #aaa; } -> that's fine

// Wait, the input background color is var(--bg-color) but what about text color?
// .input-icon input ... { color: var(--text-dark); }
if (!content.includes('color: var(--text-dark);', content.indexOf('.input-icon input'))) {
  content = content.replace(/\.input-icon input, \.input-icon select \{([\s\S]*?)\}/, ".input-icon input, .input-icon select {$1 color: var(--text-dark); }");
}

fs.writeFileSync('src/assets/style.css', content, 'utf8');
console.log('Fixed text colors for Login page in style.css');
