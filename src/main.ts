import "./styles.css";
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { initChrome } from "./chrome";
import { initEdges } from "./edges";
import { initMail } from "./mail";
import { initContact } from "./scenes/contact";
import { initKairo } from "./scenes/kairo";
import { initMemento } from "./scenes/memento";
import { initNodes } from "./scenes/nodes";
import { initSafeit } from "./scenes/safeit";
import { initSky } from "./scenes/sky";
import { initStack } from "./scenes/stack";
import { initTerrain } from "./scenes/terrain";
import { initSound } from "./sound";

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });
document.documentElement.classList.add("js");

await document.fonts.ready;
initEdges();
initStack();
initMemento();
initSky();
initKairo();
initTerrain();
initSafeit();
initNodes();
initContact();
initMail();
initSound();
const openHash = initChrome();

ScrollTrigger.refresh();
openHash();
