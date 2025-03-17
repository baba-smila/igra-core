import figlet from 'figlet';
import { IGRA_ASSETS } from '../const.js';

const font = 'Big';
const hrWidth = 45;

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
  console.log();
  console.log();
  console.log(
    (lining ? '-'.repeat(hrWidth) + '\n' : '') +
      figlet
        .textSync('I G R A', {
          font,
          horizontalLayout: 'full',
          width: 120,
        })
        .replace(/(^[ \t]*\n)/gm, '') +
      (lining ? '\n' + '-'.repeat(hrWidth) : ''),
  );
}
