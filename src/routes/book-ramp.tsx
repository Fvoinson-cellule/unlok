import { createFileRoute } from "@tanstack/react-router";
import { canonicalHead, bookCatalogStructuredData } from "@/lib/seo";
import { validateExtraitSearch } from "@/lib/extrait-video.schema";
import { Button } from "@/components/ui/button";
import { SalesExperience, SalesPrice, SalesSavings, SalesOffer, SalesBuy, SalesReceipt, SalesExcerpt } from "@/components/book-sales-ui";
import logo from "@/assets/vente-logo.png.asset.json";
import sheets from "@/assets/vente-maquette_ramp.jpg.asset.json";
import phone from "@/assets/vente-telephone_ramp_gpt.jpg.asset.json";
export const Route = createFileRoute("/book-ramp")({
 staticData: { sitemap: true },
 validateSearch: validateExtraitSearch,
 head: () => ({
  links: canonicalHead("/book-ramp").links,
  scripts: [{ type: "application/ld+json", children: JSON.stringify(bookCatalogStructuredData()) }],
  meta: [...canonicalHead("/book-ramp").meta,
   { title: "Book RAMP · 40 exercices d’échauffement · Unlok" },
   { name: "description", content: "40 exercices d’échauffement RAMP, des fiches PDF prêtes à l’emploi et un extrait défensif gratuit." },
   { property: "og:title", content: "Book RAMP · 40 exercices d’échauffement · Unlok" },
   { property: "og:description", content: "40 exercices d’échauffement RAMP, des fiches PDF prêtes à l’emploi et un extrait défensif gratuit." },
   { property: "og:type", content: "website" },
   { name: "twitter:card", content: "summary_large_image" }]
 }),
 component: BookSalesPage,
});
function BookSalesPage() {
 return <SalesExperience book="ramp" search={Route.useSearch()}><div className="sales-s0">

<section className="sec sales-s1">
<div className="in">
<div className="sales-s2">
<div className="sales-s3">
<img className="sales-s4" alt="Logo Unlok" src={logo.url} loading="eager" />
<span className="k sales-s5">{"Unlok basket"}</span>
</div>
<Button asChild variant="ghost"><a className="btn btn-line-d sales-s6" href="#prix">{"Voir les prix"}</a></Button>
</div>
<div className="sales-s7">
<div className="k sales-s8">{"Le Pack RAMP"}</div>
<h1 className="h sales-s9 sales-reveal"><span className="sales-s10">{"40 exercices"}</span>{" d’échauffement prêts à l’emploi"}</h1>
<p className="sales-s11">{"Ton échauffement RAMP prêt à l’emploi : des fiches tirées de mes séances, à sortir avant ton entraînement."}</p>
<div className="sales-s12">
<Button asChild variant="ghost"><a className="btn btn-or" href="#prix">{"Acheter le Pack RAMP, "}<SalesPrice /></a></Button>
<Button asChild variant="ghost"><a className="btn btn-line-d" href="#extrait">{"Voir l’extrait gratuit"}</a></Button>
</div>
</div>
<img className="sales-s13 sales-reveal sales-photo" alt="Trois fiches du Pack RAMP : Rondo et Flag, Degomball avec son sch\u00e9ma, Touche Basse et Pompe Pompe" src={sheets.url} loading="eager" />
</div>
</section>

<section className="sec sales-s14">
<div className="in">
<div className="k sales-s15">{"Le principe"}</div>
<h2 className="h sales-s16 sales-reveal">{"RAMP : quatre lettres, quatre temps"}</h2>
<p className="sales-s59">{"Un échauffement construit en quatre étapes, avec 10 exercices pour chaque lettre."}</p>
<div className="sales-s17">
<div className="sales-s60 sales-reveal">
<div className="h sales-s61">{"R"}</div>
<h3 className="h sales-s62">{"Élever"}</h3>
<p className="sales-s21">{"Faire monter la température, le rythme cardiaque et la vitesse de circulation. On passe de l’état de repos à un état d’activité, avec des jeux ou des déplacements."}</p>
</div>
<div className="sales-s60 sales-reveal">
<div className="h sales-s61">{"A"}</div>
<h3 className="h sales-s62">{"Activer"}</h3>
<p className="sales-s21">{"Réveiller les muscles qui vont travailler pendant la séance : fessiers, gainage, épaules, cuisses. On cherche des muscles allumés, pas fatigués."}</p>
</div>
<div className="sales-s60 sales-reveal">
<div className="h sales-s61">{"M"}</div>
<h3 className="h sales-s62">{"Mobiliser"}</h3>
<p className="sales-s21">{"Rendre de l’amplitude aux articulations utiles au basket : hanches, chevilles, épaules. On bouge large, avec contrôle."}</p>
</div>
<div className="sales-s60 sales-reveal">
<div className="h sales-s61">{"P"}</div>
<h3 className="h sales-s62">{"Préparer au jeu"}</h3>
<p className="sales-s21">{"Monter en intensité avec des gestes proches du jeu : départs, duels, transitions. On arrive prêt à jouer vite et fort."}</p>
</div>
</div>
<div className="sales-s63">
<div className="k sales-s26">{"L’avantage de RAMP"}</div>
<h3 className="h sales-s9">{"Chacun "}<span className="sales-s10">{"assemble"}</span>{" son échauffement comme il faut"}</h3>
<p className="sales-s64">{"Un exercice par lettre, dans l’ordre R, A, M, P. Ça fait entre 12 et 20 minutes, selon les durées choisies."}</p>
<div className="sales-s65">
<div className="mix">
<div className="h sales-s66">{"R"}</div>
<div className="sales-s67" aria-hidden="true">
<div className="sq"></div><div className="sq"></div><div className="sq on"></div><div className="sq"></div><div className="sq"></div>
<div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div>
</div>
<p className="sales-s68">{"10 exercices, tu en choisis 1"}</p>
</div>
<div className="mix">
<div className="h sales-s66">{"A"}</div>
<div className="sales-s67" aria-hidden="true">
<div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div>
<div className="sq"></div><div className="sq on"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div>
</div>
<p className="sales-s68">{"10 exercices, tu en choisis 1"}</p>
</div>
<div className="mix">
<div className="h sales-s66">{"M"}</div>
<div className="sales-s67" aria-hidden="true">
<div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq on"></div>
<div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div>
</div>
<p className="sales-s68">{"10 exercices, tu en choisis 1"}</p>
</div>
<div className="mix">
<div className="h sales-s66">{"P"}</div>
<div className="sales-s67" aria-hidden="true">
<div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq"></div>
<div className="sq"></div><div className="sq"></div><div className="sq"></div><div className="sq on"></div><div className="sq"></div>
</div>
<p className="sales-s68">{"10 exercices, tu en choisis 1"}</p>
</div>
</div>
<div className="sales-s69 sales-reveal">
<div className="sales-s70" aria-hidden="true">
<div className="h sales-s71">{"R"}</div>
<div className="h sales-s71">{"A"}</div>
<div className="h sales-s71">{"M"}</div>
<div className="h sales-s71">{"P"}</div>
</div>
<div className="h sales-s72">{"= Ton échauffement"}</div>
</div>
</div>
</div>
</section>

<section className="sec sales-s25">
<div className="in">
<div className="k sales-s26">{"Un échauffement complet"}</div>
<h2 className="h sales-s73 sales-reveal">{"Pour préparer une séance défensive"}</h2>
<p className="sales-s27">{"Le book te donne l’échauffement complet, présenté par thème de séance. Un exercice par lettre, qui forment un ensemble."}</p>
<div className="sales-s17">
<div className="sales-s74 sales-reveal">
<div className="h sales-s29">{"R"}</div>
<div className="h sales-s75">{"Loup Ballon"}</div>
</div>
<div className="sales-s74 sales-reveal">
<div className="h sales-s29">{"A"}</div>
<div className="h sales-s75">{"Touche Basse"}</div>
</div>
<div className="sales-s74 sales-reveal">
<div className="h sales-s29">{"M"}</div>
<div className="h sales-s75">{"Slide aux Plots"}</div>
</div>
<div className="sales-s74 sales-reveal">
<div className="h sales-s29">{"P"}</div>
<div className="h sales-s75">{"Chasseur et Chassé"}</div>
</div>
</div>
</div>
</section>

<section className="sec sales-s14">
<div className="in">
<div className="k sales-s15">{"Une fiche type"}</div>
<h2 className="h sales-s16 sales-reveal">{"L’anatomie d’une fiche Unlok"}</h2>
<div className="sales-s17">
<div className="sales-s76 sales-reveal">
<div className="h sales-s29">{"But"}</div>
<p className="sales-s77">{"Ce que l’exercice travaille, en une phrase."}</p>
</div>
<div className="sales-s76 sales-reveal">
<div className="h sales-s29">{"Durée, joueurs, matériel"}</div>
<p className="sales-s77">{"Tout ce qu’il faut préparer avant la séance."}</p>
</div>
<div className="sales-s76 sales-reveal">
<div className="h sales-s29">{"Consignes d’animation"}</div>
<p className="sales-s77">{"Comment lancer et animer l’exercice avec ton groupe."}</p>
</div>
<div className="sales-s76 sales-reveal">
<div className="h sales-s29">{"Évolutions"}</div>
<p className="sales-s77">{"Des variantes pour adapter l’exercice à ton groupe."}</p>
</div>
</div>
<p className="sales-s78">{"Des exercices ludiques, sans être enfantins."}</p>
</div>
</section>

<section className="sec sales-s14">
<div className="in sales-s31">
<div className="sales-s32">
<div className="k sales-s15">{"Sur le terrain"}</div>
<h2 className="h sales-s33 sales-reveal">{"L’outil que tu sors avant l’entraînement"}</h2>
<p className="sales-s34">{"Les fiches sont en PDF. Ouvre les sur ton téléphone au bord du terrain, ou imprime celles de la séance."}</p>
</div>
<div className="sales-s32">
<img className="sales-s35 sales-reveal sales-photo" alt="Une main tient un t\u00e9l\u00e9phone qui affiche la fiche Degomball du Pack RAMP dans un gymnase" src={phone.url} loading="lazy" />
</div>
</div>
</section>

<section className="sec sales-s25" id="extrait">
<div className="in sales-s36">
<div className="k sales-s26">{"Avant d’acheter"}</div>
<h2 className="h sales-s37 sales-reveal">{"Teste l’"}<span className="sales-s10">{"extrait"}</span>{" gratuit"}</h2>
<p className="sales-s38">{"L’échauffement défensif complet en PDF, avec les 4 exercices. Entre ton email pour y accéder."}</p>
<SalesExcerpt />
<p className="sales-s39">{"[À COMPLÉTER : mention de consentement aux emails et désinscription]"}</p>
</div>
</section>

<section className="sec sales-s14" id="prix">
<div className="in">
<div className="k sales-s15">{"Les prix"}</div>
<SalesReceipt /><SalesOffer /><h2 className="h sales-s37 sales-reveal">{"Choisis ta formule"}</h2>
<div className="sales-s40">
<div className="sales-s41">
<div className="k sales-s42">{"Pack RAMP"}</div>
<div className="h sales-s43"><SalesPrice detailed /></div>
<p className="sales-s44">{"40 exercices d’échauffement, 10 pour chaque lettre R, A, M, P."}</p>
<SalesBuy className="btn btn-or sales-s45">{"Acheter le Pack RAMP"}</SalesBuy>
</div>
<div className="sales-s46">
<span className="sales-s47">{"Le plus populaire"}</span>
<div className="k sales-s5">{"Pack RAMP + Book de Tir"}</div>
<div className="h sales-s43"><SalesPrice pack detailed /></div>
<p className="sales-s48">{"L’échauffement et le tir, les deux books. "}<SalesSavings />{" de moins qu’en les achetant séparément."}</p>
<SalesBuy pack className="btn btn-or sales-s45">{"Acheter le pack des 2 books"}</SalesBuy>
</div>
</div>
</div>
</section>

<section className="sec sales-s25">
<div className="in sales-s49">
<div className="k sales-s26">{"Questions"}</div>
<h2 className="h sales-s33 sales-reveal">{"Avant de te décider"}</h2>
<div className="sales-s50">
<div className="sales-s51 sales-reveal">
<h3 className="sales-s52">{"C’est quoi la méthode RAMP ?"}</h3>
<p className="sales-s53">{"Une méthode d’échauffement en quatre phases, décrite par Ian Jeffreys. On ne commence pas par des étirements : on monte progressivement vers l’intensité du jeu."}</p>
</div>
<div className="sales-s51 sales-reveal">
<h3 className="sales-s52">{"C’est pour quel niveau ?"}</h3>
<p className="sales-s53">{"[À COMPLÉTER : niveaux et catégories d’âge visés par le Pack RAMP]"}</p>
</div>
<div className="sales-s51 sales-reveal">
<h3 className="sales-s52">{"Dans quel format est le book ?"}</h3>
<p className="sales-s53">{"C’est un PDF que tu télécharges après l’achat. Tu le lis sur ton téléphone ou tu imprimes les fiches."}</p>
</div>
<div className="sales-s54 sales-reveal">
<h3 className="sales-s52">{"Puis je regarder avant d’acheter ?"}</h3>
<p className="sales-s53">{"Oui, avec l’extrait gratuit : un échauffement défensif complet en PDF."}</p>
</div>
</div>
</div>
</section>

<section className="sec sales-s55">
<div className="in sales-s36">
<h2 className="h sales-s56 sales-reveal">{"Ton prochain échauffement est prêt"}</h2>
<div className="sales-s57">
<Button asChild variant="ghost"><a className="btn btn-or" href="#prix">{"Acheter le Pack RAMP, "}<SalesPrice /></a></Button>
<Button asChild variant="ghost"><a className="btn btn-line-l" href="#extrait">{"Voir l’extrait gratuit"}</a></Button>
</div>
<p className="sales-s58">{"Unlok basket · unlok.basketball@gmail.com"}</p>
</div>
</section>
</div></SalesExperience>;
}
