/*
 * Cognigy Flow "Flight Itinerary Demo" — single Code node.
 * Conversationally collects: origin, destination, trip type (round/one-way),
 * departure date, return date (round trips only), and passenger count, then
 * emits an adapted lh_flight_itinerary plugin payload (dummy but plausible
 * data derived from the inputs). The webchat plugin shows a loading skeleton
 * before revealing the card, so it looks like a live backend lookup.
 *
 * State is kept in context.trip across turns (the flow re-runs from Start on
 * every user message). Paste this into the Code node in the Cognigy flow.
 *
 * Wrapped in an IIFE because the Code node executes at top level, where bare
 * `return` statements are illegal.
 */

(function () {
const raw = (input.text || "").trim();
const t = raw.toLowerCase();
const trip = context.trip || {};
const stage = trip.stage || "start";

// --- helpers -------------------------------------------------------------
const IATA = {
	zurich: "ZRH", "zürich": "ZRH", geneva: "GVA", basel: "BSL", frankfurt: "FRA",
	munich: "MUC", "münchen": "MUC", berlin: "BER", hamburg: "HAM", "new york": "JFK",
	newyork: "JFK", nyc: "JFK", london: "LHR", paris: "CDG", "los angeles": "LAX",
	chicago: "ORD", boston: "BOS", "san francisco": "SFO", miami: "MIA", madrid: "MAD",
	barcelona: "BCN", rome: "FCO", roma: "FCO", milan: "MXP", amsterdam: "AMS",
	vienna: "VIE", wien: "VIE", dubai: "DXB", singapore: "SIN", "hong kong": "HKG",
	tokyo: "HND", delhi: "DEL", mumbai: "BOM", toronto: "YYZ", dublin: "DUB",
	lisbon: "LIS", brussels: "BRU", copenhagen: "CPH", stockholm: "ARN", oslo: "OSL",
	athens: "ATH", istanbul: "IST", "sao paulo": "GRU", "são paulo": "GRU",
};

function iata(s) {
	if (!s) return "";
	const k = s.trim().toLowerCase();
	if (IATA[k]) return IATA[k];
	const m = s.trim().match(/^([A-Za-z]{3})$/);
	if (m) return m[1].toUpperCase();
	return s.trim().slice(0, 3).toUpperCase();
}
function title(s) {
	return s ? s.trim().replace(/\b\w/g, (c) => c.toUpperCase()) : "";
}
function save(patch) {
	// mutate-and-accumulate so multiple save() calls within one turn compose
	// (avoids overwriting earlier patches with a stale snapshot)
	Object.assign(trip, patch);
	actions.addToContext("trip", trip, "simple");
	return trip;
}
function ask(msg, replies) {
	if (replies && replies.length) {
		api.say(msg, {
			_cognigy: {
				_webchat: {
					message: {
						text: msg,
						quick_replies: replies.map((r) => ({ content_type: "text", title: r.t, payload: r.p || r.t })),
					},
				},
			},
		});
	} else {
		api.output(msg, {});
	}
}

function pad(n) { return (n < 10 ? "0" : "") + n; }
function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function addMin(hh, mm, mins) {
	let total = hh * 60 + mm + mins;
	const ov = Math.floor(total / (24 * 60));
	total = total % (24 * 60);
	return { h: Math.floor(total / 60), m: total % 60, ov: ov };
}
function money(per) {
	const parts = per.toFixed(2).split(".");
	parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	return parts.join(".");
}

function buildCard(c) {
	const o = c.origin, d = c.dest;
	const aircrafts = ["Airbus A320neo", "Airbus A350-900", "Boeing 747-8", "Airbus A380", "Boeing 787-9", "Airbus A321neo"];

	const depH = rnd(6, 13), depM = [0, 5, 10, 15, 20, 25, 30, 40, 45, 55][rnd(0, 9)];
	const durMin = rnd(95, 11 * 60);
	const arr = addMin(depH, depM, durMin);
	const longHaul = durMin > 5 * 60;

	const outbound = {
		flightNumber: "LH " + rnd(400, 999), origin: o, originTerminal: String(rnd(1, 2)),
		destination: d, destinationTerminal: String(rnd(1, 5)),
		departureTime: pad(depH) + ":" + pad(depM), arrivalTime: pad(arr.h) + ":" + pad(arr.m),
		overnights: arr.ov, duration: Math.floor(durMin / 60) + "h " + pad(durMin % 60) + "m",
		stops: Math.random() < 0.72 ? 0 : 1, aircraft: aircrafts[rnd(0, aircrafts.length - 1)], airline: "Lufthansa",
	};

	let inbound = null;
	if (!c.oneWay) {
		const rdepH = rnd(9, 18), rdepM = [0, 5, 15, 20, 30, 45, 55][rnd(0, 6)];
		const rdur = Math.max(80, durMin + rnd(-25, 35));
		const rarr = addMin(rdepH, rdepM, rdur);
		inbound = {
			flightNumber: "LH " + rnd(400, 999), origin: d, originTerminal: String(rnd(1, 5)),
			destination: o, destinationTerminal: String(rnd(1, 2)),
			departureTime: pad(rdepH) + ":" + pad(rdepM), arrivalTime: pad(rarr.h) + ":" + pad(rarr.m),
			overnights: rarr.ov, duration: Math.floor(rdur / 60) + "h " + pad(rdur % 60) + "m",
			stops: Math.random() < 0.72 ? 0 : 1, aircraft: aircrafts[rnd(0, aircrafts.length - 1)], airline: "Lufthansa",
		};
	}

	const base = longHaul ? rnd(620, 1200) : rnd(120, 420);
	const fares = [
		{ id: "economy", label: "Economy", available: true, currency: "CHF", price: money(base) },
		{ id: "premium_economy", label: "Premium Economy", available: Math.random() < 0.85, currency: "CHF", price: money(Math.round(base * 1.7)) },
		{ id: "business", label: "Business", available: true, currency: "CHF", price: money(Math.round(base * 4.2)) },
		{ id: "first", label: "First", available: longHaul && Math.random() < 0.6, currency: "CHF", price: money(Math.round(base * 8.5)) },
	];

	const dateTok = (String(c.departDate || "").replace(/\D/g, "").slice(0, 8)) || "00000000";
	const combinationId = "LH-" + o + "-" + d + "-" + dateTok + "-" + rnd(1000, 9999);

	return { _plugin: { type: "lh_flight_itinerary", combinationId, passengers: c.passengers || 1, outbound, inbound, fares } };
}

// --- conversation state machine -----------------------------------------
if (stage === "start") {
	save({ stage: "origin" });
	api.output("Hi, I'm your AI Flight Agent. I'll find the best fares for you.", {});
	ask("Which city are you departing from?");
	return;
}

if (stage === "origin") {
	if (!raw) { ask("Which city are you departing from?"); return; }
	save({ stage: "destination", originCity: title(raw), origin: iata(raw) });
	ask("Great. And where would you like to fly to?");
	return;
}

if (stage === "destination") {
	if (!raw) { ask("Where would you like to fly to?"); return; }
	save({ stage: "tripType", destCity: title(raw), dest: iata(raw) });
	ask("Is this a round trip or one-way?", [{ t: "Round trip", p: "round" }, { t: "One-way", p: "oneway" }]);
	return;
}

if (stage === "tripType") {
	const oneway = /one\s*-?\s*way|oneway|single/.test(t);
	save({ stage: "departDate", oneWay: oneway });
	ask("When would you like to depart? (e.g. 12 June 2026)");
	return;
}

if (stage === "departDate") {
	if (!raw) { ask("When would you like to depart? (e.g. 12 June 2026)"); return; }
	const nt = save({ departDate: raw });
	if (nt.oneWay) {
		save({ stage: "passengers" });
		ask("How many passengers?", [{ t: "1" }, { t: "2" }, { t: "3" }, { t: "4" }]);
	} else {
		save({ stage: "returnDate" });
		ask("And when would you like to return?");
	}
	return;
}

if (stage === "returnDate") {
	if (!raw) { ask("When would you like to return?"); return; }
	save({ stage: "passengers", returnDate: raw });
	ask("How many passengers?", [{ t: "1" }, { t: "2" }, { t: "3" }, { t: "4" }]);
	return;
}

if (stage === "passengers") {
	const n = parseInt((raw.match(/\d+/) || ["1"])[0], 10) || 1;
	const cur = save({ stage: "done", passengers: Math.min(Math.max(n, 1), 9) });
	const tt = cur.oneWay ? "one-way" : "round trip";
	const summary =
		"Got it — " + tt + " from " + (cur.originCity || cur.origin) + " (" + cur.origin + ") to " +
		(cur.destCity || cur.dest) + " (" + cur.dest + "), departing " + cur.departDate +
		(cur.oneWay ? "" : ", returning " + cur.returnDate) + ", for " + cur.passengers +
		" passenger" + (cur.passengers > 1 ? "s" : "") + ".";
	api.output(summary, {});
	api.output("Here are the best options I found:", buildCard(cur));
	return;
}

// stage === "done"
if (/flight_itinerary_selected|"type"\s*:/.test(raw)) {
	api.output("Great choice! I've opened the Lufthansa booking page in a new tab. Want to search for another trip?", {});
	return;
}
if (/again|\bnew\b|restart|reset|another|search/.test(t)) {
	actions.addToContext("trip", { stage: "origin" }, "simple");
	ask("Sure — which city are you departing from?");
	return;
}
api.output('I can start a new search anytime — just say "search again" or tell me a new departure city.', {});
return;
})();
