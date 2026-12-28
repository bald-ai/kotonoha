/**
 * Personal names in Latin letters → katakana, the way they are customarily written in Japan.
 *
 * 1. an override from the giver always wins (hiragana or katakana)
 * 2. a curated table, by language. The same spelling can sound different: Lucie is ルツィエ in Czech, リュシー in French
 * 3. sound rules per language for everything else
 *
 * nameReadings() returns every candidate, best first, so that the giver's page can offer a choice.
 */
import { isHira, isKata, toKata } from './kana';
import { katakanaIn, LOANWORDS, type Loanword } from './loanwords';
import { toRomaji } from './romaji';

export type NameLang = 'cs' | 'sk' | 'pl' | 'de' | 'en' | 'fr' | 'es' | 'it' | 'other';

/** Ties between languages are settled in this order (the gift is opened in Prague). Accents in the spelling settle most of them first. */
export const NAME_LANGS: readonly NameLang[] = ['cs', 'sk', 'en', 'fr', 'de', 'pl', 'it', 'es', 'other'];

/* Each entry: Name=カタカナ. Women first, then men (for the signature), then pet names. */
const TABLE: Readonly<Record<NameLang, string>> = {
  cs: `
Tereza=テレザ Eliška=エリシュカ Adéla=アデーラ Natálie=ナターリエ Anna=アンナ Karolína=カロリーナ Karolina=カロリナ Kristýna=クリスティーナ Kristina=クリスティナ
Barbora=バルボラ Veronika=ヴェロニカ Lucie=ルツィエ Kateřina=カテジナ Klára=クラーラ Petra=ペトラ Michaela=ミハエラ Nikola=ニコラ Nikol=ニコル Monika=モニカ
Jana=ヤナ Hana=ハナ Marie=マリエ Eva=エヴァ Lenka=レンカ Zuzana=ズザナ Martina=マルティナ Markéta=マルケータ Pavlína=パヴリーナ Pavla=パヴラ Simona=シモナ
Alena=アレナ Ivana=イヴァナ Iva=イヴァ Iveta=イヴェタ Ivona=イヴォナ Jitka=イトカ Denisa=デニサ Aneta=アネタ Gabriela=ガブリエラ Sára=サーラ Ema=エマ Emma=エマ
Sofie=ソフィエ Žofie=ジョフィエ Viktorie=ヴィクトリエ Viktoria=ヴィクトリア Julie=ユリエ Nela=ネラ Vanesa=ヴァネサ Vanessa=ヴァネッサ Laura=ラウラ Magdaléna=マグダレーナ Magdalena=マグダレナ
Dominika=ドミニカ Andrea=アンドレア Helena=ヘレナ Vendula=ヴェンドゥラ Šárka=シャールカ Radka=ラトカ Renata=レナタ Renáta=レナータ Romana=ロマナ Dana=ダナ
Dagmar=ダグマル Daniela=ダニエラ Blanka=ブランカ Ludmila=ルドミラ Libuše=リブシェ Božena=ボジェナ Růžena=ルージェナ Zdeňka=ズデンカ Zdenka=ズデンカ
Jaroslava=ヤロスラヴァ Věra=ヴィエラ Olga=オルガ Irena=イレナ Ilona=イロナ Soňa=ソニャ Sandra=サンドラ Linda=リンダ Leona=レオナ Kamila=カミラ Milena=ミレナ
Miroslava=ミロスラヴァ Marcela=マルツェラ Amálie=アマーリエ Ella=エラ Ela=エラ Rozálie=ロザーリエ Stela=ステラ Stella=ステラ Tamara=タマラ Tina=ティナ Valerie=ヴァレリエ
Žaneta=ジャネタ Johana=ヨハナ Justýna=ユスティーナ Alžběta=アルジュビエタ Anežka=アネシュカ Agáta=アガータ Beáta=ベアータ Bohumila=ボフミラ Drahomíra=ドラホミーラ
Emílie=エミーリエ Emilie=エミリエ Ester=エステル Hedvika=ヘドヴィカ Izabela=イザベラ Jarmila=ヤルミラ Jiřina=イジナ Josefína=ヨゼフィーナ Karin=カリン Karla=カルラ
Květa=クヴィエタ Liliana=リリアナ Lada=ラダ Lea=レア Marika=マリカ Marta=マルタ Meda=メダ Mia=ミア Miriam=ミリアム Nina=ニナ Naďa=ナジャ Naděžda=ナジェジュダ Nataša=ナタシャ
Patricie=パトリツィエ Radana=ラダナ Regina=レギナ Sabina=サビナ Silvie=シルヴィエ Štěpánka=シュチェパーンカ Taťána=タチャーナ Vlasta=ヴラスタ Viola=ヴィオラ
Zora=ゾラ Zlata=ズラタ Zoe=ゾエ Aneška=アネシュカ Diana=ディアナ Erika=エリカ Gita=ギタ Hanka=ハンカ Jolana=ヨラナ Kristýnka=クリスティーンカ Lucia=ルツィア Matylda=マティルダ
Jan=ヤン Jakub=ヤクブ Tomáš=トマーシュ Lukáš=ルカーシュ Ondřej=オンドジェイ Vojtěch=ヴォイチェフ Matěj=マチェイ Adam=アダム Filip=フィリプ David=ダヴィド
Daniel=ダニエル Martin=マルティン Michal=ミハル Michael=ミハエル Petr=ペトル Pavel=パヴェル Jiří=イジー Josef=ヨゼフ Karel=カレル Václav=ヴァーツラフ Marek=マレク
Jaroslav=ヤロスラフ Miroslav=ミロスラフ Milan=ミラン Zdeněk=ズデニェク František=フランティシェク Antonín=アントニーン Vladimír=ヴラジミール Roman=ロマン
Radek=ラデク Robert=ロベルト Richard=リハルト Dominik=ドミニク Patrik=パトリク Štěpán=シュチェパーン Šimon=シモン Kryštof=クリシュトフ Libor=リボル Luboš=ルボシュ
Ivan=イヴァン Igor=イゴル Aleš=アレシュ Bohumil=ボフミル Bedřich=ベドジフ Leoš=レオシュ Vít=ヴィート Vítek=ヴィーテク Viktor=ヴィクトル Samuel=サムエル Matyáš=マチャーシュ
Mikuláš=ミクラーシュ Oldřich=オルドジフ Otakar=オタカル Radim=ラディム René=レネー Rudolf=ルドルフ Stanislav=スタニスラフ Vilém=ヴィレーム Zbyněk=ズビニェク
Erik=エリク Hynek=ヒネク Ivo=イヴォ Jáchym=ヤーヒム Jonáš=ヨナーシュ Kamil=カミル Ladislav=ラジスラフ Lubomír=ルボミール Maxim=マクシム Oliver=オリヴェル Oto=オト
Sebastian=セバスティアン Denis=デニス Alexandr=アレクサンドル Vlastimil=ヴラスティミル Radovan=ラドヴァン Tadeáš=タデアーシュ Eduard=エドゥアルト
Terka=テルカ Terezka=テレスカ Bára=バーラ Barča=バルチャ Bářa=バージャ Kája=カーヤ Káťa=カーチャ Kačka=カチカ Verča=ヴェルチャ Lucka=ルツカ Míša=ミーシャ Zuzka=ズスカ
Anička=アニチカ Áňa=アーニャ Maruška=マルシュカ Evička=エヴィチカ Majka=マイカ Maja=マヤ Mája=マーヤ Peťa=ペチャ Vendy=ヴェンディ Niki=ニキ Naty=ナティ Klárka=クラールカ Ála=アーラ Kika=キカ Eli=エリ
Honza=ホンザ Kuba=クバ Tom=トム Ondra=オンドラ Vojta=ヴォイタ Pepa=ペパ Jirka=イルカ Míra=ミーラ Dan=ダン Kryša=クリシャ Matouš=マトウシュ
Adrian=アドリアン Adriana=アドリアナ Albert=アルベルト Antonie=アントニエ Charlotta=シャルロッタ Eliáš=エリアーシュ Eliza=エリザ Gabriel=ガブリエル Hubert=フベルト Hugo=フゴ Ida=イダ Jesika=ジェシカ Jessika=ジェシカ Julián=ユリアーン Leonard=レオナルト
Luky=ルキ Mariana=マリアナ Melánie=メラーニエ Nicol=ニコル Oskar=オスカル Otto=オットー Paula=パウラ Péťa=ペーチャ Roberta=ロベルタ Roland=ロラント Simon=シモン Valentin=ヴァレンティン Světlana=スヴィエトラナ Tobiáš=トビアーシュ Vincent=ヴィンツェント Vláďa=ヴラージャ
Láďa=ラージャ Áďa=アージャ Aďa=アジャ Ctirad=ツチラト Ctibor=ツチボル Vratislav=ヴラチスラフ Rostislav=ロスチスラフ Marcel=マルツェル`,
  sk: `
Zuzana=ズザナ Katarína=カタリーナ Kristína=クリスティーナ Lucia=ルツィア Natália=ナターリア Viktória=ヴィクトーリア Mária=マーリア Alexandra=アレクサンドラ
Sofia=ソフィア Žofia=ジョフィア Adela=アデラ Júlia=ユーリア Ľubica=リュビツァ Ľudmila=リュドミラ Nadežda=ナジェジュダ Oľga=オリガ Renáta=レナータ Silvia=シルヴィア
Stanislava=スタニスラヴァ Tatiana=タティアナ Terézia=テレージア Timea=ティメア Vanda=ヴァンダ Viera=ヴィエラ Alžbeta=アルジュベタ Bianka=ビアンカ Emília=エミーリア
Patrícia=パトリーツィア Paulína=パウリーナ Dáša=ダーシャ Miroslava=ミロスラヴァ Eliška=エリシュカ Ivana=イヴァナ Jana=ヤナ Eva=エヴァ Lenka=レンカ Barbora=バルボラ
Ján=ヤーン Juraj=ユライ Peter=ペテル Jozef=ヨゼフ Matej=マテイ Andrej=アンドレイ Ľuboš=リュボシュ Štefan=シュテファン Pavol=パヴォル Miloš=ミロシュ Rastislav=ラスティスラフ
Dušan=ドゥシャン Branislav=ブラニスラフ Róbert=ローベルト Marián=マリアーン Tomáš=トマーシュ Lukáš=ルカーシュ Michal=ミハル Marek=マレク
Štefánia=シュテファーニア Ľubomír=リュボミール`,
  pl: `
Anna=アンナ Maria=マリア Katarzyna=カタジナ Małgorzata=マウゴジャタ Agnieszka=アグニェシュカ Barbara=バルバラ Ewa=エヴァ Krystyna=クリスティナ Elżbieta=エルジュビェタ
Magdalena=マグダレナ Joanna=ヨアンナ Aleksandra=アレクサンドラ Zofia=ゾフィア Monika=モニカ Teresa=テレサ Natalia=ナタリア Julia=ユリア Karolina=カロリナ Marta=マルタ
Dorota=ドロタ Beata=ベアタ Jadwiga=ヤドヴィガ Halina=ハリナ Irena=イレナ Iwona=イヴォナ Justyna=ユスティナ Weronika=ヴェロニカ Wiktoria=ヴィクトリア Zuzanna=ズザンナ
Maja=マヤ Hanna=ハンナ Lena=レナ Oliwia=オリヴィア Alicja=アリツィア Amelia=アメリア Emilia=エミリア Kinga=キンガ Paulina=パウリナ Patrycja=パトリツィア Sylwia=シルヴィア
Urszula=ウルシュラ Wanda=ヴァンダ Bożena=ボジェナ Danuta=ダヌタ Edyta=エディタ Grażyna=グラジナ Izabela=イザベラ Jolanta=ヨランタ Kamila=カミラ Klaudia=クラウディア
Lucyna=ルツィナ Marzena=マジェナ Renata=レナタ Róża=ルジャ Łucja=ウツィア Kasia=カシャ Gosia=ゴシャ Asia=アシャ Basia=バシャ Ola=オラ Ania=アニャ Zosia=ゾシャ
Jan=ヤン Andrzej=アンジェイ Piotr=ピョートル Krzysztof=クシシュトフ Stanisław=スタニスワフ Tomasz=トマシュ Paweł=パヴェウ Michał=ミハウ Marcin=マルチン Jakub=ヤクプ
Łukasz=ウカシュ Zbigniew=ズビグニェフ Jerzy=イェジー Tadeusz=タデウシュ Mateusz=マテウシュ Dariusz=ダリウシュ Mariusz=マリウシュ Wojciech=ヴォイチェフ Ryszard=リシャルト
Grzegorz=グジェゴシュ Kacper=カツペル Maciej=マチェイ Rafał=ラファウ Szymon=シモン Bartosz=バルトシュ
Aleksander=アレクサンデル Aniela=アニェラ Antoni=アントニ Bartek=バルテク Bartłomiej=バルトウォミェイ Bogdan=ボグダン Bolesław=ボレスワフ Bronisław=ブロニスワフ Celina=ツェリナ Cezary=ツェザリ Czesław=チェスワフ Damian=ダミアン Daria=ダリア Dawid=ダヴィト Dominika=ドミニカ Ewelina=エヴェリナ Franciszek=フランチシェク Gabriela=ガブリエラ
Genowefa=ゲノヴェファ Hania=ハニャ Helena=ヘレナ Henryk=ヘンリク Ignacy=イグナツィ Iga=イガ Jacek=ヤツェク Janusz=ヤヌシュ Jarosław=ヤロスワフ Joasia=ヨアシャ Józef=ユゼフ Józefina=ユゼフィナ Karol=カロル Kazimierz=カジミェシュ Kornelia=コルネリア Lech=レフ Leszek=レシェク Lidia=リディア Lucjan=ルツィアン Ludwik=ルドヴィク
Magda=マグダ Małgosia=マウゴシャ Marcelina=マルツェリナ Marianna=マリアンナ Marysia=マリシャ Michalina=ミハリナ Mieczysław=ミェチスワフ Mikołaj=ミコワイ Mirosław=ミロスワフ Nikodem=ニコデム Patryk=パトリク Przemysław=プシェミスワフ Radosław=ラドスワフ Rozalia=ロザリア Sławomir=スワヴォミル Stanisława=スタニスワヴァ Stefan=ステファン Szczepan=シュチェパン
Teodor=テオドル Tomek=トメク Tosia=トシャ Tymoteusz=ティモテウシュ Wacław=ヴァツワフ Waldemar=ヴァルデマル Wiesław=ヴィエスワフ Wiktor=ヴィクトル Wiola=ヴィオラ Witek=ヴィテク Witold=ヴィトルト Władysław=ヴワディスワフ Włodzimierz=ヴウォジミェシュ Wojtek=ヴォイテク Zdzisław=ズジスワフ Zdzisława=ズジスワヴァ Zenon=ゼノン Zuzia=ズジャ Zygmunt=ジグムント`,
  de: `
Anna=アンナ Emma=エマ Mia=ミア Hannah=ハンナ Hanna=ハンナ Sophie=ゾフィー Sophia=ゾフィア Lena=レナ Lea=レア Laura=ラウラ Julia=ユリア Lisa=リーザ Leonie=レオニー Sarah=ザーラ
Johanna=ヨハンナ Katharina=カタリーナ Katrin=カトリン Charlotte=シャルロッテ Clara=クララ Klara=クララ Luisa=ルイーザ Luise=ルイーゼ Marie=マリー Greta=グレタ Frieda=フリーダ Ida=イーダ
Paula=パウラ Pauline=パウリーネ Sabine=ザビーネ Susanne=ズザンネ Claudia=クラウディア Andrea=アンドレア Ursula=ウルズラ Ute=ウーテ Heike=ハイケ Silke=ジルケ Anja=アーニャ
Tanja=ターニャ Katja=カーチャ Nadine=ナディーネ Stefanie=シュテファニー Christina=クリスティーナ Christine=クリスティーネ Franziska=フランツィスカ Heidi=ハイディ
Helga=ヘルガ Ingrid=イングリット Karin=カリン Kirsten=キルステン Maike=マイケ Mathilda=マチルダ Melanie=メラニー Nele=ネーレ Nina=ニーナ Renate=レナーテ Sonja=ソーニャ
Theresa=テレーザ Vanessa=ヴァネッサ Verena=ヴェレーナ Yvonne=イヴォンヌ Elisabeth=エリーザベト Birgit=ビルギット Anke=アンケ Antje=アンチェ Bettina=ベッティーナ Lotte=ロッテ Käthe=ケーテ Grete=グレーテ Romy=ロミー Mila=ミラ
Lukas=ルーカス Leon=レオン Finn=フィン Jonas=ヨナス Paul=パウル Max=マックス Felix=フェリックス Maximilian=マクシミリアン Moritz=モーリッツ Tobias=トビアス Sebastian=セバスティアン
Stefan=シュテファン Thomas=トーマス Michael=ミヒャエル Andreas=アンドレアス Matthias=マティアス Christian=クリスティアン Alexander=アレクサンダー Johannes=ヨハネス Hans=ハンス
Peter=ペーター Jürgen=ユルゲン Klaus=クラウス Wolfgang=ヴォルフガング Günther=ギュンター Uwe=ウーヴェ Jens=イェンス Florian=フローリアン Philipp=フィリップ Simon=ジーモン
Benjamin=ベンヤミン Fabian=ファビアン Niklas=ニクラス Markus=マルクス Karl=カール Friedrich=フリードリヒ Heinrich=ハインリヒ Julian=ユリアン Jakob=ヤーコプ Elias=エリアス Oskar=オスカー Anton=アントン
Anneliese=アンネリーゼ Annelise=アンネリーゼ Ännchen=エンヒェン Diethard=ディートハルト Bärbel=ベルベル Bastian=バスティアン Björn=ビョルン Brigitte=ブリギッテ Dieter=ディーター Dietrich=ディートリヒ Dörte=デルテ Eberhard=エーベルハルト Eckhard=エックハルト Elke=エルケ Erich=エーリヒ Ernst=エルンスト Eugen=オイゲン Franz=フランツ Frida=フリーダ Fritz=フリッツ Gabriele=ガブリエーレ Georg=ゲオルク Gerd=ゲルト Gerda=ゲルダ
Gerhard=ゲルハルト Gertrud=ゲルトルート Gisela=ギーゼラ Gottfried=ゴットフリート Götz=ゲッツ Gretchen=グレートヒェン Gretel=グレーテル Günter=ギュンター Hannelore=ハンネローレ Hannes=ハンネス Hänsel=ヘンゼル Harald=ハラルト Hedwig=ヘートヴィヒ Heinz=ハインツ Helmut=ヘルムート Hendrik=ヘンドリク Herbert=ヘルベルト Hermann=ヘルマン Hilde=ヒルデ Hildegard=ヒルデガルト Holger=ホルガー Horst=ホルスト Hubert=フーベルト
Ilse=イルゼ Inge=インゲ Ingeborg=インゲボルク Irmgard=イルムガルト Isolde=イゾルデ Jannik=ヤニク Joachim=ヨアヒム Jochen=ヨッヘン Jörg=イェルク Jutta=ユッタ Kai=カイ Karoline=カロリーネ Kathrin=カトリン Kerstin=ケルスティン Kilian=キリアン Konrad=コンラート Konstantin=コンスタンティン Kristin=クリスティン Kurt=クルト Lieselotte=リーゼロッテ
Lothar=ロータル Ludwig=ルートヴィヒ Luis=ルイス Manfred=マンフレート Mareike=マライケ Margarete=マルガレーテ Margarethe=マルガレーテ Margit=マルギット Marianne=マリアンネ Marlene=マルレーネ Marlon=マーロン Mats=マッツ Mechthild=メヒティルト Natascha=ナターシャ Nico=ニコ Olaf=オーラフ Otto=オットー Rainer=ライナー Regina=レギーナ Reiner=ライナー
Reinhard=ラインハルト Reinhold=ラインホルト Roland=ローラント Rosemarie=ローゼマリー Rüdiger=リューディガー Siegfried=ジークフリート Sigmund=ジークムント Stephan=シュテファン Svenja=スヴェーニャ Swantje=スヴァンチェ Theodor=テオドール Thorsten=トルステン Till=ティル Torsten=トルステン Ulrich=ウルリヒ Ulrike=ウルリーケ Volker=フォルカー Walter=ヴァルター Waltraud=ヴァルトラウト
Werner=ヴェルナー Wiebke=ヴィープケ Wilhelm=ヴィルヘルム Winfried=ヴィンフリート Yannick=ヤニック Zacharias=ツァハリアス
Friederike=フリーデリケ Christoph=クリストフ Juergen=ユルゲン Joerg=イェルク Guenther=ギュンター Jule=ユーレ Steffi=シュテフィ Susi=ズージ Micha=ミヒャ Louisa=ルイーザ Isabell=イザベル Beate=ベアーテ Eike=アイケ Fiete=フィーテ Ole=オーレ Flo=フロー Carsten=カルステン
Heiko=ハイコ Heiner=ハイナー Meike=マイケ Marlies=マルリース Liesel=リーゼル Lutz=ルッツ Josefine=ヨゼフィーネ Achim=アヒム Erwin=エルヴィン Wilfried=ヴィルフリート Wolf=ヴォルフ Wilma=ヴィルマ Sina=ジーナ Xaver=クサヴァー Jasper=ヤスパー Marcel=マルセル Oliver=オリヴァー`,
  en: `
Emma=エマ Olivia=オリヴィア Ava=エイヴァ Isabella=イザベラ Sophia=ソフィア Charlotte=シャーロット Mia=ミア Amelia=アメリア Harper=ハーパー Evelyn=イヴリン Abigail=アビゲイル
Emily=エミリー Elizabeth=エリザベス Ella=エラ Grace=グレース Chloe=クロエ Victoria=ヴィクトリア Lily=リリー Hannah=ハンナ Zoe=ゾーイ Lucy=ルーシー Alice=アリス Ruby=ルビー
Rose=ローズ Daisy=デイジー Jessica=ジェシカ Sarah=サラ Sara=サラ Rachel=レイチェル Rebecca=レベッカ Laura=ローラ Amy=エイミー Kate=ケイト Katherine=キャサリン Catherine=キャサリン
Jennifer=ジェニファー Megan=ミーガン Michelle=ミシェル Nicole=ニコール Samantha=サマンサ Stephanie=ステファニー Ashley=アシュリー Amanda=アマンダ Melissa=メリッサ Lauren=ローレン
Molly=モリー Holly=ホリー Mary=メアリー Margaret=マーガレット Nancy=ナンシー Susan=スーザン Linda=リンダ Karen=カレン Lisa=リサ Betty=ベティ Helen=ヘレン Sandra=サンドラ
Donna=ドナ Carol=キャロル Ruth=ルース Sharon=シャロン Julia=ジュリア Julie=ジュリー Joan=ジョーン Judith=ジュディス Jane=ジェーン Anne=アン Ann=アン Annie=アニー Diana=ダイアナ
Eleanor=エレノア Madison=マディソン Natalie=ナタリー Penelope=ペネロペ Phoebe=フィービー Scarlett=スカーレット Violet=ヴァイオレット Audrey=オードリー Claire=クレア Stella=ステラ
Bella=ベラ Brooke=ブルック Paige=ペイジ Heather=ヘザー Erin=エリン Kelly=ケリー Tracy=トレイシー Wendy=ウェンディ Vivian=ヴィヴィアン Iris=アイリス Ivy=アイヴィー Hazel=ヘイゼル
Jasmine=ジャスミン Kayla=ケイラ Tiffany=ティファニー Gwen=グウェン Fiona=フィオナ Georgia=ジョージア Gemma=ジェマ Freya=フレイヤ Martha=マーサ Matilda=マチルダ Maya=マヤ
Naomi=ナオミ Pamela=パメラ Patricia=パトリシア Sophie=ソフィー Sofia=ソフィア Theresa=テレサ Teresa=テレサ Valerie=ヴァレリー Veronica=ヴェロニカ Virginia=ヴァージニア Anna=アンナ Maria=マリア
Christina=クリスティーナ Christine=クリスティーン Danielle=ダニエル Eve=イヴ Eva=エヴァ Faith=フェイス Hope=ホープ Joy=ジョイ Leah=リア Lena=レナ Lola=ローラ Nora=ノーラ Rosie=ロージー Alexandra=アレクサンドラ Alexa=アレクサ Kim=キム Kimberly=キンバリー Jenny=ジェニー Katie=ケイティ Maggie=マギー Poppy=ポピー Willow=ウィロウ
James=ジェームズ John=ジョン Robert=ロバート Michael=マイケル William=ウィリアム David=デイヴィッド Richard=リチャード Joseph=ジョセフ Thomas=トーマス Charles=チャールズ
Christopher=クリストファー Daniel=ダニエル Matthew=マシュー Anthony=アンソニー Mark=マーク Steven=スティーヴン Stephen=スティーヴン Paul=ポール Andrew=アンドリュー Joshua=ジョシュア
Kevin=ケヴィン Brian=ブライアン George=ジョージ Edward=エドワード Jason=ジェイソン Jacob=ジェイコブ Nicholas=ニコラス Eric=エリック Jonathan=ジョナサン Justin=ジャスティン
Scott=スコット Benjamin=ベンジャミン Samuel=サミュエル Frank=フランク Alexander=アレクサンダー Patrick=パトリック Jack=ジャック Henry=ヘンリー Peter=ピーター Adam=アダム
Nathan=ネイサン Harry=ハリー Oliver=オリヴァー Oscar=オスカー Leo=レオ Luke=ルーク Max=マックス Ryan=ライアン Sam=サム Simon=サイモン Toby=トビー Tom=トム Tim=ティム Ben=ベン
Alex=アレックス Chris=クリス Nick=ニック Mike=マイク Dan=ダン Will=ウィル Kyle=カイル Dylan=ディラン Ethan=イーサン Noah=ノア Liam=リアム Logan=ローガン Lucas=ルーカス Mason=メイソン Martin=マーティン Philip=フィリップ
Aaron=アーロン Ada=エイダ Addison=アディソン Adrian=エイドリアン Agatha=アガサ Aidan=エイダン Aiden=エイデン Alan=アラン Alana=アラナ Albert=アルバート Alexis=アレクシス Alfie=アルフィー Alfred=アルフレッド Alison=アリソン Allan=アラン Allen=アレン Allison=アリソン Alyssa=アリッサ
Andy=アンディ Angela=アンジェラ Angelina=アンジェリーナ Angie=アンジー Angus=アンガス Antonia=アントニア April=エイプリル Archie=アーチー Aria=アリア Arnold=アーノルド Arthur=アーサー Austin=オースティン Autumn=オータム Barney=バーニー Barry=バリー Beatrice=ベアトリス Becky=ベッキー Bernadette=バーナデット Beth=ベス Bethany=ベサニー Beverly=ビヴァリー
Bill=ビル Billy=ビリー Blake=ブレイク Bob=ボブ Bobby=ボビー Bonnie=ボニー Brad=ブラッド Bradley=ブラッドリー Brandon=ブランドン Brenda=ブレンダ Brent=ブレント Brett=ブレット Brianna=ブリアンナ Bridget=ブリジット Brittany=ブリタニー Bruce=ブルース Bryan=ブライアン Bryce=ブライス Caleb=ケイレブ Cameron=キャメロン Camilla=カミラ
Candice=キャンディス Cara=カーラ Carla=カーラ Caroline=キャロライン Carolyn=キャロリン Carrie=キャリー Carter=カーター Cassandra=カサンドラ Cathy=キャシー Cecilia=セシリア Celeste=セレステ Celia=シーリア Chad=チャド Charlie=チャーリー Cheryl=シェリル Ciara=シアラ Cindy=シンディ Clara=クララ Clark=クラーク Clifford=クリフォード Clint=クリント Clive=クライヴ
Cole=コール Colin=コリン Connor=コナー Constance=コンスタンス Cooper=クーパー Courtney=コートニー Craig=クレイグ Crystal=クリスタル Curtis=カーティス Cynthia=シンシア Damon=デイモン Daphne=ダフネ Darren=ダレン Dave=デイヴ Dawn=ドーン Dean=ディーン Debbie=デビー Deborah=デボラ Declan=デクラン Delilah=デライラ Denise=デニース Dennis=デニス Derek=デレク
Diane=ダイアン Dominic=ドミニク Don=ドン Donald=ドナルド Doris=ドリス Dorothy=ドロシー Douglas=ダグラス Duncan=ダンカン Dwight=ドワイト Earl=アール Ed=エド Eddie=エディ Edith=イーディス Edwin=エドウィン Eileen=アイリーン Elaine=エレイン Eliza=イライザ Ellie=エリー Elliot=エリオット Elliott=エリオット Elsie=エルシー Emmeline=エメリン Ernest=アーネスト
Esme=エズミー Esther=エスター Evan=エヴァン Evie=イーヴィー Faye=フェイ Felicity=フェリシティ Finley=フィンリー Florence=フローレンス Francis=フランシス Fred=フレッド Freddie=フレディ Gail=ゲイル Gareth=ガレス Garrett=ギャレット Gary=ゲイリー Gavin=ギャヴィン Geoffrey=ジェフリー Gerald=ジェラルド Geraldine=ジェラルディン Gertrude=ガートルード Gilbert=ギルバート
Gillian=ジリアン Gina=ジーナ Glen=グレン Glenn=グレン Gloria=グロリア Gordon=ゴードン Graham=グレアム Grant=グラント Greg=グレッグ Gregory=グレゴリー Hailey=ヘイリー Haley=ヘイリー Harold=ハロルド Harriet=ハリエット Harrison=ハリソン Harvey=ハーヴィー Hilary=ヒラリー Hillary=ヒラリー Howard=ハワード Hugh=ヒュー Hugo=ヒューゴ Hunter=ハンター Ian=イアン Iain=イアン
Imogen=イモージェン Irene=アイリーン Isaac=アイザック Isabel=イザベル Isla=アイラ Jackie=ジャッキー Jacqueline=ジャクリーン Jade=ジェイド Jake=ジェイク Janet=ジャネット Janice=ジャニス Jeff=ジェフ Jeffrey=ジェフリー Jeremy=ジェレミー Jerry=ジェリー Jesse=ジェシー Jill=ジル Jim=ジム Jimmy=ジミー Joanna=ジョアンナ Jocelyn=ジョスリン Joe=ジョー Joel=ジョエル
Johnny=ジョニー Jordan=ジョーダン Josh=ジョシュ Jude=ジュード Kathleen=キャスリーン Kathryn=キャスリン Kathy=キャシー Keira=キーラ Keith=キース Kelsey=ケルシー Ken=ケン Kendra=ケンドラ Kenneth=ケネス Kenny=ケニー Kristen=クリステン Knox=ノックス Kylie=カイリー Lance=ランス Larry=ラリー Lawrence=ローレンス Lee=リー Leonard=レナード Leslie=レスリー Lindsay=リンジー Lindsey=リンジー
Lloyd=ロイド Lois=ロイス Lorraine=ロレイン Louie=ルーイ Luna=ルナ Lydia=リディア Mabel=メイベル Mackenzie=マッケンジー Mckenzie=マッケンジー Maisie=メイジー Malcolm=マルコム Mandy=マンディ Marcus=マーカス Marilyn=マリリン Marjorie=マージョリー Marvin=マーヴィン Matt=マット Maureen=モーリーン Maurice=モーリス Mercy=マーシー Meredith=メレディス Mildred=ミルドレッド Miles=マイルズ Millie=ミリー
Miranda=ミランダ Mitchell=ミッチェル Mollie=モリー Muriel=ミュリエル Myra=マイラ Nathaniel=ナサニエル Neil=ニール Niamh=ニーヴ Nicolas=ニコラス Nigel=ナイジェル Norma=ノーマ Norman=ノーマン Olive=オリーヴ Owen=オーウェン Parker=パーカー Peggy=ペギー Penny=ペニー Percy=パーシー Perry=ペリー Phil=フィル Phillip=フィリップ Piper=パイパー Preston=プレストン
Quentin=クエンティン Quincy=クインシー Quinn=クイン Ralph=ラルフ Ray=レイ Raymond=レイモンド Reginald=レジナルド Reuben=ルーベン Rhonda=ロンダ Rhys=リース Riley=ライリー Rita=リタ Rob=ロブ Roberta=ロバータ Robin=ロビン Rodney=ロドニー Roger=ロジャー Rory=ローリー Ross=ロス Rowan=ローワン Roxanne=ロクサーヌ Rupert=ルパート Russell=ラッセル
Sabrina=サブリナ Sadie=セイディー Saoirse=シアーシャ Savannah=サヴァンナ Sean=ショーン Seth=セス Shane=シェーン Shannon=シャノン Shaun=ショーン Shawn=ショーン Sheila=シーラ Shirley=シャーリー Sienna=シエナ Sierra=シエラ Siobhan=シボーン Skye=スカイ Sonia=ソニア Spencer=スペンサー Stacey=ステイシー Stacy=ステイシー Stanley=スタンリー Steve=スティーヴ
Stewart=スチュワート Stuart=スチュアート Summer=サマー Suzie=スージー Sydney=シドニー Sylvia=シルヴィア Tabitha=タビサ Tammy=タミー Tara=タラ Ted=テッド Teddy=テディ Terence=テレンス Terrence=テレンス Terry=テリー Tess=テス Tessa=テッサ Theodore=セオドア Timothy=ティモシー Todd=トッド Tony=トニー Travis=トラヴィス Trevor=トレヴァー Trisha=トリシャ
Tristan=トリスタン Tyler=タイラー Vera=ヴェラ Vicky=ヴィッキー Victor=ヴィクター Vincent=ヴィンセント Vivienne=ヴィヴィアン Walter=ウォルター Warren=ウォーレン Wayne=ウェイン Wesley=ウェズリー Whitney=ホイットニー Willa=ウィラ Wren=レン Wyatt=ワイアット Xavier=ゼイヴィア Yolanda=ヨランダ Yvette=イヴェット Zachary=ザカリー Zack=ザック Zara=ザラ Zelda=ゼルダ
Doug=ダグ Zach=ザック Chelsea=チェルシー Amber=アンバー June=ジューン Joyce=ジョイス Chase=チェイス Morgan=モーガン Taylor=テイラー Skylar=スカイラー Callum=カラム Lewis=ルイス Eugene=ユージーン Cat=キャット Jo=ジョー Lou=ルー Gus=ガス Joey=ジョーイ Ty=タイ`,
  fr: `
Marie=マリー Camille=カミーユ Léa=レア Manon=マノン Chloé=クロエ Emma=エマ Inès=イネス Sarah=サラ Louise=ルイーズ Jade=ジャド Juliette=ジュリエット Alice=アリス Lina=リナ
Zoé=ゾエ Julie=ジュリー Lucie=リュシー Pauline=ポーリーヌ Margaux=マルゴー Margot=マルゴ Marion=マリオン Mathilde=マティルド Claire=クレール Charlotte=シャルロット Élise=エリーズ Elise=エリーズ
Élodie=エロディー Aurélie=オーレリー Céline=セリーヌ Sophie=ソフィー Nathalie=ナタリー Isabelle=イザベル Catherine=カトリーヌ Hélène=エレーヌ Anaïs=アナイス Amélie=アメリー
Océane=オセアーヌ Émilie=エミリー Véronique=ヴェロニク Valérie=ヴァレリー Brigitte=ブリジット Françoise=フランソワーズ Geneviève=ジュヌヴィエーヴ Jeanne=ジャンヌ Simone=シモーヌ
Sylvie=シルヴィー Virginie=ヴィルジニー Colette=コレット Odette=オデット Delphine=デルフィーヌ Noémie=ノエミ Gaëlle=ガエル Joséphine=ジョゼフィーヌ Clémence=クレマンス Clémentine=クレマンティーヌ
Éloïse=エロイーズ Fleur=フルール Adèle=アデル Agathe=アガット Agnès=アニエス Nicole=ニコル Michelle=ミシェル Danielle=ダニエル Corinne=コリンヌ Martine=マルティーヌ
Pierre=ピエール Jean=ジャン Louis=ルイ Nicolas=ニコラ Antoine=アントワーヌ Julien=ジュリアン Alexandre=アレクサンドル François=フランソワ Philippe=フィリップ Michel=ミシェル
Olivier=オリヴィエ Guillaume=ギヨーム Hugo=ユゴー Jules=ジュール Gabriel=ガブリエル Luc=リュック Marc=マルク Mathieu=マチュー Maxime=マキシム Sébastien=セバスチャン
Vincent=ヴァンサン Théo=テオ Étienne=エティエンヌ Benoît=ブノワ Christophe=クリストフ Laurent=ローラン Henri=アンリ Jacques=ジャック Clément=クレマン Émile=エミール Rémi=レミ Yves=イヴ
Chantal=シャンタル Charles=シャルル Cécile=セシル Denise=ドゥニーズ Florence=フロランス Irène=イレーヌ Jacqueline=ジャクリーヌ Lola=ローラ Lucas=リュカ Noé=ノエ Raphaël=ラファエル Solène=ソレーヌ Théa=テア Valentin=ヴァランタン Yann=ヤン`,
  es: `
María=マリア Carmen=カルメン Lucía=ルシア Sofía=ソフィア Isabel=イサベル Ana=アナ Laura=ラウラ Marta=マルタ Elena=エレナ Cristina=クリスティナ Paula=パウラ Sara=サラ Pilar=ピラール
Dolores=ドロレス Mercedes=メルセデス Rosa=ロサ Alba=アルバ Carla=カルラ Valeria=バレリア Valentina=バレンティナ Camila=カミラ Daniela=ダニエラ Gabriela=ガブリエラ Natalia=ナタリア
Beatriz=ベアトリス Irene=イレーネ Inés=イネス Raquel=ラケル Rocío=ロシオ Verónica=ベロニカ Ximena=ヒメナ Jimena=ヒメナ Esperanza=エスペランサ Guadalupe=グアダルーペ Alejandra=アレハンドラ
Catalina=カタリナ Fernanda=フェルナンダ Mariana=マリアナ Penélope=ペネロペ Itzel=イツェル Montserrat=モンセラート
José=ホセ Juan=フアン Antonio=アントニオ Francisco=フランシスコ Manuel=マヌエル Carlos=カルロス Javier=ハビエル Miguel=ミゲル Pedro=ペドロ Luis=ルイス Alejandro=アレハンドロ
Diego=ディエゴ Pablo=パブロ Jorge=ホルヘ Sergio=セルヒオ Fernando=フェルナンド Alberto=アルベルト Andrés=アンドレス Álvaro=アルバロ Rafael=ラファエル Raúl=ラウル Jesús=ヘスス
Joaquín=ホアキン Enrique=エンリケ Ricardo=リカルド Eduardo=エドゥアルド Santiago=サンティアゴ Mateo=マテオ`,
  it: `
Giulia=ジュリア Sofia=ソフィア Martina=マルティーナ Chiara=キアラ Francesca=フランチェスカ Alessia=アレッシア Sara=サラ Elisa=エリーザ Giorgia=ジョルジャ Elena=エレナ Valentina=ヴァレンティーナ
Federica=フェデリカ Alice=アリーチェ Anna=アンナ Beatrice=ベアトリーチェ Bianca=ビアンカ Camilla=カミッラ Caterina=カテリーナ Claudia=クラウディア Cristina=クリスティーナ
Eleonora=エレオノーラ Gaia=ガイア Ginevra=ジネーヴラ Giovanna=ジョヴァンナ Greta=グレタ Ilaria=イラリア Isabella=イザベッラ Laura=ラウラ Lucia=ルチア Ludovica=ルドヴィカ
Margherita=マルゲリータ Maria=マリア Marta=マルタ Matilde=マティルデ Michela=ミケーラ Monica=モニカ Paola=パオラ Roberta=ロベルタ Serena=セレーナ Silvia=シルヴィア Simona=シモーナ
Stefania=ステファニア Teresa=テレーザ Valeria=ヴァレリア Vittoria=ヴィットリア Viola=ヴィオラ Rosa=ローザ Raffaella=ラッファエッラ Arianna=アリアンナ Aurora=アウローラ
Marco=マルコ Luca=ルカ Alessandro=アレッサンドロ Francesco=フランチェスコ Matteo=マッテオ Lorenzo=ロレンツォ Davide=ダヴィデ Giovanni=ジョヴァンニ Giuseppe=ジュゼッペ Paolo=パオロ
Roberto=ロベルト Stefano=ステファノ Federico=フェデリコ Riccardo=リッカルド Pietro=ピエトロ Mario=マリオ Luigi=ルイージ Fabio=ファビオ Massimo=マッシモ Enrico=エンリコ Leonardo=レオナルド Michele=ミケーレ`,
  // Ukrainian and Russian, Vietnamese, Hungarian, the North, and names from further away
  other: `
Oksana=オクサナ Olena=オレナ Iryna=イリーナ Irina=イリーナ Kateryna=カテリーナ Ekaterina=エカテリーナ Yulia=ユリア Yuliia=ユリア Daria=ダリア Dariia=ダリア Anastasia=アナスタシア Anastasiia=アナスタシア
Svitlana=スヴィトラーナ Svetlana=スヴェトラーナ Mariia=マリア Sofiia=ソフィア Viktoriia=ヴィクトリア Alina=アリーナ Valeriia=ヴァレリア Polina=ポリーナ Tetiana=テチャーナ Yana=ヤナ
Ksenia=クセニア Olesia=オレーシャ Nadia=ナディア Liudmyla=リュドミラ Larysa=ラリーサ Anhelina=アンヘリーナ Margarita=マルガリータ Evgenia=エヴゲーニヤ Marina=マリーナ Vera=ヴェーラ Vlada=ヴラダ
Milana=ミラーナ Solomiia=ソロミヤ Khrystyna=フリスティーナ Zlata=ズラータ Masha=マーシャ Dasha=ダーシャ Sasha=サーシャ Katya=カーチャ Natasha=ナターシャ Tanya=ターニャ Anya=アーニャ
Oleksandr=オレクサンドル Dmytro=ドミトロ Andriy=アンドリー Serhiy=セルヒー Yuriy=ユーリー Bohdan=ボフダン Taras=タラス Mykola=ミコラ Dmitry=ドミトリー Sergey=セルゲイ
Linh=リン Mai=マイ Trang=チャン Thảo=タオ Hương=フオン Lan=ラン Anh=アイン Ngọc=ゴック Phương=フオン Thu=トゥー Hà=ハー Hoa=ホア Huyền=フエン Nga=ガー Yến=イエン Hằng=ハン Hiền=ヒエン
Loan=ロアン Minh=ミン Quỳnh=クイン Thanh=タイン Tuyết=トゥエット Vân=ヴァン Vy=ヴィー Tuấn=トゥアン Nam=ナム Hùng=フン Dũng=ズン Long=ロン Sơn=ソン
Eszter=エステル Zsófia=ジョーフィア Katalin=カタリン Ágnes=アーグネシュ Réka=レーカ Dóra=ドーラ Tímea=ティーメア Judit=ユディット Orsolya=オルショヤ Dorottya=ドロッチャ László=ラースロー Gábor=ガーボル Zoltán=ゾルターン
Astrid=アストリッド Linnea=リネア Elsa=エルサ Signe=シグネ Liv=リーヴ Sanna=サンナ Aino=アイノ Björk=ビョーク Sigrid=シグリッド Solveig=ソルヴェイグ Freja=フレイヤ Saga=サーガ Lars=ラース Magnus=マグヌス Erik=エリック Nils=ニルス
Aisha=アイシャ Fatima=ファティマ Leila=レイラ Layla=ライラ Yasmin=ヤスミン Amina=アミナ Zahra=ザフラ Noor=ヌール Nour=ヌール Mariam=マリアム Salma=サルマ Priya=プリヤ Ananya=アナンヤ Mei=メイ Ling=リン Omar=オマル Ali=アリ
Elif=エリフ Zeynep=ゼイネプ Ayşe=アイシェ Emine=エミネ Deniz=デニズ Eleni=エレニ Ioana=ヨアナ Andreea=アンドレーア Mihaela=ミハエラ Elena=エレナ Milica=ミリツァ Jelena=イェレナ Ivana=イヴァナ Snežana=スネジャナ
Ana=アナ Maja=マヤ Tina=ティナ Nika=ニカ Lara=ララ Luka=ルカ Mateja=マテヤ Beatriz=ベアトリス João=ジョアン Inês=イネス Leonor=レオノール
Ánh=アイン Ân=アン Bảo=バオ Bích=ビック Bình=ビン Cẩm=カム Châu=チャウ Chi=チー Cường=クオン Đan=ダン Đăng=ダン Đạt=ダット Diễm=ジエム Diệu=ジウ Dung=ズン Đức=ドゥック Dương=ズオン Duyên=ズエン Giang=ザン Hải=ハイ Hân=ハン Hạnh=ハイン Hào=ハオ Hậu=ハウ Hiếu=ヒエウ Hòa=ホア Hoài=ホアイ Hoàng=ホアン Hồng=ホン Hưng=フン Huy=フイ
Khánh=カイン Khoa=コア Kiên=キエン Kiều=キエウ Lâm=ラム Lệ=レ Liên=リエン Lợi=ロイ Ly=リー My=ミー Mỹ=ミー Ngân=ンガン Nghĩa=ギア Nguyễn=グエン Nguyên=グエン Nguyệt=グエット Nhã=ニャー Nhật=ニャット Nhi=ニー Như=ニュー Nhung=ニュン Oanh=オアイン Phong=フォン Phúc=フック Phượng=フオン Quân=クアン Quang=クアン Quế=クエ Quyên=クエン
Sen=セン Sương=スオン Tài=タイ Tâm=タム Tân=タン Thái=タイ Thắng=タン Thành=タイン Thi=ティ Thị=ティ Thiên=ティエン Thịnh=ティン Thoa=トア Thơ=トー Thư=トゥー Thuận=トゥアン Thương=トゥオン Thủy=トゥイ Thúy=トゥイ Tiên=ティエン Tiến=ティエン Tín=ティン Toàn=トアン Trà=チャー Trâm=チャム Trân=チャン Trí=チー Trinh=チン Trúc=チュック Trung=チュン Tú=トゥー Tường=トゥオン
Ái=アイ Cúc=クック Đại=ダイ Đào=ダオ Điệp=ディエップ Diệp=ジエップ Đình=ディン Đoan=ドアン Đông=ドン Giao=ザオ Hội=ホイ Huệ=フエ Huỳnh=フイン Khang=カン Khôi=コイ Khuê=クエ Lộc=ロック Luân=ルアン Lương=ルオン Mạnh=マイン Mơ=モー Mộng=モン Nhàn=ニャン Nhân=ニャン Nương=ヌオン
Phát=ファット Phú=フー Phước=フオック Quốc=クオック Quý=クイ Quyền=クエン Sáng=サン Sang=サン Thắm=タム Thiện=ティエン Thơm=トム Thông=トン Thục=トゥック Triệu=チエウ Trọng=チョン Trường=チュオン Tùng=トゥン Tuyền=トゥエン Văn=ヴァン Vĩnh=ヴィン Vương=ヴオン Xuyến=スエン
Uyên=ウエン Vi=ヴィー Việt=ヴィエット Vinh=ヴィン Vũ=ヴー Xuân=スアン Ý=イー Freya=フレイヤ Søren=セーレン Bjørn=ビョルン Jørgen=ヨルゲン
Kenji=ケンジ Koji=コウジ Eiji=エイジ Yuji=ユウジ Joji=ジョージ Jun=ジュン Junko=ジュンコ Jiro=ジロウ Ichiro=イチロウ Chika=チカ Chie=チエ Chihiro=チヒロ Michiko=ミチコ Kachi=カチ Tsubasa=ツバサ Natsuki=ナツキ Mitsuki=ミツキ Tetsuya=テツヤ Atsushi=アツシ Yoko=ヨウコ Kyoko=キョウコ Ryo=リョウ Sho=ショウ Yuto=ユウト
Xiao=シャオ Li=リー Mohammed=モハメド Mohamed=モハメド Muhammad=ムハンマド Ahmed=アフメド`,
};

