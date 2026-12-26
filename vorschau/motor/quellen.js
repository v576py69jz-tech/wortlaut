/* Woher die fertigen Stimmen kommen: kurze Stellen aus gemeinfreien Hörbüchern von LibriVox (archive.org).
   Jede Stimme mischt mindestens zwei Menschen, dazu oft andere Höhe oder Körpergröße. So entsteht jemand Neues.
   Je Quelle: Kürzel, Buch, Datei, ab welchem Byte, wie viele Bytes (gut fünf Sekunden). */
const T = `
alice davidschlagtdieharfe_2508_librivox davidschlagtdieharfe_00_frankfurter_128kb.mp3 4093666 89643
alkahest alraune_2010_librivox alraune_01_ewers_128kb.mp3 16077475 89609
anne bible_lu1912_17_esther_az_librivox Esther_2_LU1912.mp3 4980794 89601
bernd ahnen_brueder_vom_deutschen_hause_2010_librivox ahnenbrueder_01_freytag_128kb.mp3 10754218 89616
bettine kasperlereisen_1210_librivox kasperlereisen_02_siebe.mp3 7227862 89608
boris sammlung_kurzer_deutscher_prosa_048_1605_librivox germancollection048_01_kindesmord_bg_128kb.mp3 11084646 89615
capybara ligeia_und_andere_novellen_1608_librivox ligeia_01_poe_128kb.mp3 21130426 89608
christian bildnis_dorian_gray_ak_librivox bildnisdoriangray_02_wilde.mp3 17264530 89600
christian2 grossinquisitor_ak_librivox grossinquisitor_2_dostojewski.mp3 14007815 89606
claudia leute_auf_hemsoe_cl_librivox dieleuteaufhemsoe_02_strindberg.mp3 14051263 89608
claus reisedurchdenstillenozean_2507_librivox reisedurchdenstillenozean_01_buchner_128kb.mp3 6079393 89629
claus2 schnock_2208_librivox schnock_01_hebbel_128kb.mp3 8595593 89620
crln wir_fanden_einen_pfad_1706_librivox wirfandeneinenpfad_01_morgenstern_128kb.mp3 673048 89928
elli trotzkopf_1912_librivox trotzkopf_00_vonrhoden_128kb.mp3 1644496 89716
elli2 aladdin_wunderlampe_1304_librivox aladdinwunderlampe_02_fulda.mp3 2706407 89620
eva sammlung_deutscher_gedichte_019_1510_librivox deutschegedichte019_01_moewe_ek_128kb.mp3 359542 90095
exiles sammlung_deutscher_gedichte_020_1602_librivox deutschegedichte020_01_gedankensindfrei_sote_128kb.mp3 971434 89793
fanti daswanderndelicht_2605_librivox wanderndelicht_01_wildenbruch_128kb.mp3 4685829 89636
friedrich sammlung_deutscher_gedichte_017_1411_librivox deutschegedichte017_01_gottesgericht_fm_128kb.mp3 463649 89992
friedrich2 lady_makbeth_von_mzensk_1405_librivox ladymakbeth_1_leskow_128kb.mp3 14393724 89612
gaby sieben_gedichte_1607_librivox gedichte_01_poe_128kb.mp3 3182059 89653
gillian schriften_liebermann_1811_librivox schriften_01_liebermann_128kb.mp3 6535822 89626
hans maerchen_grimm_1406_librivox grimm_01_froschkoenig_128kb.mp3 4167794 89641
hawe sammlung_kurzer_deutscher_prosa_053_2001_librivox germancollection053_beinbruch_loa_128kb.mp3 2645212 89668
hokuspokus janeeyrediewaisevonlowood_1402_librivox janeeyre_01_bronte_128kb.mp3 6359137 89628
hokuspokus2 drjekyll_und_mrhyde_1407_librivox jekyllundhide_1_stevenson_128kb.mp3 6913939 89625
jessika die_biene_maja_und_ihre_abenteuer_2311_librivox bienemajaundihreabenteuer_01_bonsels_128kb.mp3 5913198 89629
julia menschenimkrieg_1403_librivox menschenimkrieg_01_latzko_128kb.mp3 15905189 89611
karlsson2 jolanthes_hochzeit_hf_librivox jolantheshochzeit_2_sudermann.mp3 7612248 89606
katharina der_schatz_im_silbersee_2109_librivox schatzimsilbersee_01_may_128kb.mp3 12483422 89614
kroeger rheinische_hausfreund_hokk_librivox hausfreund_002_hebel.mp3 1182887 89661
lorda2 eiserne_bruecke_2008_librivox eisernebruecke_01_zech_128kb.mp3 568309 89933
margot singinens_geschichten_2001_librivox singinensgeschichten_01_dehmel_128kb.mp3 1177072 89750
marilianus vademecum_lange_mar_librivox vademecum_02_lessing.mp3 18263013 89603
markus verwandlung_mw_0811_librivox verwandlung_02_kafka.mp3 17215304 89600
ragnar anarchisten_rag_librivox anarchisten_02_mackay.mp3 6698041 89601
ramona tomsawyer_crow_librivox tsawyer_02_twain.mp3 13392450 89600
rebecca ferien_vom_ich_1311_librivox ferienvomich_01_keller_128kb.mp3 13617027 89612
rebecca2 rousseau_2101_librivox rousseau_00_hensel_128kb.mp3 1762469 89703
rogthey samtliche_schriften_6_1704_librivox saemtlicheschriften6_01_ossietzky_128kb.mp3 2201439 89682
rolf prinzessin_brambilla_0903_librivox prinzessinbrambilla_01_hoffmann.mp3 22283429 89602
sabinee der_heilige_burokrazius_2205_librivox heiligeburokrazius_01_greinz_128kb.mp3 7178962 89623
salto sammlung_gedichte_014_1312_librivox deutschegedichte014_01_mondistaufgegangen_cs_128kb.mp3 1046779 89786
schrm benno_stehkragen_1904_librivox bennostehkragen_00_ettlinger_128kb.mp3 1549367 89711
seito immer_mutig_2212_librivox immermutig_01_scheerbart_128kb.mp3 2529858 89668
seito2 brennende_erde_2107_librivox brennendeerde_01_muhsam_128kb.mp3 1660639 89702
sonia academische_gedichte_1912_librivox academischegedichte_01_withof_128kb.mp3 2672026 89670
sowasvon frauleindetektiv_2409_librivox fraeuleindetektiv_01_bodkin_128kb.mp3 10294905 89617
stefan bildergeschichten_librivox bildergeschichten_02_busch.mp3 900091 89606
tabea sammlung_deutscher_gedichte_25_1711_librivox deutschegedichte025_01amorpsyche_tab_128kb.mp3 565534 89992
wolfgang rheinsberg_1001_librivox rheinsberg_02_tucholsky.mp3 7048615 89612
yessy psychologiedermassen_2412_librivox psychologiedermassen_01_lebon_128kb.mp3 3574119 89649
`;
export const QUELLEN = Object.fromEntries(T.trim().split('\n').filter(Boolean).map(z => { const [k, buch, datei, von, laenge] = z.split(' '); return [k, { buch, datei, von: Number(von), laenge: Number(laenge) }]; }));
export const quellLink = q => `https://archive.org/download/${q.buch}/${encodeURIComponent(q.datei)}`;
/* Wie lang der MP3-Rahmen an dieser Stelle ist, 0 wenn dort keiner beginnt */
const RATEN = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], RATEN2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
function rahmen(b, i) { if (b[i] !== 255 || (b[i + 1] & 0xE6) !== 0xE2) return 0; const eins = (b[i + 1] >> 3 & 3) === 3, zwei = (b[i + 1] >> 3 & 3) === 2, r = b[i + 2] >> 4, s = b[i + 2] >> 2 & 3; if (r === 0 || r === 15 || s === 3 || (b[i + 1] >> 3 & 3) === 1) return 0; const takt = [44100, 48000, 32000][s] / (eins ? 1 : zwei ? 2 : 4); return Math.floor((eins ? 144 : 72) * (eins ? RATEN : RATEN2)[r] * 1000 / takt) + (b[i + 2] >> 1 & 1); }
/* Ein Stück mitten aus einer MP3 beginnt selten genau an einem Rahmen. Safari will das aber. */
export function abRahmen(b) { for (let i = 0; i < Math.min(b.length - 4, 8000); i++) { const a = rahmen(b, i); if (!a) continue; const c = rahmen(b, i + a); if (c && rahmen(b, i + a + c)) return b.subarray(i); } return b; }
/* „hans:5+markus:5^-1~.3“: Kürzel mit Gewicht, danach Halbtöne und Körpergröße */
export function rezept(r) { const m = r.match(/^([^^~]+)(?:\^(-?[\d.]+))?(?:~(-?[\d.]+))?$/), t = m[1].split('+').map(x => x.split(':')).map(([k, n]) => [k, Number(n || 5)]), s = t.reduce((a, x) => a + x[1], 0); return { teile: t.map(([k, n]) => [k, n / s]), hoehe: Number(m[2] || 0), koerper: Number(m[3] || 0) }; }
