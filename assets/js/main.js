/* ==========================================================================
   SFF · AI Flight Agent — Cognigy Webchat v3 embed
   Loads the Lufthansa flight-itinerary plugin, then mounts the webchat in
   centered (embedded) mode pointed at the trial endpoint. A few settings are
   overridden locally to match the Figma design without changing the shared
   Cognigy endpoint config.
   ========================================================================== */

(function () {
	"use strict";

	// Cognigy trial "MCP Test" project, "Flight Itinerary Demo" Webchat v3 endpoint.
	// This URL token is the public webchat endpoint and is safe to ship client-side.
	var ENDPOINT_URL =
		"https://endpoint-trial.cognigy.ai/c640db2a6db946cb3c8ac65febb85b719d99c3329af328e3b367feddb90774e6";

	// Custom message plugin that renders the rich flight itinerary cards.
	// (Also configured as a pluginUrl on the endpoint; loaded here explicitly so
	// it is registered before initWebchat runs.)
	var PLUGIN_URLS = [
		"https://cweibel.com/static/cognigy/lh-flight-itinerary-plugin.bundle.js?v=5",
	];

	var options = {
		channel: "admin-webchat",
		settings: {
			embeddingConfiguration: {
				useSessionStorage: true,
				awaitEndpointConfig: true,
			},
			behavior: {
				focusInputAfterPostback: true,
			},
			widgetSettings: {
				enableFocusTrap: true,
			},
			unreadMessages: {
				enableIndicator: true,
				enableSound: false,
				enablePreview: true,
			},
			// --- Figma-matching overrides (local only) ---
			// Skip the v3 home screen and open straight into the conversation,
			// as in the Figma frames.
			homeScreen: {
				enabled: false,
			},
			layout: {
				title: "AI Flight Agent",
				watermark: "none",
			},
			colors: {
				// Dark navy user bubbles with white text, per the Figma frames.
				userMessageColor: "#1A1A1A",
			},
		},
	};

	function loadScript(src) {
		return new Promise(function (resolve) {
			var s = document.createElement("script");
			s.src = src;
			s.onload = function () {
				resolve(null);
			};
			s.onerror = function () {
				// Don't block the webchat if a plugin fails to load.
				console.warn("[SFF] Failed to load plugin:", src);
				resolve(null);
			};
			document.body.appendChild(s);
		});
	}

	function hideLoading() {
		var el = document.getElementById("sff-loading");
		if (el) el.classList.add("is-hidden");
	}

	function start() {
		if (typeof window.initWebchat !== "function") {
			console.error("[SFF] webchat3.js did not load — initWebchat is unavailable.");
			return;
		}

		Promise.all(PLUGIN_URLS.map(loadScript)).then(function () {
			initWebchat(ENDPOINT_URL, options, function (webchat) {
				window.cognigyWebchat = webchat;

				// Keep the embedded webchat open: re-open if the user closes it.
				webchat.registerAnalyticsService(function (event) {
					if (event && event.type === "webchat/close") {
						setTimeout(function () {
							webchat.open();
						}, 300);
					}
				});

				webchat.open();
				// Give the UI a moment to paint before fading the loading hint.
				setTimeout(hideLoading, 600);
			});
		});
	}

	if (document.readyState === "complete" || document.readyState === "interactive") {
		start();
	} else {
		window.addEventListener("DOMContentLoaded", start);
	}
})();