const lower = (s: string): string => s.normalize('NFC').toLocaleLowerCase('cs');
const bare = (s: string): string => lower(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss');

interface Entry {
  name: string;
  kana: string;
  lang: NameLang;
}

let cache: { exact: Map<string, Entry[]>; loose: Map<string, Entry[]>; all: Entry[] } | undefined;
function tables(): NonNullable<typeof cache> {
  if (cache) return cache;
  const exact = new Map<string, Entry[]>();
  const loose = new Map<string, Entry[]>();
  const all: Entry[] = [];
  const put = (m: Map<string, Entry[]>, k: string, e: Entry): void => {
    const l = m.get(k);
    if (l) l.push(e);
    else m.set(k, [e]);
  };
  for (const lang of NAME_LANGS) {
    for (const pair of TABLE[lang].trim().split(/\s+/)) {
      const i = pair.indexOf('=');
      const e: Entry = { name: pair.slice(0, i), kana: pair.slice(i + 1), lang };
      all.push(e);
      put(exact, lower(e.name), e);
      put(loose, bare(e.name), e);
    }
  }
  cache = { exact, loose, all };
  return cache;
}

/** Every curated name. For tests and for the giver's page. */
export function knownNames(): readonly { name: string; kana: string; lang: NameLang }[] {
  return tables().all;
}

// ───────────────────────── Sound rules for names that are not in the table

/** consonant sound → its kana with a, i, u, e, o, and alone */
const SOUND: Readonly<Record<string, readonly [string, string, string, string, string, string]>> = {
  '': ['ア', 'イ', 'ウ', 'エ', 'オ', ''],
  k: ['カ', 'キ', 'ク', 'ケ', 'コ', 'ク'],
  g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ', 'グ'],
  s: ['サ', 'シ', 'ス', 'セ', 'ソ', 'ス'],
  z: ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ', 'ズ'],
  S: ['シャ', 'シ', 'シュ', 'シェ', 'ショ', 'シュ'],
  Z: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ', 'ジュ'],
  C: ['チャ', 'チ', 'チュ', 'チェ', 'チョ', 'チ'],
  J: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ', 'ジ'],
  c: ['ツァ', 'ツィ', 'ツ', 'ツェ', 'ツォ', 'ツ'],
  t: ['タ', 'ティ', 'トゥ', 'テ', 'ト', 'ト'],
  d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド', 'ド'],
  n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ', 'ン'],
  N: ['ニャ', 'ニ', 'ニュ', 'ニェ', 'ニョ', 'ニ'],
  h: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ', 'フ'],
  f: ['ファ', 'フィ', 'フ', 'フェ', 'フォ', 'フ'],
  v: ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ', 'ヴ'],
  b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ', 'ブ'],
  p: ['パ', 'ピ', 'プ', 'ペ', 'ポ', 'プ'],
  m: ['マ', 'ミ', 'ム', 'メ', 'モ', 'ム'],
  y: ['ヤ', 'イ', 'ユ', 'イェ', 'ヨ', 'イ'],
  r: ['ラ', 'リ', 'ル', 'レ', 'ロ', 'ル'],
  w: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ', 'ウ'],
  L: ['リャ', 'リ', 'リュ', 'リェ', 'リョ', 'リ'],
};
const VOWELS = 'aiueo';

/** Sound string (consonants above, vowels, ':' long, 'q' = ッ) → katakana. ü is written "yu" after a consonant. */
function soundsToKana(s: string): string {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i] ?? '';
    if (c === ':') {
      out += 'ー';
      i++;
      continue;
    }
    if (c === 'q') {
      out += 'ッ';
      i++;
      continue;
    }
    const vi = VOWELS.indexOf(c);
    if (vi >= 0) {
      out += SOUND['']?.[vi] ?? '';
      i++;
      continue;
    }
    const row = SOUND[c];
    if (!row) {
      i++;
      continue;
    }
    const next = s[i + 1] ?? '';
    // consonant + y + vowel: ビャ, リュ …
    if (next === 'y' && 'kgnhbpmr'.includes(c) && 'auo'.includes(s[i + 2] ?? '-')) {
      out += row[1] + ({ a: 'ャ', u: 'ュ', o: 'ョ' }[s[i + 2] ?? ''] ?? '');
      i += 3;
      continue;
    }
    const ni = VOWELS.indexOf(next);
    if (next !== '' && ni >= 0) {
      out += row[ni];
      i += 2;
      continue;
    }
    if (c === 'm' && 'pb'.includes(next || '-')) out += 'ン';
    else out += row[5];
    i++;
  }
  return out.replace(/ーー+/g, 'ー').replace(/ッッ+/g, 'ッ');
}

