// src/i18n/<lang>/index.ts: one JSON file per namespace; keys are looked up as "namespace.key.sub".
// Every key must exist in BOTH languages (default language is the fallback).
import common from "./common.json";
import nav from "./nav.json";
import enums from "./enums.json";

const dict = { common, nav, enums };
export default dict;
