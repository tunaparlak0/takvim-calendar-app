// ESPN writes Turkish clubs without Turkish letters and countries in English.
// Names missing here pass through unchanged.
const TEAM_NAMES: Record<string, string> = {
  // Süper Lig
  Besiktas: 'Beşiktaş',
  Fenerbahce: 'Fenerbahçe',
  Eyupspor: 'Eyüpspor',
  Genclerbirligi: 'Gençlerbirliği',
  Goztepe: 'Göztepe',
  'Istanbul Basaksehir': 'İstanbul Başakşehir',
  Kasimpasa: 'Kasımpaşa',
  'Caykur Rizespor': 'Çaykur Rizespor',
  // National teams
  Albania: 'Arnavutluk',
  Armenia: 'Ermenistan',
  Austria: 'Avusturya',
  Azerbaijan: 'Azerbaycan',
  Belarus: 'Belarus',
  Belgium: 'Belçika',
  'Bosnia and Herzegovina': 'Bosna-Hersek',
  Bulgaria: 'Bulgaristan',
  Croatia: 'Hırvatistan',
  Czechia: 'Çekya',
  'Czech Republic': 'Çekya',
  Denmark: 'Danimarka',
  England: 'İngiltere',
  Estonia: 'Estonya',
  'Faroe Islands': 'Faroe Adaları',
  Finland: 'Finlandiya',
  France: 'Fransa',
  Georgia: 'Gürcistan',
  Germany: 'Almanya',
  Greece: 'Yunanistan',
  Hungary: 'Macaristan',
  Iceland: 'İzlanda',
  'Republic of Ireland': 'İrlanda',
  Ireland: 'İrlanda',
  Israel: 'İsrail',
  Italy: 'İtalya',
  Kazakhstan: 'Kazakistan',
  Kosovo: 'Kosova',
  Latvia: 'Letonya',
  Lithuania: 'Litvanya',
  Luxembourg: 'Lüksemburg',
  Montenegro: 'Karadağ',
  Netherlands: 'Hollanda',
  'North Macedonia': 'Kuzey Makedonya',
  'Northern Ireland': 'Kuzey İrlanda',
  Norway: 'Norveç',
  Poland: 'Polonya',
  Portugal: 'Portekiz',
  Romania: 'Romanya',
  Russia: 'Rusya',
  Scotland: 'İskoçya',
  Serbia: 'Sırbistan',
  Slovakia: 'Slovakya',
  Slovenia: 'Slovenya',
  Spain: 'İspanya',
  Sweden: 'İsveç',
  Switzerland: 'İsviçre',
  Ukraine: 'Ukrayna',
  Wales: 'Galler',
  Argentina: 'Arjantin',
  Australia: 'Avustralya',
  Brazil: 'Brezilya',
  Canada: 'Kanada',
  Chile: 'Şili',
  Colombia: 'Kolombiya',
  Egypt: 'Mısır',
  Iran: 'İran',
  Japan: 'Japonya',
  Mexico: 'Meksika',
  Morocco: 'Fas',
  Qatar: 'Katar',
  'Saudi Arabia': 'Suudi Arabistan',
  'South Korea': 'Güney Kore',
  'United States': 'ABD',
};

const STAGE_NAMES: Record<string, string> = {
  'League Phase': 'Lig Aşaması',
  'Group Stage': 'Grup Aşaması',
  'Knockout Round Playoffs': 'Play-off',
  'Round of 16': 'Son 16',
  Quarterfinals: 'Çeyrek Final',
  Semifinals: 'Yarı Final',
  Final: 'Final',
};

export function turkishTeamName(espnName: string): string {
  if (espnName.startsWith('TBD')) return 'Belli değil';
  return TEAM_NAMES[espnName] ?? espnName;
}

/** Only known stages are shown; anything else (such as a season name) gives null. */
export function turkishStageName(espnName: string | undefined): string | null {
  if (!espnName) return null;
  return STAGE_NAMES[espnName] ?? null;
}