type Rule = readonly [RegExp, string];
const run = (s: string, rules: readonly Rule[]): string => rules.reduce((t, [r, to]) => t.replace(r, to), s);

const LONG: readonly Rule[] = [[/á/g, 'a:'], [/é/g, 'e:'], [/[íý]/g, 'i:'], [/ó/g, 'o:'], [/[úů]/g, 'u:']];
const DOUBLED: readonly Rule[] = [[/nn/g, 'nn'], [/ll/g, 'l'], [/rr/g, 'r'], [/mm/g, 'nm'], [/([sStkpfcCd])\1/g, 'q$1']];

/** Rules turn spelling into the sound string. Capital letters are sounds, so everything starts in lower case. */
const RULES: Readonly<Record<NameLang, (n: string) => string>> = {
  cs: (n) =>
    run(n, [
      [/x/g, 'ks'], [/qu/g, 'kv'], [/w/g, 'v'], [/sch/g, 'S'], [/ch/g, 'H'],
      [/dě/g, 'Je'], [/tě/g, 'Ce'], [/ně/g, 'Ne'], [/mě/g, 'mNe'], [/ě/g, 'ie'],
      [/ty(?=[aeiouáéíóúů])/g, 'C'], [/dy(?=[aeiouáéíóúů])/g, 'J'], [/ny(?=[aeiouáéíóúů])/g, 'N'],
      [/([ptkf])ř/g, '$1S'], [/ř$/g, 'S'], [/ř/g, 'Z'],
      [/č/g, 'C'], [/š/g, 'S'], [/ž(?=[kptsc]|$)/g, 'S'], [/ž/g, 'Z'], [/ň(?=[kc]|$)/g, 'n'], [/ň/g, 'N'], [/ť/g, 'C'], [/ď/g, 'J'], [/ľ/g, 'L'], [/[ĺŕ]/g, 'r'],
      [/z(?=[kptc])/g, 's'], [/d(?=[kptsc]|$)/g, 't'], [/v(?=[kptsScC]|$)/g, 'f'],
      [/j/g, 'y'], [/y(?![aeiouáéíóúůý])/g, 'i'], [/ä/g, 'e'], [/ô/g, 'uo'], [/ö/g, 'e'], [/ü/g, 'yu'], [/ph/g, 'f'], [/th/g, 't'],
      ...LONG, [/mm/g, 'm'], ...DOUBLED, [/l/g, 'r'], [/H/g, 'h'],
    ]),
  sk: (n) => RULES.cs(n.replace(/d(?=e)/g, 'ď').replace(/t(?=e[^sr])/g, 't')),
  pl: (n) =>
    run(n, [
      [/szcz/g, 'SC'], [/sz/g, 'S'], [/cz/g, 'C'], [/drz/g, 'J'], [/([pktc])rz/g, '$1S'], [/rz$/g, 'S'], [/rz/g, 'Z'], [/dż/g, 'J'], [/dź/g, 'J'], [/ch/g, 'h'], [/ż(?=[kptc]|$)/g, 'S'], [/ż/g, 'Z'],
      [/cj(?=[aeou])/g, 'Qi'], [/si([aeou])/g, 'S$1'], [/ci([aeou])/g, 'C$1'], [/ci/g, 'Ci'], [/zi([aeou])/g, 'Z$1'], [/ni([aeou])/g, 'N$1'], [/ś/g, 'S'], [/ć/g, 'C'], [/ź/g, 'Z'], [/ń/g, 'n'], [/Q/g, 'c'],
      [/ł/g, 'W'], [/w(?=[kptsc]|$)/g, 'f'], [/w/g, 'v'], [/W/g, 'w'], [/ó/g, 'u'], [/ą/g, 'on'], [/ę/g, 'en'], [/d$/g, 't'], [/j/g, 'Y'], [/y$/g, 'i:'], [/y/g, 'i'], [/Y/g, 'y'],
      [/mm/g, 'm'], ...DOUBLED, [/l/g, 'r'],
    ]),
  de: (n) =>
    run(n, [
      [/^ch(?=a)/g, 'S'], [/^ch/g, 'k'], [/^st/g, 'St'], [/^sp/g, 'Sp'], [/tsch/g, 'C'], [/sch/g, 'S'], [/chs/g, 'ks'], [/ich(?=[ae])/g, 'ihy'], [/([eiäöür])ch/g, '$1hi'], [/ch/g, 'h'], [/ck/g, 'qk'],
      [/c(?=[^eiy])/g, 'k'], [/tz/g, 'qc'], [/th/g, 't'], [/ph/g, 'f'], [/qu/g, 'kv'], [/nn$/g, 'n'], [/tt$/g, 'qt'], [/mm/g, 'm'],
      [/ß/g, 's'], [/x(?=[aeiou])/g, 'ks'], [/x/g, 'qks'], [/(^|[aeiouäöü])s(?=[aeiouäöü])/g, '$1Q'], [/z/g, 'c'], [/Q/g, 'z'], [/^v(?=o)/g, 'f'], [/w/g, 'v'], [/d$/g, 't'],
      [/ei|ai|ey|ay/g, 'aI'], [/ie(?=[^aeiou]|$)/g, 'i:'], [/eu|äu/g, 'oI'], [/([aeiou])h(?=[^aeiouy]|$)/g, '$1'], [/er$/g, 'a:'], [/ar$/g, 'a:'],
      [/nj/g, 'N'], [/tj/g, 'C'], [/lj/g, 'L'], [/jü/g, 'yu'], [/j/g, 'y'], [/y$/g, 'i:'], [/y(?![aeiou])/g, 'i'],
      [/([^aeiouäöü:])([aeiouäöü])(?!k)([^aeiouäöü:q])([ae])$/g, '$1$2:$3$4'], [/I/g, 'i'],
      [/ä/g, 'e'], [/ö/g, 'e'], [/ü/g, 'yu'], ...LONG, ...DOUBLED, [/l/g, 'r'],
    ]),
  es: (n) =>
    run(n, [
      [/ll/g, 'y'], [/ñ/g, 'N'], [/qu/g, 'k'], [/gu(?=[eiéí])/g, 'G'], [/ch/g, 'C'], [/tz/g, 'c'], [/c(?=[eiéí])/g, 's'], [/c/g, 'k'], [/z/g, 's'], [/h/g, ''], [/j/g, 'h'], [/g(?=[eiéí])/g, 'h'], [/G/g, 'g'],
      [/v/g, 'b'], [/x/g, 'h'], [/y$/g, 'i'], [/ar$/g, 'a:r'], [/á/g, 'a'], [/é/g, 'e'], [/í/g, 'i'], [/ó/g, 'o'], [/[úü]/g, 'u'], [/rr/g, 'r'], [/nn/g, 'nn'], [/l/g, 'r'],
    ]),
  it: (n) =>
    run(n, [
      [/cch(?=[ei])/g, 'qK'], [/ch(?=[ei])/g, 'K'], [/gh(?=[ei])/g, 'G'], [/gli(?=[aeou])/g, 'L'], [/gn/g, 'N'], [/sci(?=[aou])/g, 'S'], [/sc(?=[ei])/g, 'S'],
      [/cci(?=[aou])/g, 'qC'], [/cc(?=[ei])/g, 'qC'], [/ggi(?=[aou])/g, 'qJ'], [/gg(?=[ei])/g, 'qJ'], [/ci(?=[aou])/g, 'C'], [/c(?=[ei])/g, 'C'], [/gi(?=[aou])/g, 'J'], [/g(?=[ei])/g, 'J'], [/G/g, 'g'],
      [/cc|ck/g, 'qK'], [/c/g, 'K'], [/K/g, 'k'], [/zz/g, 'qc'], [/z/g, 'c'], [/ll/g, 'qr'], [/qu/g, 'ku'], [/([aeiou])s(?=[aeiou])/g, '$1z'], [/h/g, ''],
      [/(in|en|ez|iz|or|el|on|oz)([aeo])$/g, '$1$2'], [/([aeio])([nzrl])([ae])$/g, '$1:$2$3'], [/(a:ra|i:ra|o:la|i:la)$/g, '$1'],
      [/[àá]/g, 'a'], [/[èé]/g, 'e'], [/[ìí]/g, 'i'], [/[òó]/g, 'o'], [/[ùú]/g, 'u'], [/mm/g, 'nm'], ...DOUBLED, [/l/g, 'r'],
    ]),
  fr: (n) =>
    run(n, [
      [/ean/g, 'an'], [/eau|aux?$|au/g, 'o:'], [/oi/g, 'owa'], [/ou/g, 'V'], [/eu|œu/g, 'V:'], [/ph/g, 'f'], [/ch(?=[rl])/g, 'k'], [/ch/g, 'S'], [/gn/g, 'N'], [/qu/g, 'k'], [/gu(?=[eiéèêy])/g, 'G'],
      [/ç/g, 'Q'], [/c(?=[eiéèêy])/g, 'Q'], [/c/g, 'k'], [/g(?=[eiéèêy])/g, 'Z'], [/G/g, 'g'], [/j/g, 'Z'], [/th/g, 't'], [/h/g, ''], [/^u/g, 'yU'],
      [/ille/g, 'i:yV'], [/([aeiouéèêyV])se$/g, '$1:z'], [/([aeiouéèêyV])ne$/g, '$1:nV'], [/nne$/g, 'nnV'],
      [/(en|an|em|am|in|ain|ein|un)(?=[^aeiouéèêyV:n]|$)/g, 'an'], [/([aeio]n)[tdsgk]$/g, '$1'], [/ette?$/g, 'eqt'], [/([^aeiouéèê])es?$/g, '$1'], [/([aeiou])s(?=[aeiouéèê])/g, '$1z'],
      [/([aeiouéèê])[tdsxp]$/g, '$1'], [/ie$/g, 'i:'], [/er$/g, 'e'], [/u/g, 'yu'], [/^yyu/g, 'yu'], [/([ZSCJ])yu/g, '$1u'], [/yU/g, 'yu'], [/V/g, 'u'], [/Q/g, 's'],
      [/[éèêë]/g, 'e'], [/[àâ]/g, 'a'], [/[îï]/g, 'i'], [/ô/g, 'o:'], [/[ûù]/g, 'u'], [/y(?![aeiou])/g, 'i'], [/mm/g, 'm'], ...DOUBLED, [/x/g, 'kis'], [/l/g, 'r'],
    ]),
  other: (n) => RULES.cs(n.replace(/kh/g, 'ch').replace(/sh/g, 'š').replace(/y([aeiou])/g, 'j$1').replace(/đ/g, 'd')),
  en: (n) =>
    run(n, [
      [/([bcdfgklmnprstvz])\1/g, '$1'], [/igh/g, 'ai'], [/ph/g, 'f'], [/sh/g, 'S'], [/tch/g, 'qC'], [/ch(?=[rl])/g, 'k'], [/ch/g, 'C'], [/th/g, 's'], [/wh/g, 'w'], [/qu/g, 'kw'], [/x$/g, 'qks'], [/x/g, 'ks'],
      [/ey$/g, 'i:'], [/ay$/g, 'ei'], [/ah$/g, 'a'], [/^([^aeiou]+)[iy]an/g, '$1aIan'], [/ce$/g, 'se'], [/ge$/g, 'Je'], [/se$/g, 'ze'],
      [/ee|ea/g, 'i:'], [/oo/g, 'u:'], [/[ae][iy]/g, 'eI'], [/ow|oa/g, 'o:'], [/ou/g, 'au'], [/aw|au/g, 'o:'], [/ew/g, 'yu:'],
      [/a([^aeiouy:q])e$/g, 'eI$1'], [/i([^aeiouy:q])e$/g, 'aI$1'], [/o([^aeiouy:q])e$/g, 'o:$1'], [/u([^aeiouy:q])e$/g, 'u:$1'], [/([^aeiou])e$/g, '$1'],
      [/a([bcdfgklmnpstvz])(?=(?:y|ie|on|en|or|er|us)$)/g, 'eI$1'], [/o([bcdfgklmnpstvz])(?=(?:y|ie|an|a)$)/g, 'o:$1'],
      [/([^aeiou])(?:y|ie)$/g, '$1i:'], [/(?:er|or|ar)$/g, 'a:'], [/ar(?=[^aeiouy])/g, 'a:'], [/(?:er|ir|ur)(?=[^aeiouy])/g, 'a:'], [/or(?=[^aeiouy])/g, 'o:'],
      [/ick?$/g, 'iqk'], [/ck/g, 'qk'], [/et$/g, 'eqt'], [/ip$/g, 'iqp'], [/id$/g, 'iqd'],
      [/c(?=[eiy])/g, 's'], [/c/g, 'k'], [/j/g, 'J'], [/g(?=[ei])/g, 'J'], [/y(?![aeiou])/g, 'i'], [/h(?![aeiou])/g, ''], [/I/g, 'i'], ...LONG, [/l/g, 'r'],
    ]),
};

