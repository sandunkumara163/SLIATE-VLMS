const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      if (!file.includes('node_modules') && !file.includes('.git')) {
        results = results.concat(walk(file));
      }
    } else {
      if (file.endsWith('.js') && file !== 'fix-model.cjs') {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk(process.cwd());

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Replace requires
  content = content.replace(/require\(['"]\.\.\/models\/Lecturer['"]\)/g, "require('../models/User')");
  content = content.replace(/require\(['"]\.\/models\/Lecturer['"]\)/g, "require('./models/User')");
  content = content.replace(/require\(['"]models\/Lecturer['"]\)/g, "require('models/User')");

  // Replace in mongoose models where ref is 'Lecturer'
  content = content.replace(/ref:\s*['"]Lecturer['"]/g, "ref: 'User'");

  // Replace variable names (e.g. const Lecturer = require(...))
  // We'll leave `const Lecturer = require('../models/User')` as is for now if they use `Lecturer.find()`.
  // Wait, if we keep `const Lecturer = require('../models/User')`, the code `Lecturer.find()` still works!
  // It's just a variable name. But to be clean, let's also replace `const Lecturer =` with `const User =`,
  // and `Lecturer.` with `User.`.
  content = content.replace(/const Lecturer = require\(['"].*?models\/User['"]\);/g, "const User = require('../models/User');");
  content = content.replace(/Lecturer\./g, "User.");

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated references in ' + file);
  }
});
