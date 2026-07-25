const fs = require('fs');
let content = fs.readFileSync('src/assets/style.css', 'utf8');

// 1. Move [data-theme='dark'] after :root
const darkThemeMatch = content.match(/\[data-theme='dark'\]\s*\{[\s\S]*?\}/);
if (darkThemeMatch) {
  content = content.replace(darkThemeMatch[0], ''); // remove from current location
  // Find the end of :root { ... }
  const rootMatch = content.match(/:root\s*\{[\s\S]*?\}/);
  if (rootMatch) {
    content = content.replace(rootMatch[0], rootMatch[0] + '\n\n' + darkThemeMatch[0].replace("[data-theme='dark']", ":root[data-theme='dark']"));
  }
}

// 2. Fix login-wrapper background
content = content.replace(/background:\s*linear-gradient\(135deg,\s*#f4f7f6\s*0%,\s*#e0e5ec\s*100%\);/, "background: var(--bg-color);");

// 3. Fix input background in login
// .input-icon input, .input-icon select { ... background-color: #f8fafc; }
content = content.replace(/background-color:\s*#f8fafc;/g, "background-color: var(--bg-color);");

fs.writeFileSync('src/assets/style.css', content, 'utf8');
console.log('Fixed style.css for dark mode specificity and login backgrounds.');
