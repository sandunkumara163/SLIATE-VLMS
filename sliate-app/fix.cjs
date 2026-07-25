const fs = require('fs');
const files = [
  'src/pages/AdminDash.jsx',
  'src/pages/ApplicationForm.jsx',
  'src/pages/HodDash.jsx',
  'src/pages/LecturerDash.jsx',
  'src/pages/RegistrarDash.jsx',
  'src/pages/Vacancies.jsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;
  
  // Replace remaining light mode specific hex colors
  content = content.replace(/#f8fafc/g, "var(--bg-primary)");
  content = content.replace(/color:\s*'#475569'/g, "color: 'var(--text-secondary)'");
  content = content.replace(/color:\s*'#64748b'/g, "color: 'var(--text-secondary)'");
  content = content.replace(/color:\s*'#334155'/g, "color: 'var(--text-primary)'");
  
  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
console.log('Done');
