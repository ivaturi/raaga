// The katapayadi scheme: how the first two syllables of each of the 72 names give its number. A letter is written as on karnatik.com: Ta is the hard one, ta the soft one, and Sha the hard one of the two sh.
const Katapayadi = (() => {
  // One figure to a column, 1 to 9 and then 0. "cha" is the ch of chakra, which some write "ca".
  const ROWS = ["ka kha ga gha nga cha chha ja jha nya", "Ta Tha Da Dha Na ta tha da dha na", "pa pha ba bha ma", "ya ra la va sha Sha sa ha"].map(r => r.split(" "));
  // Two syllables of each name, in the order of the numbers. After the colon stands the letter that counts, where the syllable alone doesn't show it.
  const NAMES = `ka na, ra tna:na, ga na, va na, ma na, ta na, se:sa na, ha nu:na, dhe:dha nu:na, na ta:Ta, ko:ka ki:ka, ru:ra pa, ga ya, va ku:ka, ma ya, cha kra:ka, su:sa rya:ya, ha ta:Ta, jha nka:ka, na ta:Tha, kee:ka ra, kha ra, gou:ga ri:ra, va ru:ra, ma ra, cha ru:ra, sa ra, ha ri:ra, dhee:dha ra, na ga, ya ga, ra ga, ga nge:ga, va ga, shu:sha li:la, cha la, sa la, ja la, jha la, na va, pa va, ra ghu:gha, ga va, bha va, shu:sha bha, sha:Sha dvi:va, su:sa va, di:da vya:va, dha va, na ma, ka ma, ra ma, ga ma, vi:va shwa:sha, sha ma, sha:Sha nmu:ma, si:sa mhe:ma, he:ha ma, dha rma:ma, nee:na ti:ta, ka nta:ta, ri:ra sha:Sha, la ta, va cha, me:ma cha, chi:cha tra:ta, su:sa cha, jyo:ja ti:ta, dha tu:ta, na si:sa, ko:ka sa, ra si:sa`
    .split(", ").map(two => two.split(" ").map(s => { const [says, letter = says] = s.split(":"); return { says, letter }; }));
  const figure = letter => (ROWS.find(r => r.includes(letter)).indexOf(letter) + 1) % 10;
  // The names whose first joined letter counts, not the last one, and the one whose spelling hides its letter.
  const FIRST = { 16: 1, 48: 1, 54: 1, 57: 1, 66: 1, 68: 0 };
  const LAST = { 2: 1, 17: 1, 19: 1, 33: 1, 46: 1, 56: 1, 59: 1, 61: 1 };
  function read(m) {
    const two = NAMES[m - 1].map(s => ({ ...s, figure: figure(s.letter) }));
    const joined = m in FIRST ? "first" : m in LAST ? "last" : "";
    return { two, number: two[1].figure * 10 + two[0].figure, joined, at: two[joined === "first" ? FIRST[m] : 1] };
  }
  return { ROWS, read, figure };
})();
if (typeof module !== "undefined") module.exports = Katapayadi;
