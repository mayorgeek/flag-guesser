import { CONFIG } from "./config.js";
import { loadCountries } from "./countries.js";

let FLAGS = [];

export async function loadFlags(){
  const countries = await loadCountries();
  FLAGS = countries.map(c => ({
    code: c.code,
    name: c.name,
    hints: c.hints || [c.region || ''],
    asset: `assets/flags/${c.code}.svg`
  }));
}

export function normalizeAnswer(value){
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCorrectAnswer(input, countryName){
  const normInput = normalizeAnswer(input);
  const normName = normalizeAnswer(countryName);
  if(!normInput || !normName) return false;
  // Allow partials that include the full country name (e.g., "the united states of america" includes "united states")
  return normInput.includes(normName) || normName.includes(normInput);
}

export function getRandomFlag(excludeCode){
  const pool = excludeCode ? FLAGS.filter(f => f.code !== excludeCode) : FLAGS;
  return pool[Math.floor(Math.random()*pool.length)];
}

export function getHint(flag, level=0){
  return flag.hints[Math.min(level, flag.hints.length-1)] || "No hint available";
}

