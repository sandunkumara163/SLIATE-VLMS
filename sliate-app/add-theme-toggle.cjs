const fs = require('fs');

function addThemeToggle(file) {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Check if ThemeToggle is already imported
  if (!content.includes('ThemeToggle')) {
    // Add import statement
    content = content.replace(/(import React.*?;)/, "$1\nimport ThemeToggle from '../components/ThemeToggle';");
    if (content === original) { // if import React not found
      content = "import ThemeToggle from '../components/ThemeToggle';\n" + content;
    }
  }

  // Find the place to inject ThemeToggle
  // Typically next to the Login Portal button or inside nav-btn-container
  const navBtnContainerRegex = /<div className="nav-btn-container">([\s\S]*?)<\/div>/;
  if (navBtnContainerRegex.test(content) && !content.includes('<ThemeToggle')) {
    content = content.replace(navBtnContainerRegex, '<div className="nav-btn-container">$1\n            <ThemeToggle />\n          </div>');
  } else if (!content.includes('<ThemeToggle') && content.includes('<nav')) {
    // fallback if no nav-btn-container
    content = content.replace(/(<\/nav>)/, "  <div style={{position:'absolute', right:'20px', top:'20px'}}><ThemeToggle /></div>\n$1");
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Added ThemeToggle to ${file}`);
  } else {
    console.log(`No changes made to ${file}`);
  }
}

addThemeToggle('src/pages/Login.jsx');
addThemeToggle('src/pages/Vacancies.jsx');
addThemeToggle('src/pages/ApplicationForm.jsx');
addThemeToggle('src/pages/Home.jsx');
