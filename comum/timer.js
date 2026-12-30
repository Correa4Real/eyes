import { openEyes } from "./olhos.js";

const DAY = 86400, WAIT = 30000, SEEN = 7 * DAY;
const clock = document.querySelector(".clock");
const ends = Date.parse(clock.dataset.ends);
const mark = document.querySelector(".mark");
let shown = "";

async function reveal() {
	const card = mark.appendChild(new Image());
	const raw = new Uint8Array(await (await fetch(new URL("1.bin", import.meta.url))).arrayBuffer());
	card.src = URL.createObjectURL(new Blob([raw.map((byte) => byte ^ 21)], { type: "image/webp" }));
	await card.decode();
	card.getBoundingClientRect();
	card.className = "seen";
}

function tick() {
	const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
	const text = [Math.floor(left / DAY), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
		.map((part) => String(part).padStart(2, "0")).join(":");
	if (text !== shown) {
		shown = document.title = text;
		clock.innerHTML = text.split(":").map((part) => `<b>${[...part].map((digit) => `<span>${digit}</span>`).join("")}</b>`).join("<i>:</i>");
	}
	if (left <= SEEN && !mark.querySelector("img")) reveal();
	if (left > 0) setTimeout(tick, 1000 - Date.now() % 1000 + 5);
	else setTimeout(() => location.reload(), WAIT);
}

tick();

const eyes = openEyes(document.querySelector("canvas"));
if (eyes) {
	addEventListener("pointermove", (event) => { eyes.target = [event.clientX, event.clientY]; });
	document.addEventListener("pointerleave", () => { eyes.target = null; });
}
