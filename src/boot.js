// First script on the page. Kept tiny so the rice starts falling while everything else downloads.
import '@fontsource-variable/syne/wght.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/gemunu-libre/sinhala-500.css';
import { packet } from './loader/packet.js';

packet.start();
import('./main').catch((e) => { console.error(e); packet.fail(); });