/** Letters that give a language away. */
function guessLang(name: string): NameLang {
  if (/[ěščřžůťďňý]/.test(name)) return 'cs';
  if (/[ľĺŕäô]/.test(name) && !/[öü]/.test(name)) return 'sk';
  if (/[ąćęłńśźż]|sz|cz|rz/.test(name)) return 'pl';
  if (/[öüß]|sch/.test(name)) return 'de';
  if (/ñ/.test(name)) return 'es';
  if (/[èêëàâçîïûùœ]/.test(name)) return 'fr';
  if (/^gi|cc|gg|zz|gli|chi/.test(name)) return 'it';
  if (/sh|th|ee|oo|ck|w|y$|^c[aloru]/.test(name)) return 'en'; // no Czech name begins with ca, co, cl, cr, cu: Corinna is コリンナ, not ツォリンナ
  return 'cs';
}

/** Letters that no rule knows, as the nearest one that all of them know: Åsa is no サ. */
const NEAR: Readonly<Record<string, string>> = { å: 'o', æ: 'e', ø: 'o', đ: 'ď', ð: 'd', þ: 't', ı: 'i', ş: 'š', ğ: '', ő: 'o', ű: 'u', ā: 'á', ē: 'é', ī: 'í', ō: 'ó', ū: 'ú', ă: 'a', ț: 'c', ș: 'š', ų: 'u', ķ: 'k', ģ: 'g', ņ: 'ň', ļ: 'l' };

