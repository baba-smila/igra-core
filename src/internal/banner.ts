import figlet from 'figlet';
import { IGRA_ASSETS } from '../const.js';

const font = 'Big';
const hrWidth = 45;

export async function banner(browser = false) {
  return new Promise<void>((resolve) => {
    if (browser) {
      figlet.defaults({ fontPath: `/${IGRA_ASSETS}/figlet` });
      figlet.preloadFonts([font], () => {
        print(true);
        resolve();
      });
    } else {
      print(false);
      resolve();
    }
  });
}

function print(browser: boolean) {
  console.log();
  console.log();
  console.log(
    (browser ? '-'.repeat(hrWidth) + '\n' : '') +
      figlet
        .textSync('I G R A', {
          font,
          horizontalLayout: 'full',
          width: 120,
        })
        .replace(/(^[ \t]*\n)/gm, '') +
      (browser ? '\n' + '-'.repeat(hrWidth) : ''),
  );
}
