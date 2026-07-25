const fs = require('fs');

function replaceColors(file) {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  content = content.replace(/color:\s*'#004080'/g, "color: 'var(--text-primary)'");
  content = content.replace(/color:\s*'#0369a1'/g, "color: 'var(--accent-blue)'");
  content = content.replace(/color:\s*'#0c4a6e'/g, "color: 'var(--text-primary)'");
  content = content.replace(/color:\s*'#0284c7'/g, "color: 'var(--accent-blue)'");
  content = content.replace(/color:\s*'#0f172a'/g, "color: 'var(--text-primary)'");
  content = content.replace(/color:\s*'#111827'/g, "color: 'var(--text-primary)'"); // for app form
  content = content.replace(/color:\s*'#166534'/g, "color: 'var(--accent-green)'"); // for app form

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated colors in ${file}`);
  }
}

replaceColors('src/pages/Vacancies.jsx');
replaceColors('src/pages/ApplicationForm.jsx');
