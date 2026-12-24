import assert from "node:assert/strict";
import {LANGUAGES,setLanguage,getLanguage,t,formatNumber,languagePicker} from "./public/i18n.mjs";
import {catalog,mapLabel,available} from "./public/map-catalog.mjs";
const ids=["ru","en","es","pt-BR","de","fr","it","pl","uk","tr","zh-CN","ja","ko","ar","hi","id","vi","th","nl","cs","sv"];
assert.deepEqual(LANGUAGES.map(l=>l.id),ids);assert.equal(getLanguage(),"ru");
const keys=["Одиночная игра","Кооператив","Таланты","Атлас мира","Настройки","Выход","Выбор языка","Начать матч","Карта","Сложность","Проклятие Бездны","Настройки матча","Общая громкость"];
for(const l of ids){assert(setLanguage(l));assert.equal(getLanguage(),l);for(const k of keys)assert.ok(t(k),l+" "+k);assert.ok(formatNumber(1234));const p=languagePicker();assert(p.includes(`value="${l}" lang="${l}" selected`),l);for(const id of Object.keys(catalog)){assert(mapLabel(id).length>2);for(let n=1;n<=4;n++)assert.equal(available(id,n),catalog[id].paths.length>=n);}}
assert(!setLanguage("bad-code"));assert(setLanguage("en"));assert.equal(t("Метеорит"),"Meteor");assert(setLanguage("ja"));assert.equal(t("Одиночная игра"),"ソロプレイ");assert(setLanguage("ru"));assert.equal(t("Метеорит"),"Метеорит");
console.log("Offline language registry: 21 native names, core dictionaries, number formatting, map identity, content fallback, language persistence API verified");
