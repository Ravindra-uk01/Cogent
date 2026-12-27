// Words shown next to the spinner while the model is working.
const VERBS = `
Thinking Pondering Cogitating Cerebrating Contemplating Considering Deliberating Mulling Musing
Ruminating Ideating Imagining Inferring Philosophising Puzzling Deciphering

Baking Brewing Blanching Caramelizing Cooking Drizzling Fermenting Flambéing Garnishing Julienning
Kneading Marinating Percolating Sautéing Seasoning Simmering Stewing Whisking Zesting

Architecting Composing Computing Concocting Crafting Creating Crunching Forging Generating Hashing
Orchestrating Processing Synthesizing Tinkering Working

Cascading Crystallizing Germinating Hatching Incubating Ionizing Nucleating Orbiting Osmosing
Photosynthesizing Pollinating Sprouting Sublimating Transmuting

Frolicking Gallivanting Galloping Meandering Moonwalking Moseying Scampering Scurrying Shimmying
Skedaddling Slithering Waddling Wandering Zigzagging

Beboppin' Boondoggling Canoodling Clauding Combobulating Discombobulating Recombobulating
Dilly-dallying Finagling Flibbertigibbeting Honking Lollygagging Noodling Prestidigitating
Razzmatazzing Reticulating Schlepping Shenaniganing Smooshing Spelunking Tomfoolering Vibing
Whatchamacalliting Wibbling
`
	.trim()
	.split(/\s+/);

// A random word, never the same one twice in a row.
export function pickVerb(previous = ""): string {
	const choices = VERBS.filter((verb) => verb !== previous);
	return choices[Math.floor(Math.random() * choices.length)] ?? "Thinking";
}
