import { createFileRoute } from "@tanstack/react-router";
import { canonicalHead, bookCatalogStructuredData } from "@/lib/seo";
import { validateExtraitSearch } from "@/lib/extrait-video.schema";
import { Button } from "@/components/ui/button";
import { SalesExperience, SalesPrice, SalesSavings, SalesOffer, SalesBuy, SalesReceipt, SalesExcerpt } from "@/components/book-sales-ui";
import logo from "@/assets/vente-logo.png.asset.json";
import sheets from "@/assets/vente-maquette.jpg.asset.json";
import phone from "@/assets/vente-telephone.jpg.asset.json";
export const Route = createFileRoute("/book-tir")({
 staticData: { sitemap: true },
 validateSearch: validateExtraitSearch,
 head: () => ({
  links: canonicalHead("/book-tir").links,
  scripts: [{ type: "application/ld+json", children: JSON.stringify(bookCatalogStructuredData()) }],
  meta: [...canonicalHead("/book-tir").meta,
   { title: "Book de Tir · 30 exercices basket · Unlok" },
   { name: "description", content: "30 exercices de tir, des fiches PDF prêtes à animer et un extrait gratuit pour tes entraînements." },
   { property: "og:title", content: "Book de Tir · 30 exercices basket · Unlok" },
   { property: "og:description", content: "30 exercices de tir, des fiches PDF prêtes à animer et un extrait gratuit pour tes entraînements." },
   { property: "og:type", content: "website" },
   { name: "twitter:card", content: "summary_large_image" }]
 }),
 component: BookSalesPage,
});
function BookSalesPage() {
 return <SalesExperience book="tir" search={Route.useSearch()}><div className="sales-s0">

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
<div className="k sales-s8">{"Le Book de Tir"}</div>
<h1 className="h sales-s9 sales-reveal"><span className="sales-s10">{"30 exercices"}</span>{" de tir pour tes entraînements"}</h1>
<p className="sales-s11">{"Des fiches prêtes à animer, tirées de mes séances. Pour tous les niveaux, jeunes et seniors."}</p>
<div className="sales-s12">
<Button asChild variant="ghost"><a className="btn btn-or" href="#prix">{"Acheter le Book de Tir, "}<SalesPrice /></a></Button>
<Button asChild variant="ghost"><a className="btn btn-line-d" href="#extrait">{"Voir l’extrait gratuit"}</a></Button>
</div>
</div>
<img className="sales-s13 sales-reveal sales-photo" alt="Trois fiches du Book de Tir : Contrat de Tir, Passeur Oppos\u00e9 et Fontaine de Tir" src={sheets.url} loading="eager" />
</div>
</section>

<section className="sec sales-s14">
<div className="in">
<div className="k sales-s15">{"Dans le book"}</div>
<h2 className="h sales-s16 sales-reveal">{"Trois catégories et une boîte à outils"}</h2>
<div className="sales-s17">
<div className="sales-s18 sales-reveal">
<div className="h sales-s19">{"1"}</div>
<h3 className="h sales-s20">{"Précision et rythme"}</h3>
<p className="sales-s21">{"Du tir seul ou à deux, avec ou sans défenseur, pour travailler la précision et le rythme."}</p>
</div>
<div className="sales-s18 sales-reveal">
<div className="h sales-s19">{"2"}</div>
<h3 className="h sales-s20">{"Tir sous opposition"}</h3>
<p className="sales-s21">{"Un défenseur, une décision à prendre. On tire sous pression."}</p>
</div>
<div className="sales-s18 sales-reveal">
<div className="h sales-s19">{"3"}</div>
<h3 className="h sales-s20">{"Tir en équipe et jeux"}</h3>
<p className="sales-s21">{"Des jeux de groupe où la pression vient du score et des coéquipiers."}</p>
</div>
</div>
<div className="sales-s22 sales-reveal">
<h3 className="h sales-s23">{"+ Une boîte à outils de 10 leviers"}</h3>
<p className="sales-s24">{"À ajouter à n’importe quel exercice pour le rendre plus facile ou plus dur."}</p>
</div>
</div>
</section>

<section className="sec sales-s25">
<div className="in">
<div className="k sales-s26">{"Une fiche type"}</div>
<h2 className="h sales-s16 sales-reveal">{"L’anatomie d’une fiche Unlok"}</h2>
<p className="sales-s27">{"Chaque exercice suit la même structure, pour que tu trouves ce qu’il te faut en quelques secondes."}</p>
<div className="sales-s17">
<div className="sales-s28 sales-reveal">
<div className="h sales-s29">{"But"}</div>
<p className="sales-s30">{"Ce que l’exercice travaille, en une phrase."}</p>
</div>
<div className="sales-s28 sales-reveal">
<div className="h sales-s29">{"Durée, joueurs, matériel"}</div>
<p className="sales-s30">{"Tout ce qu’il faut préparer avant la séance."}</p>
</div>
<div className="sales-s28 sales-reveal">
<div className="h sales-s29">{"Consignes d’animation"}</div>
<p className="sales-s30">{"Comment lancer et animer l’exercice avec ton groupe."}</p>
</div>
<div className="sales-s28 sales-reveal">
<div className="h sales-s29">{"Évolutions et schéma"}</div>
<p className="sales-s30">{"Des variantes pour adapter l’exercice, et un schéma quand il aide à comprendre."}</p>
</div>
</div>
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
<img className="sales-s35 sales-reveal sales-photo" alt="Un coach tient son t\u00e9l\u00e9phone avec la fiche Passeur Oppos\u00e9 ouverte dans un gymnase" src={phone.url} loading="lazy" />
</div>
</div>
</section>

<section className="sec sales-s25" id="extrait">
<div className="in sales-s36">
<div className="k sales-s26">{"Avant d’acheter"}</div>
<h2 className="h sales-s37 sales-reveal">{"Teste l’"}<span className="sales-s10">{"extrait"}</span>{" gratuit"}</h2>
<p className="sales-s38">{"3 exercices du book en PDF, pour les tester avant d’acheter. Entre ton email pour y accéder."}</p>
<SalesExcerpt />
<p className="sales-s39">{"[À COMPLÉTER : mention sur l’utilisation de l’email et la désinscription]"}</p>
</div>
</section>

<section className="sec sales-s14" id="prix">
<div className="in">
<div className="k sales-s15">{"Les prix"}</div>
<SalesReceipt /><SalesOffer /><h2 className="h sales-s37 sales-reveal">{"Choisis ta formule"}</h2>
<div className="sales-s40">
<div className="sales-s41">
<div className="k sales-s42">{"Book de Tir"}</div>
<div className="h sales-s43"><SalesPrice detailed /></div>
<p className="sales-s44">{"30 exercices de tir et la boîte à outils de 10 leviers."}</p>
<SalesBuy className="btn btn-or sales-s45">{"Acheter le Book de Tir"}</SalesBuy>
</div>
<div className="sales-s46">
<span className="sales-s47">{"Le plus populaire"}</span>
<div className="k sales-s5">{"Pack Ramp + Tir"}</div>
<div className="h sales-s43"><SalesPrice pack detailed /></div>
<p className="sales-s48">{"Les deux books : l’échauffement RAMP et le tir. "}<SalesSavings />{" de moins qu’en les achetant séparément."}</p>
<SalesBuy pack className="btn btn-or sales-s45">{"Acheter le pack"}</SalesBuy>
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
<h3 className="sales-s52">{"C’est pour quel niveau ?"}</h3>
<p className="sales-s53">{"Pour tous les niveaux, jeunes et seniors. Chaque exercice a des évolutions pour l’adapter à ton groupe."}</p>
</div>
<div className="sales-s51 sales-reveal">
<h3 className="sales-s52">{"Dans quel format est le book ?"}</h3>
<p className="sales-s53">{"C’est un PDF. Tu le lis sur ton téléphone ou ton ordinateur, ou tu imprimes les fiches dont tu as besoin."}</p>
</div>
<div className="sales-s51 sales-reveal">
<h3 className="sales-s52">{"Faut il du matériel particulier ?"}</h3>
<p className="sales-s53">{"Chaque fiche indique le matériel nécessaire : en général des ballons, des plots et un panier."}</p>
</div>
<div className="sales-s54 sales-reveal">
<h3 className="sales-s52">{"Puis je regarder avant d’acheter ?"}</h3>
<p className="sales-s53">{"Oui, avec l’extrait gratuit : 3 exercices du book en PDF."}</p>
</div>
</div>
</div>
</section>

<section className="sec sales-s55">
<div className="in sales-s36">
<h2 className="h sales-s56 sales-reveal">{"Prêt pour ta prochaine séance de tir ?"}</h2>
<div className="sales-s57">
<Button asChild variant="ghost"><a className="btn btn-or" href="#prix">{"Acheter le Book de Tir, "}<SalesPrice /></a></Button>
<Button asChild variant="ghost"><a className="btn btn-line-l" href="#extrait">{"Recevoir l’extrait gratuit"}</a></Button>
</div>
<p className="sales-s58">{"Unlok basket · unlok.basketball@gmail.com"}</p>
</div>
</section>
</div></SalesExperience>;
}
