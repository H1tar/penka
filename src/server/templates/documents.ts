import "server-only";
import type { Company } from "@/domain/company";

/**
 * Texty dokumentů. POZOR: jde o vzorové znění pro start, před ostrým provozem je nechte zkontrolovat právníkem.
 * Údaje o firmě se doplňují z nastavení v kabinetu.
 */
export interface Doc {
  title: string;
  sections: { heading: string; body: string[] }[];
}

export function getDocument(slug: string, c: Company): Doc | null {
  const who = c.legalName || c.brandName;
  const idLine = [c.address, c.ico ? `IČO ${c.ico}` : ""].filter(Boolean).join(", ");
  if (slug === "ochrana-osobnich-udaju") {
    return {
      title: "Ochrana osobních údajů",
      sections: [
        { heading: "Kdo údaje zpracovává", body: [`Správcem osobních údajů je ${who}${idLine ? `, ${idLine}` : ""}. Kontakt: ${[c.email, c.phone].filter(Boolean).join(", ") || "viz stránka Kontakt"}.`] },
        { heading: "Jaké údaje a proč", body: ["Jméno, telefon, e-mail, adresu, preferovaný termín, fotky nábytku a poznámku zpracováváme, abychom mohli vaši poptávku nacenit, domluvit se s vámi a provést objednanou službu (plnění smlouvy a jednání o ní).", "Telefon používáme také pro evidenci bonusů z hry, aby šel bonus uplatnit jen jednou."] },
        { heading: "Jak dlouho", body: ["Údaje k nerealizovaným poptávkám mažeme do 12 měsíců. Údaje k provedeným zakázkám uchováváme po dobu nutnou podle účetních a daňových předpisů."] },
        { heading: "Komu je předáváme", body: ["Údaje neprodáváme ani nepředáváme reklamním sítím. Web nenačítá reklamní ani sledovací skripty třetích stran. Údaje mohou zpracovávat jen naši dodavatelé hostingu a e-mailu, a to pouze pro provoz služby."] },
        { heading: "Cookies a úložiště v prohlížeči", body: ["Pro zákazníky nepoužíváme žádné cookies. Rozpracovanou objednávku, zvolený motiv a nastavení zvuků si pamatuje jen váš prohlížeč (localStorage) a nikam je neposílá, dokud poptávku neodešlete. Přihlášení do kabinetu firmy používá jednu nezbytnou cookie."] },
        { heading: "Vaše práva", body: ["Máte právo na přístup ke svým údajům, jejich opravu, výmaz, omezení zpracování, přenositelnost a právo vznést námitku. Stížnost můžete podat u Úřadu pro ochranu osobních údajů (www.uoou.cz)."] },
      ],
    };
  }
  if (slug === "obchodni-podminky") {
    return {
      title: "Obchodní podmínky",
      sections: [
        { heading: "Poskytovatel", body: [`Služby čištění a uskladnění nábytku poskytuje ${who}${idLine ? `, ${idLine}` : ""}.`] },
        { heading: "Poptávka a objednávka", body: ["Odesláním formuláře posíláte nezávaznou poptávku. Cena zobrazená na webu je předběžná a vychází z ceníku.", "Smlouva vzniká až potvrzením konečné ceny a termínu po telefonu nebo e-mailem. Potvrzené údaje uvidíte na své osobní stránce objednávky."] },
        { heading: "Cena a platba", body: ["Konečnou cenu potvrdíme před zahájením práce. Pokud se na místě ukáže, že rozsah práce je jiný, než odpovídá poptávce, domluvíme se s vámi na úpravě ceny dřív, než začneme.", "Způsob platby domluvíme při potvrzení objednávky."] },
        { heading: "Zrušení a změna termínu", body: ["Termín můžete zdarma změnit nebo zrušit nejpozději 24 hodin předem. Stačí zavolat nebo napsat."] },
        { heading: "Odpovědnost a reklamace", body: ["Čistíme podle doporučení výrobce materiálu. Některé skvrny (např. staré inkoustové nebo od barviv) nemusí jít odstranit úplně. Na takové riziko vás předem upozorníme.", "Reklamaci uplatněte bez zbytečného odkladu, nejlépe do 7 dnů od provedení služby."] },
        { heading: "Bonusy", body: ["Bonusový kód ze hry je sleva na další objednávku, platí po dobu uvedenou u kódu, jen pro telefonní číslo, na které byl vydán, a nelze ho směnit za peníze. Poskytovatel může nabídku bonusů kdykoli ukončit; už vydané kódy zůstávají v platnosti."] },
        { heading: "Spotřebitelské spory", body: ["K mimosoudnímu řešení spotřebitelských sporů je příslušná Česká obchodní inspekce (www.coi.cz)."] },
      ],
    };
  }
  return null;
}
