import figlet, { FontName } from 'figlet';
import { IGRA_ASSETS } from '../const.js';

let title = 'IGRA';
const spaceTitle = false; // If true, adds space between letters
const font: FontName = 'Small';
const hrWidth = 45;

title = spaceTitle ? title.split('').join(' ') : title;

export async function banner(browser = false) {
  return new Promise<void>((resolve) => {
    if (browser) {
      figlet.defaults({ fontPath: `/${IGRA_ASSETS}/figlet` });
      figlet.preloadFonts([font], () => {
        print(false);
        resolve();
      });
    } else {
      print(false);
      resolve();
    }
  });
}

function print(lining: boolean) {
  // console.log();
  // console.log();
  console.log(
    (lining ? '-'.repeat(hrWidth) + '\n' : '') +
      figlet
        .textSync(title, {
          font,
          horizontalLayout: 'full',
          width: 120,
        })
        .replace(/(^[ \t]*\n)/gm, '') +
      (lining ? '\n' + '-'.repeat(hrWidth) : ''),
  );
}
