const VERTEX = `#version 300 es
in vec2 at; out vec2 way; uniform vec2 center, reach;
void main() { way = at; gl_Position = vec4(center + at * reach, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp int;
in vec2 way; out vec4 painted;
uniform float outward, blink, grain, lid_follow, glow, time; uniform mat3 gaze;
const vec3 tint = vec3(1.0, 0.147, 0.007);
const float half_width = 0.92, upper_height = 0.50, lower_height = 0.31, iris_radius = 0.43;
const float upper_lid = 0.82, lower_lid = 0.75, slant = 0.20, smile = 0.0, pupil = 0.0, dot_pupil = 0.0, white = 0.0, vitality = 0.0, pupil_fire = 0.0;
float ease(float from, float to, float x) { x = clamp((x - from) / (to - from), 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
float ember_hash(vec2 p) {
	uvec2 at = uvec2(ivec2(round(p)) + ivec2(32768));
	uint mixed = at.x * 1597334677u ^ at.y * 3812015801u;
	mixed = (mixed ^ (mixed >> 15u)) * 2246822519u;
	mixed = (mixed ^ (mixed >> 13u)) * 3266489917u;
	return float((mixed ^ (mixed >> 16u)) & 65535u) / 65535.0;
}
float ember_noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 local = fract(p);
	local = local * local * (3.0 - 2.0 * local);
	return mix(
		mix(ember_hash(cell), ember_hash(cell + vec2(1.0, 0.0)), local.x),
		mix(ember_hash(cell + vec2(0.0, 1.0)), ember_hash(cell + vec2(1.0, 1.0)), local.x), local.y);
}
float ember_smoke(vec2 p) {
	return ember_noise(p) * 0.55 + ember_noise(p * 2.1 + 5.0) * 0.30 + ember_noise(p * 4.3 + 9.0) * 0.15;
}
vec3 hell_scene(vec2 p) {
	p *= 1.0 + 0.30 * dot(p, p);
	float smoke = ember_smoke(p * vec2(2.2, 3.4) + vec2(time * 0.06, -time * 0.16));
	vec3 color = mix(vec3(0.42, 0.045, 0.004), vec3(0.030, 0.001, 0.001), ease(-0.10, 0.70, p.y + (smoke - 0.5) * 0.7));
	color *= mix(0.45, 1.5, smoke);
	float ridge = -0.02 + 0.55 * pow(ember_noise(vec2(p.x * 3.4 + 7.0, 1.0)), 2.0) + 0.10 * ember_noise(vec2(p.x * 11.0, 4.0));
	color = mix(vec3(0.008, 0.0005, 0.0005), color, ease(-0.02, 0.03, p.y - ridge));
	float lift = clamp((p.y + 0.85) / 1.05, 0.0, 1.5);
	vec2 rise = vec2(p.x * 4.2 + (ember_noise(vec2(p.x * 3.0, p.y * 3.0 - time * 0.8)) - 0.5) * 1.4, p.y * 1.5 - time * 0.9);
	float lick = 1.0 - abs(ember_smoke(rise) - 0.5) * 3.2;
	float body = ember_smoke(rise * vec2(0.8, 1.0) + 20.0);
	float heat = clamp(lick * 0.75 + body * 0.75 - lift * 1.15, 0.0, 1.0);
	vec3 flame = mix(vec3(0.14, 0.003, 0.001), vec3(0.62, 0.070, 0.005), ease(0.05, 0.45, heat));
	flame = mix(flame, vec3(0.95, 0.40, 0.070), ease(0.45, 0.95, heat));
	color = mix(color, flame, ease(0.02, 0.20, heat));
	return color;
}
float hell_vein(vec2 spot, vec2 grid, float seed, float wide) {
	vec2 bent = spot + (vec2(ember_noise(spot * 5.0 + seed), ember_noise(spot * 5.0 + seed + 9.0)) - 0.5) * 0.26;
	bent += (vec2(ember_noise(spot * 15.0 + seed), ember_noise(spot * 15.0 + seed + 5.0)) - 0.5) * 0.06;
	return ease(wide, wide * 0.15, abs(ember_noise(bent * grid + seed) - 0.5));
}
float hell_veins(vec2 spot, float from_iris) {
	float outer = ease(0.40, 0.95, from_iris);
	float lines = hell_vein(spot, vec2(2.4, 7.5), 3.0, mix(0.034, 0.062, outer));
	lines = max(lines, hell_vein(spot, vec2(3.0, 11.0), 17.0, mix(0.040, 0.075, outer)) * 0.85);
	lines = max(lines, hell_vein(spot, vec2(6.0, 17.0), 41.0, mix(0.045, 0.085, outer)) * 0.60);
	return lines * mix(0.80, 1.0, outer) * (0.85 + 0.15 * sin(time * 2.2 - from_iris * 6.0));
}
float hash(vec2 p) {
	p = fract(p * vec2(123.34, 345.45));
	p += dot(p, p + 34.345);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 local = fract(p);
	local = local * local * (3.0 - 2.0 * local);
	return mix(
		mix(hash(cell), hash(cell + vec2(1.0, 0.0)), local.x),
		mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), local.x), local.y);
}
vec2 lids(float x) {
	float span = clamp(1.0 - x * x / (half_width * half_width), 0.0, 1.0);
	float peak = pow(span, 0.72) * (1.0 - 0.16 * x / half_width);
	float high = peak * upper_height * upper_lid + lid_follow * 0.55 * span;
	float low = -pow(span, 0.9) * lower_height * lower_lid + min(lid_follow, 0.0) * 0.40 * span;
	low = mix(low, pow(span, 1.15) * upper_height * upper_lid * 0.30, smile);
	high = max(high, low + 0.10 * span);
	float meet = mix(low, high, 0.18);
	return vec2(max(mix(high, meet, blink), low), mix(low, meet, blink));
}
vec3 iris_color(vec2 from_iris) {
	float radius = length(from_iris) / iris_radius;
	float angle = atan(from_iris.y, from_iris.x);
	float fibres = noise(vec2(angle * 7.0, radius * 2.0)) * 0.6 + noise(vec2(angle * 17.0, radius * 4.0)) * 0.4;
	vec3 hot = mix(tint, vec3(1.0, 0.95, 0.82), 0.20);
	vec3 color = mix(hot, tint * 0.42, ease(0.2, 0.95, radius));
	color *= mix(0.55, 1.35, fibres) * ease(1.0, 0.72, radius);
	vec2 slit = vec2(mix(0.060, 0.260, pupil), mix(0.36, 0.30, pupil));
	slit = mix(slit, vec2(mix(0.34, 0.60, pupil) * iris_radius), dot_pupil);
	return color * ease(0.82, 1.12, length(from_iris / slit));
}
vec3 sclera_color(vec2 spot, float from_iris) {
	float edge = abs(spot.x) / half_width;
	float branch = abs(noise(vec2(spot.x * 4.0 + 4.0, spot.y * 11.0 + noise(spot * 6.0) * 2.0)) - 0.5);
	float blood = ease(0.09, 0.0, branch) * ease(0.25, 0.9, edge);
	vec3 base = mix(vec3(0.050, 0.030, 0.019), vec3(0.120, 0.092, 0.080), vitality);
	base = mix(base, vec3(0.46, 0.40, 0.33), white);
	base = mix(base, vec3(0.20, 0.010, 0.006), blood * mix(0.9, 0.45, vitality));
	base += tint * 0.13 * ease(0.85, 0.35, from_iris);
	return base * mix(1.0, 0.25, ease(0.4, 1.0, edge));
}
vec3 hell_color(vec2 from_iris, vec2 spot) {
	float radius = length(from_iris);
	vec2 seen = from_iris / iris_radius;
	vec3 flesh = mix(sclera_color(spot, radius) * 0.26, vec3(0.46, 0.006, 0.003), hell_veins(spot, radius));
	flesh += vec3(0.066, 0.0022, 0.0006) * ease(0.62, 0.42, radius);
	vec2 slit = vec2(mix(0.060, 0.260, pupil), mix(0.36, 0.30, pupil));
	float hole = ease(1.10, 0.86, length(from_iris / slit));
	vec3 iris = iris_color(from_iris) * mix(0.95, 1.4, vitality) * glow * vec3(0.50, 0.30, 0.22);
	iris *= mix(1.0, 0.45, ease(0.3, -0.5, seen.y));
	iris += hell_scene(seen) * mix(0.95, pupil_fire * 1.10, hole);
	return mix(flesh, iris, ease(iris_radius * 1.02, iris_radius * 0.94, radius));
}
void main() {
	float room = 1.0 - dot(way, way);
	if (room <= 0.0) discard;
	vec3 ball = vec3(way, sqrt(room));
	vec2 spot = vec2(ball.x * outward, ball.y); spot.y -= spot.x * slant;
	vec2 edges = lids(spot.x);
	float inside = ease(0.0, grain, edges.x - spot.y) * ease(0.0, grain, spot.y - edges.y) * step(abs(spot.x), half_width);
	if (inside <= 0.0) discard;
	vec3 aimed = ball * gaze;
	vec3 eye = hell_color(aimed.z > 0.0 ? aimed.xy : vec2(1.0), spot) * mix(0.25, 1.0, ease(0.0, 0.26, edges.x - spot.y));
	eye += vec3(1.0, 0.93, 0.80) * ease(0.050, 0.020, length(ball.xy - vec2(-0.20, 0.17))) * 0.16;
	float strength = max(max(eye.r, eye.g), max(eye.b, 0.001));
	eye = eye * (1.0 - exp(-strength * 1.35)) / strength;
	painted = vec4(pow(eye, vec3(1.0 / 2.2)) * inside, inside);
}`;
const APART = 3.75 / 2.25;
const LIMIT = [34, 24];
const still = matchMedia("(prefers-reduced-motion: reduce)");

