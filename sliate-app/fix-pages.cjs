const fs = require('fs');

function replaceInline(file, replacements) {
  let content = fs.readFileSync(file, 'utf8');
  let newContent = content;
  replacements.forEach(rep => {
    newContent = newContent.replace(rep.find, rep.replace);
  });
  if (newContent !== content) {
    fs.writeFileSync(file, newContent, 'utf8');
    console.log(`Updated ${file}`);
  }
}

// Vacancies.jsx
replaceInline('src/pages/Vacancies.jsx', [
  { find: /backgroundColor:\s*'#f9f9f9'/g, replace: "backgroundColor: 'var(--bg-primary)'" },
  { find: /background:\s*'#e0f2fe'/g, replace: "background: 'var(--card-bg)'" },
  { find: /background:\s*'#001f4d'/g, replace: "background: 'var(--card-bg)'" }, // optional, but card-bg works for dark mode maybe? Let's leave 001f4d alone since it's dark blue already.
  { find: /backgroundColor:\s*'#ddd'/g, replace: "backgroundColor: 'var(--bg-primary)'" }
]);

// ApplicationForm.jsx
replaceInline('src/pages/ApplicationForm.jsx', [
  { find: /backgroundColor:\s*'#f0fdf4'/g, replace: "backgroundColor: 'var(--bg-primary)'" },
  { find: /backgroundColor:\s*'#ddd'/g, replace: "backgroundColor: 'var(--bg-primary)'" },
  { find: /background:\s*'#f8f9fa'/g, replace: "background: 'var(--bg-secondary)'" },
  { find: /background:\s*'#f5f5f5'/g, replace: "background: 'var(--bg-secondary)'" },
  { find: /background:\s*'#e3f2fd'/g, replace: "background: 'var(--bg-secondary)'" },
]);
