#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const outputDir = path.join(repoRoot, "assets", "generated");
const envFile = process.env.GEMINI_ENV_FILE || path.join(repoRoot, "..", "AlbumCreator", "codex_album", "env");
const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";

const prompts = [
  {
    file: "field_tile.png",
    prompt:
      "Seamless top-down warzone grass and dirt tile, arcade style, battlefield wear, muddy tracks and subtle blast marks, no text, no logos, 1024x1024.",
  },
  {
    file: "logo.png",
    prompt:
      "Retro 8-bit game title logo that says '6-7 Brainrot - A BSA Troop 7369 Creation', blue and red split accent theme, transparent background, crisp sticker style.",
  },
  {
    file: "flag_blue.png",
    prompt:
      "Blue capture-the-flag icon on short pole, simple cartoon, transparent background, readable at small size.",
  },
  {
    file: "flag_red.png",
    prompt:
      "Red capture-the-flag icon on short pole, simple cartoon, transparent background, readable at small size.",
  },
  {
    file: "coin_67.png",
    prompt:
      "Golden arcade coin with embossed text '6-7', cartoon game asset, transparent background, front view, high contrast.",
  },
  {
    file: "face_blue_neutral.png",
    prompt:
      "Round stickman face icon for blue team, friendly neutral expression, transparent background, cartoon sticker.",
  },
  {
    file: "face_blue_flag.png",
    prompt:
      "Round stickman face icon for blue team carrying a flag, excited happy expression, transparent background, cartoon sticker.",
  },
  {
    file: "face_blue_dead.png",
    prompt:
      "Round stickman face icon for blue team defeated expression, X eyes, transparent background, cartoon sticker.",
  },
  {
    file: "face_red_neutral.png",
    prompt:
      "Round stickman face icon for red team, focused neutral expression, transparent background, cartoon sticker.",
  },
  {
    file: "face_red_flag.png",
    prompt:
      "Round stickman face icon for red team carrying a flag, excited proud expression, transparent background, cartoon sticker.",
  },
  {
    file: "face_red_dead.png",
    prompt:
      "Round stickman face icon for red team defeated expression, X eyes, transparent background, cartoon sticker.",
  },
  {
    file: "gun_pistol.png",
    prompt:
      "Top-down cartoon pistol game sprite, clean silhouette, transparent background, high contrast, no text.",
  },
  {
    file: "gun_rifle.png",
    prompt:
      "Top-down cartoon assault rifle game sprite, compact and readable, transparent background, no text.",
  },
  {
    file: "gun_minigun.png",
    prompt:
      "Top-down cartoon minigun powerup sprite with spinning barrel look, transparent background, no text.",
  },
  {
    file: "muzzle_flash.png",
    prompt:
      "2D cartoon muzzle flash sprite, orange yellow burst, transparent background, game VFX asset.",
  },
  {
    file: "hat_blue_cap.png",
    prompt:
      "Top-down cartoon hat sprite, bright blue scout cap, clean silhouette, transparent background.",
  },
  {
    file: "hat_green_helmet.png",
    prompt:
      "Top-down cartoon hat sprite, green military helmet, clean silhouette, transparent background.",
  },
  {
    file: "hat_black_beret.png",
    prompt:
      "Top-down cartoon hat sprite, black beret with subtle red badge, clean silhouette, transparent background.",
  },
  {
    file: "hat_tan_boonie.png",
    prompt:
      "Top-down cartoon hat sprite, tan boonie hat with round brim, clean silhouette, transparent background.",
  },
  {
    file: "power_speed.png",
    prompt:
      "Arcade speed boost icon, lightning bolt style, bright green, transparent background.",
  },
  {
    file: "power_rapid.png",
    prompt:
      "Arcade rapid fire icon, stylized bullet streaks, warm yellow color, transparent background.",
  },
  {
    file: "power_shield.png",
    prompt:
      "Arcade shield powerup icon, glowing cyan shield emblem, transparent background.",
  },
  {
    file: "medkit.png",
    prompt:
      "Top-down cartoon medkit sprite, red cross style medical case, transparent background.",
  },
  {
    file: "crate_weapon.png",
    prompt:
      "Top-down cartoon weapon crate sprite, rugged military supply box, transparent background.",
  },
  {
    file: "robot_turret.png",
    prompt:
      "Top-down cartoon robot turret sprite, metallic with a single cannon eye, transparent background.",
  },
  {
    file: "sandbag.png",
    prompt:
      "Top-down sandbag barricade sprite, warzone defensive cover, transparent background.",
  },
  {
    file: "barrel.png",
    prompt:
      "Top-down rusty industrial barrel sprite, warzone prop, transparent background.",
  },
  {
    file: "crater.png",
    prompt:
      "Top-down cartoon battlefield crater sprite, dark dirt ring and center shadow, transparent background.",
  },
  {
    file: "metal_scrap.png",
    prompt:
      "Top-down cartoon twisted metal debris sprite, dark steel and rust tones, transparent background.",
  },
];

function parseEnvFile(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) {
    throw new Error(`Env file not found: ${filePath}`);
  }
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const idx = trimmed.indexOf("=");
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function findInlineImage(payload) {
  if (!payload || typeof payload !== "object") return null;
  const candidates = Array.isArray(payload.candidates) ? payload.candidates : [];
  for (const candidate of candidates) {
    const parts = candidate?.content?.parts;
    if (!Array.isArray(parts)) continue;
    for (const part of parts) {
      const inline = part?.inlineData;
      if (inline?.data && inline?.mimeType?.startsWith("image/")) {
        return inline;
      }
    }
  }
  return null;
}

async function generateOne({ apiKey, file, prompt }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ["IMAGE", "TEXT"],
    },
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status} for ${file}: ${text.slice(0, 400)}`);
  }

  const payload = await response.json();
  const inlineImage = findInlineImage(payload);
  if (!inlineImage) {
    throw new Error(`No inline image returned for ${file}.`);
  }

  const bytes = Buffer.from(inlineImage.data, "base64");
  fs.writeFileSync(path.join(outputDir, file), bytes);
  console.log(`generated ${file}`);
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });
  const envVars = parseEnvFile(envFile);
  const apiKey = process.env.GEMINI_API_KEY || envVars.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not found in env file or process env.");
  }

  console.log(`Using env file: ${envFile}`);
  console.log(`Using model: ${model}`);

  for (const asset of prompts) {
    try {
      await generateOne({ apiKey, file: asset.file, prompt: asset.prompt });
    } catch (error) {
      console.error(`failed ${asset.file}: ${error instanceof Error ? error.message : String(error)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 450));
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
