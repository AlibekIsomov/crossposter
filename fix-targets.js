const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'api', 'posts', 'index.ts');
let content = fs.readFileSync(filePath, 'utf8');

const updated = content.replace(/\(raw as PostTarget\[\]\)/g, '(str as unknown as PostTarget[])');

if (content !== updated) {
    fs.writeFileSync(filePath, updated, 'utf8');
    console.log('Replacement Successful.');
} else {
    console.log('No matches found to replace.');
}
