# SFF · AI Flight Agent

A small vanilla **HTML / CSS / JavaScript** wrapper that embeds the
[Cognigy Webchat v3](https://docs.cognigy.com/) widget for the **SFF AI Flight Agent**
and frames it to match the SFF Figma design (Lufthansa-style flight search and rebooking
assistant with rich itinerary cards).

There is no build step and no framework. It is three static files plus the hosted
Cognigy webchat bundle.

## What it does

- Loads the Cognigy Webchat v3 bundle (`webchat3.js`).
- Loads the custom **flight-itinerary message plugin** that renders the itinerary cards.
- Mounts the webchat in **centered / embedded mode** (a single framed chat window, no
  floating toggle bubble) against the trial endpoint.
- Applies a few local theme overrides (header title, dark-navy user bubbles) so the
  embedded widget matches the Figma frames, without changing the shared Cognigy config.

## Project layout

```
index.html            Page shell + branded backdrop, loads the scripts
assets/css/styles.css Wrapper layout (centered webchat) + Figma nudges
assets/js/main.js     Plugin loading + initWebchat + keep-open logic
```

## Run locally

Any static file server works. For example:

```bash
cd sff-webchat
python3 -m http.server 8000
# then open http://localhost:8000
```

or

```bash
npx serve .
```

## Cognigy details

- **Project:** `MCP Test` (Cognigy trial)
- **Endpoint:** `Flight Itinerary Demo` — Webchat (v3), flow `Flight Itinerary Demo`
- **Endpoint URL:** `https://endpoint-trial.cognigy.ai/<token>`
- **Webchat loader:** `https://webchat-trial.cognigy.ai/build/webchat3.js`
- **Itinerary plugin:** `https://cweibel.com/static/cognigy/lh-flight-itinerary-plugin.bundle.js`

The endpoint URL token is the public webchat token (the same one exposed by any embedded
Cognigy webchat) and is safe to commit.

## Design reference

Figma: `01 - SFF` — the chat frames (header "AI Flight Agent", bot/user bubbles, the flight
itinerary card with fare badges and price, and the message input bar).
