const fs = require('fs');
const path = require('path');

const replacements = [
    { from: "@/layouts/MainLayout", to: "@/layouts/AppShell" },
    { from: "MainLayout", to: "AppShell" },
];

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        const fullPath = path.join(dir, f);
        if (fs.statSync(fullPath).isDirectory()) {
            if (!fullPath.includes('node_modules') && !fullPath.includes('.expo')) {
                walkDir(fullPath, callback);
            }
        } else if (f.endsWith('.ts') || f.endsWith('.tsx')) {
            callback(fullPath);
        }
    });
}

let totalChanges = 0;

walkDir('.', (filePath) => {
    // Skip the AppShell files themselves to avoid double-renaming if not careful, 
    // although the patterns are safe enough.
    if (filePath.includes('AppShell')) return;

    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    for (const { from, to } of replacements) {
        if (content.includes(from)) {
            // Be careful with "MainLayout" to not match inside longer strings if possible, 
            // but in this project it's likely safe.
            content = content.split(from).join(to);
            changed = true;
        }
    }

    if (changed) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Updated:', filePath);
        totalChanges++;
    }
});

console.log(`\nTotal files updated: ${totalChanges}`);
