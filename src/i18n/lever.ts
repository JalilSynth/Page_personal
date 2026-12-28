/**
 * Textos de la explicación interactiva de Lever (Proyectos). El español (México) es el original.
 * La simulación es ilustrativa; las cifras de LeverBench salen del README del repo (lever-causal-agent).
 */
import type { Lang } from './ui';
import { feature } from './features';

export interface LeverText {
  eyebrow: string;
  title: string;
  lead: string;
  legend: string;
  nodes: { C: string; T: string; Y: string; M: string; K: string };
  roles: { C: string; M: string; K: string };
  est: string;
  truth: string;
  err: string;
  verdict: { ok: string; none: string; mediator: string; collider: string };
  dag: string;
  note: string;
  bench: string;
  repo: string;
}

const es: LeverText = {
  eyebrow: 'Explora · Lever',
  title: '¿Con qué variables controlar?',
  lead: 'Lever decide qué columnas usar como controles antes de estimar un efecto. Elige tú en este mundo sintético, donde el efecto real del cupón sobre el gasto es 0.50.',
  legend: 'Controlar por',
  nodes: { C: 'Compras previas', T: 'Cupón', Y: 'Gasto', M: 'Visitas después', K: 'Dejó reseña' },
  roles: {
    C: 'confusor: causa el cupón y el gasto',
    M: 'mediador: parte del efecto pasa por aquí',
    K: 'colisionador: lo causan el cupón y el gasto',
  },
  est: 'Efecto estimado',
  truth: 'Real',
  err: 'Error',
  verdict: {
    ok: 'Correcto: controlar solo por el confusor recupera el efecto.',
    none: 'Sesgado: sin controles, el confusor infla el efecto.',
    mediator: 'Sesgado: controlar por el mediador borra la parte del efecto que pasa por él.',
    collider: 'Sesgado: controlar por un colisionador abre un camino falso entre cupón y gasto.',
  },
  dag: 'Diagrama causal: compras previas causa cupón y gasto; cupón causa visitas después, gasto y reseña; visitas después causa gasto; gasto causa reseña.',
  note: 'Simulación ilustrativa: 20,000 clientes sintéticos y regresión lineal. No son resultados de LeverBench.',
  bench: 'Medido en LeverBench (14 escenarios × 8,000 clientes): el planner de Lever se equivoca 0.099 en el efecto, contra 0.862 de ajustar por todas las columnas.',
  repo: 'Ver el repo',
};

const en: LeverText = {
  eyebrow: 'Explore · Lever',
  title: 'Which variables should you control for?',
  lead: 'Lever decides which columns to use as controls before estimating an effect. Try it yourself in this synthetic world, where the coupon’s true effect on spending is 0.50.',
  legend: 'Control for',
  nodes: { C: 'Past purchases', T: 'Coupon', Y: 'Spending', M: 'Visits after', K: 'Left a review' },
  roles: {
    C: 'confounder: causes both the coupon and spending',
    M: 'mediator: part of the effect flows through it',
    K: 'collider: caused by both the coupon and spending',
  },
  est: 'Estimated effect',
  truth: 'True',
  err: 'Error',
  verdict: {
    ok: 'Right: controlling for the confounder alone recovers the effect.',
    none: 'Biased: with no controls, the confounder inflates the effect.',
    mediator: 'Biased: controlling for the mediator erases the part of the effect that flows through it.',
    collider: 'Biased: controlling for a collider opens a false path between coupon and spending.',
  },
  dag: 'Causal diagram: past purchases cause coupon and spending; coupon causes visits after, spending and review; visits after cause spending; spending causes review.',
  note: 'Illustrative simulation: 20,000 synthetic customers and a linear regression. These are not LeverBench results.',
  bench: 'Measured on LeverBench (14 scenarios × 8,000 customers): Lever’s planner is off by 0.099 on the effect, versus 0.862 when adjusting for every column.',
  repo: 'See the repo',
};

const pt: LeverText = {
  eyebrow: 'Explore · Lever',
  title: 'Com quais variáveis controlar?',
  lead: 'O Lever decide quais colunas usar como controles antes de estimar um efeito. Escolha você neste mundo sintético, onde o efeito real do cupom sobre o gasto é 0,50.',
  legend: 'Controlar por',
  nodes: { C: 'Compras anteriores', T: 'Cupom', Y: 'Gasto', M: 'Visitas depois', K: 'Deixou avaliação' },
  roles: {
    C: 'confundidor: causa o cupom e o gasto',
    M: 'mediador: parte do efeito passa por aqui',
    K: 'colisor: causado pelo cupom e pelo gasto',
  },
  est: 'Efeito estimado',
  truth: 'Real',
  err: 'Erro',
  verdict: {
    ok: 'Correto: controlar só pelo confundidor recupera o efeito.',
    none: 'Viesado: sem controles, o confundidor infla o efeito.',
    mediator: 'Viesado: controlar pelo mediador apaga a parte do efeito que passa por ele.',
    collider: 'Viesado: controlar por um colisor abre um caminho falso entre cupom e gasto.',
  },
  dag: 'Diagrama causal: compras anteriores causam cupom e gasto; cupom causa visitas depois, gasto e avaliação; visitas depois causam gasto; gasto causa avaliação.',
  note: 'Simulação ilustrativa: 20.000 clientes sintéticos e regressão linear. Não são resultados do LeverBench.',
  bench: 'Medido no LeverBench (14 cenários × 8.000 clientes): o planner do Lever erra 0,099 no efeito, contra 0,862 ao ajustar por todas as colunas.',
  repo: 'Ver o repositório',
};

