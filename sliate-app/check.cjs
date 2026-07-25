const fs = require('fs');
['src/pages/Login.jsx', 'src/pages/Vacancies.jsx', 'src/pages/ApplicationForm.jsx'].forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  console.log(`\n--- ${file} ---`);
  content.split('\n').forEach((line, index) => {
    if (line.includes('background') || line.includes('color:') || line.includes('#e2e8f0') || line.includes('#f1f5f9')) {
      console.log(`${index + 1}: ${line.trim()}`);
    }
  });
});