export function openEyes(canvas) {
	const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
	if (!gl) return null;
	const program = gl.createProgram();
	for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
		const shader = gl.createShader(kind);
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	const at = gl.getAttribLocation(program, "at");
	gl.enableVertexAttribArray(at);
	gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
	const slot = Object.fromEntries(["center", "reach", "outward", "blink", "grain", "lid_follow", "glow", "time", "gaze"].map((name) => [name, gl.getUniformLocation(program, name)]));
	const looks = [[0, 0], [0, 0]];
	const eyes = { target: null, glow: 1.5 };
	let last = 0, blinkAt = 3.5, opening = 0;

	function blinking(now) {
		const part = (now - blinkAt) / 0.18;
		if (part > 1) blinkAt = now + 5 + Math.random() * 5;
		return part <= 0 || part >= 1 ? 0 : part < 0.35 ? part / 0.35 : part < 0.5 ? 1 : (1 - part) / 0.5;
	}

	function draw(stamp) {
		requestAnimationFrame(draw);
		const now = stamp / 1000, delta = Math.min(now - last, 0.1);
		last = now;
		const box = canvas.getBoundingClientRect();
		if (box.bottom < 0 || document.hidden) return;
		const dense = Math.min(devicePixelRatio, 2), wide = Math.round(box.width * dense), high = Math.round(box.height * dense);
		if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
		gl.viewport(0, 0, wide, high);
		gl.clear(gl.COLOR_BUFFER_BIT);
		opening = Math.min(opening + delta / 0.9, 1);
		const closed = Math.max(still.matches ? 0 : blinking(now), 1 - opening * opening * (3 - 2 * opening));
		const radius = box.width / 2 / (APART + 1);
		for (const side of [0, 1]) {
			const outward = side * 2 - 1;
			const center = [box.left + box.width / 2 + outward * APART * radius, box.top + box.height / 2];
			const aim = eyes.target ?? [box.left + box.width / 2, center[1]];
			const wanted = [aim[0] - center[0], center[1] - aim[1]].map((far, axis) =>
				Math.max(-LIMIT[axis], Math.min(LIMIT[axis], Math.atan2(far, 520) * 180 / Math.PI)));
			const pull = 1 - Math.exp(-14 * delta);
			for (const axis of [0, 1]) looks[side][axis] += (wanted[axis] - looks[side][axis]) * pull;
			const yaw = looks[side][0] * Math.PI / 180, pitch = -looks[side][1] * Math.PI / 180;
			const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
			gl.uniformMatrix3fv(slot.gaze, false, [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]);
			gl.uniform2f(slot.center, outward * APART / (APART + 1), 0);
			gl.uniform2f(slot.reach, radius * 2 / box.width, radius * 2 / box.height);
			gl.uniform1f(slot.outward, outward);
			gl.uniform1f(slot.blink, closed);
			gl.uniform1f(slot.grain, Math.max(1.5 / (radius * dense), 0.02));
			gl.uniform1f(slot.lid_follow, Math.sin(looks[side][1] * Math.PI / 180) * 0.9);
			gl.uniform1f(slot.glow, eyes.glow);
			gl.uniform1f(slot.time, still.matches ? 0 : now % 600);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
	}
	requestAnimationFrame(draw);
	return eyes;
}
