import * as fs from 'fs';
import * as path from 'path';

export function loadSketchRoutes() {
  const sketchesDir = path.join(process.cwd(), 'src/sketches');
  const sketches: { [route: string]: string } = {};

  scanDirectory(sketchesDir);

  return sketches;

  function scanDirectory(dir: string) {
    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (const item of items) {
      if (item.isDirectory()) {
        const fullPath = path.join(dir, item.name);
        const relativePath = path.relative(sketchesDir, fullPath);
        scanDirectory(fullPath);

        const jsFile = path.join(fullPath, `${item.name}.js`);
        const tsFile = path.join(fullPath, `${item.name}.ts`);

        if (fs.existsSync(tsFile)) sketches[relativePath] = tsFile;
        else if (fs.existsSync(jsFile)) sketches[relativePath] = jsFile;
      }
    }
  }
}