/** Rules only, no table. nameReadings() is what you normally want. */
export function nameByRules(name: string, lang: NameLang): string {
  return soundsToKana(RULES[lang](lower(name).replace(/[åæøđðþışğőűāēīōūățșųķģņļ]/g, (c) => NEAR[c] ?? c)));
}

export interface NameReading {
  kana: string;
  romaji: string;
  /** given = typed by the giver · table = customary spelling · rules = worked out from the letters */
  source: 'given' | 'table' | 'rules';
  lang?: NameLang;
}

const clean = (s: string): string => s.trim().replace(/[\u2019'’`.]/g, '').replace(/\s+/g, ' ');

/** Kana typed by the giver, as katakana, or undefined when it is not kana. Allows ・ and spaces between names. */
export function kanaOverride(text: string | undefined): string | undefined {
  if (text === undefined) return undefined;
  const t = toKata(text.trim().replace(/[\s=＝]+/g, '・'));
  if (t === '') return undefined;
  for (const c of t) if (!isKata(c) && !isHira(c) && c !== 'ー' && c !== '・') return undefined;
  return t;
}

function readingsOfOne(part: string): NameReading[] {
  const { exact, loose } = tables();
  const seen = new Set<string>();
  const out: NameReading[] = [];
  const add = (kana: string, source: 'table' | 'rules', lang: NameLang): void => {
    if (kana === '' || seen.has(kana)) return;
    seen.add(kana);
    out.push({ kana, romaji: toRomaji(kana), source, lang });
  };
  for (const e of exact.get(lower(part)) ?? []) add(e.kana, 'table', e.lang);
  // typed without its accents (Klara for Klára), or with accents this table lacks
  for (const e of loose.get(bare(part)) ?? []) add(e.kana, 'table', e.lang);
  const g = guessLang(lower(part));
  add(nameByRules(part, g), 'rules', g);
  return out;
}

/** All plausible katakana spellings, best first. Two names (Anna Marie, Jean-Luc) are joined with ・. */
export function nameReadings(name: string, opts: { lang?: NameLang; override?: string } = {}): NameReading[] {
  const given = kanaOverride(opts.override) ?? kanaOverride(name);
  if (given !== undefined) return [{ kana: given, romaji: toRomaji(given), source: 'given' }];
  const parts = clean(name).split(/[\s-]+/).filter((x) => x !== '');
  const each = parts.map((q) => {
    const r = readingsOfOne(q);
    if (opts.lang === undefined) return r;
    const want = opts.lang;
    const first = r.filter((x) => x.lang === want && x.source === 'table');
    const rules = nameByRules(q, want);
    const ruled: NameReading = { kana: rules, romaji: toRomaji(rules), source: 'rules', lang: want };
    return [...first, ...(first.length === 0 ? [ruled] : []), ...r.filter((x) => !first.includes(x))];
  });
  const first = each[0];
  if (!first) return [];
  if (each.length === 1) return first;
  const best = each.map((r) => r[0]).filter((r): r is NameReading => r !== undefined);
  const kana = best.map((b) => b.kana).join('・');
  return [{ kana, romaji: best.map((b) => b.romaji).join(' '), source: best.every((b) => b.source === 'table') ? 'table' : 'rules' }];
}

/** The one to use. '' when there is nothing to read. */
export function toKatakana(name: string, opts: { lang?: NameLang; override?: string } = {}): string {
  return nameReadings(name, opts)[0]?.kana ?? '';
}

// ───────────────────────── Which loanwords teach this name?

export interface Cover {
  word: Loanword;
  /** the signs of the name that occur in this word */
  signs: readonly string[];
}

/**
 * The smallest set of loanwords in which every katakana of `text` occurs at least `times` times (in different words).
 * Prefers words that click at once, and words from the Christmas market. Deterministic.
 * times = 2 gives every sign two situations, which is what the hanging puzzles need.
 */
export function coverWords(text: string, times: 1 | 2 = 1, pool: readonly Loanword[] = LOANWORDS): Cover[] {
  const signs = katakanaIn(toKata(text));
  const reachable = signs.filter((s) => pool.some((w) => w.kata.includes(s)));
  const need = reachable.map((s) => Math.min(times, pool.filter((w) => w.kata.includes(s)).length));
  const has = (w: Loanword): number[] => reachable.map((s) => (w.kata.includes(s) ? 1 : 0));
  const usable = pool.map((w) => ({ w, has: has(w) })).filter((u) => u.has.some((x) => x > 0));
  const price = (w: Loanword): number => 100 + (w.ease - 1) * 25 - (w.tags.includes('market') ? 12 : 0) + w.kata.length;

  // Shortest path over "how often is each sign covered so far". States are packed in base times + 1.
  const base = times + 1;
  const goal = need.reduce((acc, n, i) => acc + n * base ** i, 0);
  const best = new Map<number, { cost: number; from: number; word: number }>([[0, { cost: 0, from: -1, word: -1 }]]);
  if (reachable.length <= (times === 1 ? 12 : 9)) {
    usable.forEach((u, wi) => {
      // each word may be used once: walk a snapshot of the states known before this word
      for (const [state, info] of [...best]) {
        let next = 0;
        for (let i = 0; i < need.length; i++) {
          const have = Math.floor(state / base ** i) % base;
          next += Math.min(need[i] ?? 0, have + (u.has[i] ?? 0)) * base ** i;
        }
        const cost = info.cost + price(u.w);
        const old = best.get(next);
        if (next !== state && (!old || cost < old.cost)) best.set(next, { cost, from: state, word: wi });
      }
    });
    const picked: number[] = [];
    for (let s = goal; s > 0; ) {
      const b = best.get(s);
      if (!b || b.word < 0) break;
      picked.push(b.word);
      s = b.from;
    }
    if (new Set(picked).size === picked.length && covers(picked)) return finish(picked);
  }
  return finish(greedy());

  function covers(ids: readonly number[]): boolean {
    return need.every((n, i) => ids.reduce((a, id) => a + (usable[id]?.has[i] ?? 0), 0) >= n);
  }
  function greedy(): number[] {
    const left = [...need];
    const ids: number[] = [];
    while (left.some((n) => n > 0)) {
      let bi = -1;
      let bv = -1;
      usable.forEach((u, i) => {
        if (ids.includes(i)) return;
        const gain = u.has.reduce((a, h, k) => a + (h > 0 && (left[k] ?? 0) > 0 ? 1 : 0), 0);
        const v = gain / price(u.w);
        if (gain > 0 && v > bv) {
          bv = v;
          bi = i;
        }
      });
      if (bi < 0) break;
      ids.push(bi);
      usable[bi]?.has.forEach((h, k) => {
        if (h > 0 && (left[k] ?? 0) > 0) left[k] = (left[k] ?? 0) - 1;
      });
    }
    // drop what later picks made superfluous
    for (const id of [...ids]) {
      const rest = ids.filter((x) => x !== id);
      if (covers(rest)) ids.splice(ids.indexOf(id), 1);
    }
    return ids;
  }
  function finish(ids: readonly number[]): Cover[] {
    return ids
      .map((id) => usable[id]?.w)
      .filter((w): w is Loanword => w !== undefined)
      .map((word) => ({ word, signs: reachable.filter((s) => word.kata.includes(s)) }))
      .sort((a, b) => a.word.ease - b.word.ease || b.signs.length - a.signs.length);
  }
}
