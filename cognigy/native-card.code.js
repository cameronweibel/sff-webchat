/*
 * Code node for the native "AI Flight Agent (Native)" flow.
 * The preceding Question nodes stored answers in context.origin,
 * context.destination, context.departDate, context.returnDate and
 * context.passengers. This node turns them into an adapted (dummy) flight
 * itinerary payload for the lh_flight_itinerary webchat plugin.
 *
 * One-way is detected from the return answer ("one-way" / "none" / etc.).
 * Wrapped in an IIFE (the Code node runs at top level; bare return is illegal).
 */
(function () {
	function pad(n) { return (n < 10 ? "0" : "") + n; }
	function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
	function addMin(h, m, mins) { var t = h * 60 + m + mins; var ov = Math.floor(t / 1440); t = t % 1440; return { h: Math.floor(t / 60), m: t % 60, ov: ov }; }
	function money(p) { var parts = p.toFixed(2).split("."); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); return parts.join("."); }
	function title(s) { return s ? String(s).trim().replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : ""; }
	function iata(s) {
		var I = { zurich: "ZRH", "zürich": "ZRH", geneva: "GVA", basel: "BSL", frankfurt: "FRA", munich: "MUC", berlin: "BER", hamburg: "HAM", "new york": "JFK", newyork: "JFK", nyc: "JFK", london: "LHR", paris: "CDG", "los angeles": "LAX", chicago: "ORD", boston: "BOS", "san francisco": "SFO", miami: "MIA", madrid: "MAD", barcelona: "BCN", rome: "FCO", milan: "MXP", amsterdam: "AMS", vienna: "VIE", dubai: "DXB", singapore: "SIN", "hong kong": "HKG", tokyo: "HND", delhi: "DEL", mumbai: "BOM", toronto: "YYZ", dublin: "DUB", lisbon: "LIS", brussels: "BRU" };
		if (!s) return "";
		var k = String(s).trim().toLowerCase();
		if (I[k]) return I[k];
		var m = String(s).trim().match(/^([A-Za-z]{3})$/);
		if (m) return m[1].toUpperCase();
		return String(s).trim().slice(0, 3).toUpperCase();
	}

	var c = context;
	var oCity = title(c.origin), dCity = title(c.destination);
	var o = iata(c.origin), d = iata(c.destination);
	var pax = parseInt((String(c.passengers || "1").match(/\d+/) || ["1"])[0], 10) || 1;
	pax = Math.min(Math.max(pax, 1), 9);
	var oneWay = /one[\s-]?way|no return|none|single/i.test(String(c.returnDate || ""));

	var aircrafts = ["Airbus A320neo", "Airbus A350-900", "Boeing 747-8", "Airbus A380", "Boeing 787-9", "Airbus A321neo"];
	var depH = rnd(6, 13), depM = [0, 5, 10, 15, 20, 30, 40, 45, 55][rnd(0, 8)];
	var durMin = rnd(95, 660);
	var arr = addMin(depH, depM, durMin);
	var longHaul = durMin > 300;

	var outbound = { flightNumber: "LH " + rnd(400, 999), origin: o, originTerminal: String(rnd(1, 2)), destination: d, destinationTerminal: String(rnd(1, 5)), departureTime: pad(depH) + ":" + pad(depM), arrivalTime: pad(arr.h) + ":" + pad(arr.m), overnights: arr.ov, duration: Math.floor(durMin / 60) + "h " + pad(durMin % 60) + "m", stops: Math.random() < 0.72 ? 0 : 1, aircraft: aircrafts[rnd(0, 5)], airline: "Lufthansa" };
	var inbound = null;
	if (!oneWay) {
		var rh = rnd(9, 18), rm = [0, 5, 15, 30, 45, 55][rnd(0, 5)];
		var rdur = Math.max(80, durMin + rnd(-25, 35));
		var rarr = addMin(rh, rm, rdur);
		inbound = { flightNumber: "LH " + rnd(400, 999), origin: d, originTerminal: String(rnd(1, 5)), destination: o, destinationTerminal: String(rnd(1, 2)), departureTime: pad(rh) + ":" + pad(rm), arrivalTime: pad(rarr.h) + ":" + pad(rarr.m), overnights: rarr.ov, duration: Math.floor(rdur / 60) + "h " + pad(rdur % 60) + "m", stops: Math.random() < 0.72 ? 0 : 1, aircraft: aircrafts[rnd(0, 5)], airline: "Lufthansa" };
	}
	var base = longHaul ? rnd(620, 1200) : rnd(120, 420);
	var fares = [
		{ id: "economy", label: "Economy", available: true, currency: "CHF", price: money(base) },
		{ id: "premium_economy", label: "Premium Economy", available: Math.random() < 0.85, currency: "CHF", price: money(Math.round(base * 1.7)) },
		{ id: "business", label: "Business", available: true, currency: "CHF", price: money(Math.round(base * 4.2)) },
		{ id: "first", label: "First", available: longHaul && Math.random() < 0.6, currency: "CHF", price: money(Math.round(base * 8.5)) },
	];
	var dateTok = (String(c.departDate || "").replace(/\D/g, "").slice(0, 8)) || "00000000";
	var combinationId = "LH-" + o + "-" + d + "-" + dateTok + "-" + rnd(1000, 9999);

	var tt = oneWay ? "one-way" : "round trip";
	api.output("Got it — " + tt + " from " + (oCity || o) + " (" + o + ") to " + (dCity || d) + " (" + d + "), departing " + c.departDate + (oneWay ? "" : ", returning " + c.returnDate) + ", for " + pax + " passenger" + (pax > 1 ? "s" : "") + ".", {});
	api.output("Here are the best options I found:", { _plugin: { type: "lh_flight_itinerary", combinationId: combinationId, passengers: pax, outbound: outbound, inbound: inbound, fares: fares } });
})();