const fr: LeverText = {
  eyebrow: 'Explorer · Lever',
  title: 'Quelles variables contrôler ?',
  lead: 'Lever choisit les colonnes à utiliser comme contrôles avant d’estimer un effet. Choisissez vous-même dans ce monde synthétique, où l’effet réel du coupon sur les dépenses est de 0,50.',
  legend: 'Contrôler par',
  nodes: { C: 'Achats passés', T: 'Coupon', Y: 'Dépenses', M: 'Visites après', K: 'A laissé un avis' },
  roles: {
    C: 'facteur de confusion : cause le coupon et les dépenses',
    M: 'médiateur : une partie de l’effet passe par lui',
    K: 'collisionneur : causé par le coupon et les dépenses',
  },
  est: 'Effet estimé',
  truth: 'Réel',
  err: 'Erreur',
  verdict: {
    ok: 'Juste : contrôler seulement le facteur de confusion retrouve l’effet.',
    none: 'Biaisé : sans contrôle, le facteur de confusion gonfle l’effet.',
    mediator: 'Biaisé : contrôler le médiateur efface la part de l’effet qui passe par lui.',
    collider: 'Biaisé : contrôler un collisionneur ouvre un faux chemin entre coupon et dépenses.',
  },
  dag: 'Diagramme causal : les achats passés causent le coupon et les dépenses ; le coupon cause les visites après, les dépenses et l’avis ; les visites après causent les dépenses ; les dépenses causent l’avis.',
  note: 'Simulation illustrative : 20 000 clients synthétiques et une régression linéaire. Ce ne sont pas des résultats de LeverBench.',
  bench: 'Mesuré sur LeverBench (14 scénarios × 8 000 clients) : le planner de Lever se trompe de 0,099 sur l’effet, contre 0,862 en ajustant sur toutes les colonnes.',
  repo: 'Voir le dépôt',
};

const de: LeverText = {
  eyebrow: 'Ausprobieren · Lever',
  title: 'Für welche Variablen kontrollieren?',
  lead: 'Lever entscheidet, welche Spalten als Kontrollen dienen, bevor ein Effekt geschätzt wird. Wählen Sie selbst in dieser synthetischen Welt, in der der wahre Effekt des Gutscheins auf die Ausgaben 0,50 beträgt.',
  legend: 'Kontrollieren für',
  nodes: { C: 'Frühere Käufe', T: 'Gutschein', Y: 'Ausgaben', M: 'Besuche danach', K: 'Bewertung' },
  roles: {
    C: 'Confounder: verursacht Gutschein und Ausgaben',
    M: 'Mediator: ein Teil des Effekts läuft über ihn',
    K: 'Collider: verursacht von Gutschein und Ausgaben',
  },
  est: 'Geschätzter Effekt',
  truth: 'Wahr',
  err: 'Fehler',
  verdict: {
    ok: 'Richtig: Nur für den Confounder zu kontrollieren, trifft den Effekt.',
    none: 'Verzerrt: Ohne Kontrollen bläht der Confounder den Effekt auf.',
    mediator: 'Verzerrt: Die Kontrolle für den Mediator löscht den Teil des Effekts, der über ihn läuft.',
    collider: 'Verzerrt: Die Kontrolle für einen Collider öffnet einen falschen Pfad zwischen Gutschein und Ausgaben.',
  },
  dag: 'Kausaldiagramm: Frühere Käufe verursachen Gutschein und Ausgaben; der Gutschein verursacht Besuche danach, Ausgaben und Bewertung; Besuche danach verursachen Ausgaben; Ausgaben verursachen die Bewertung.',
  note: 'Illustrative Simulation: 20.000 synthetische Kunden und eine lineare Regression. Das sind keine LeverBench-Ergebnisse.',
  bench: 'Gemessen auf LeverBench (14 Szenarien × 8.000 Kunden): Der Lever-Planner liegt beim Effekt um 0,099 daneben, gegenüber 0,862 bei Adjustierung für alle Spalten.',
  repo: 'Zum Repo',
};

export const leverText: Record<Lang, LeverText> = { es, en, pt, fr, de, ...feature('lever') };
