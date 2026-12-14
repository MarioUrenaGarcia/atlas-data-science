---
id: reglas-de-decision-aleatorizadas
titulo: Reglas de decisión aleatorizadas
titulo_en: Randomized decision rules
alias:
  - reglas mixtas
  - aleatorización de decisiones
  - conjunto de riesgo
modulo: 6
submodulo: '6.9'
orden: 6
nivel: avanzado
prerrequisitos:
  - estimador-minimax
  - admisibilidad
etiquetas:
  - teoría de la decisión
  - minimax
  - pruebas de hipótesis
  - conjunto de riesgo
resumen: >
  Una regla aleatorizada elige entre varias decisiones con probabilidades fijas. Su riesgo es la mezcla
  de los riesgos, el conjunto de riesgo se vuelve convexo y la regla minimax puede requerir aleatorizar.
formula: 'R(\theta, \delta_\lambda) = \lambda\,R(\theta, \delta_1) + (1 - \lambda)\,R(\theta, \delta_2)'
visualizacion:
  componente: DecisionRiskViz
  parametros:
    modo: aleatorizadas
    n: 10
    p0: 0.1
    p1: 0.3
    previa: 0.5
referencias:
  - clave: casella-berger
  - clave: degroot
publicado: true
---

## Intuición

Un comprador inspecciona 10 piezas de un lote y debe aceptarlo o rechazarlo. Un lote bueno tiene 10 % de piezas defectuosas y uno malo, 30 %. Las reglas razonables son del tipo "rechazar si hay al menos $c$ defectuosas"; cada una tiene dos riesgos: rechazar un lote bueno y aceptar uno malo. Con $c$ bajo se rechazan muchos lotes buenos; con $c$ alto se aceptan muchos malos. Como el número de defectuosas es un entero, solo hay 12 reglas posibles, y quizá ninguna equilibra bien los dos errores.

Si cuando salen exactamente 2 defectuosas se lanza una moneda para decidir, se obtiene una regla intermedia entre "rechazar con 2 o más" y "rechazar con 3 o más", con riesgos intermedios. Mezclando dos reglas con cualquier probabilidad se consigue cualquier punto del segmento que las une. Así el conjunto de riesgos alcanzables se rellena y se vuelve convexo, y el mejor equilibrio entre los dos errores, la regla minimax, suele estar justo en uno de esos segmentos.

## Definición

:::definicion[Regla aleatorizada y conjunto de riesgo]
Dadas reglas $\delta_1, \dots, \delta_k$, una **regla aleatorizada** $\delta_{\boldsymbol{\lambda}}$ usa $\delta_j$ con probabilidad $\lambda_j$ ($\lambda_j \ge 0$, $\sum_j \lambda_j = 1$), sorteada con independencia de los datos. Su riesgo es
$$
R(\theta, \delta_{\boldsymbol{\lambda}}) = \sum_{j=1}^{k} \lambda_j R(\theta, \delta_j).
$$
Con dos estados $\theta_0$, $\theta_1$, cada regla es un punto $(R(\theta_0, \delta), R(\theta_1, \delta))$ del plano, y el **conjunto de riesgo** de las reglas aleatorizadas es la envolvente convexa de los puntos de las reglas puras. Las reglas admisibles forman su frontera inferior izquierda; la minimax es el punto de esa frontera que corta la diagonal $R_0 = R_1$, y la regla de Bayes para la previa $(\pi_0, 1 - \pi_0)$ es donde la frontera toca la recta $\pi_0 R_0 + (1 - \pi_0) R_1 = \text{constante}$ más baja.
:::

:::nota[Qué significa cada símbolo]
- $\delta_j$: reglas puras; $\lambda_j$: probabilidad de usar $\delta_j$; $\boldsymbol{\lambda}$: vector de probabilidades; $k$: número de reglas.
- $\theta_0$, $\theta_1$: los dos estados (lote bueno, lote malo); $R_0$, $R_1$: riesgos bajo cada estado.
- $\pi_0$: probabilidad previa del estado $\theta_0$.
:::

## Cómo usar la visualización

Cada paso agrega una regla "rechazar si $X \ge c$" como punto: abscisa, probabilidad de rechazar un lote bueno; ordenada, de aceptar uno malo. Después se dibuja la frontera del conjunto de riesgo, formada por segmentos de reglas aleatorizadas, y al final aparecen la regla minimax (punto verde, sobre la diagonal) y la recta de la regla de Bayes para la previa elegida. Las lecturas comparan el mejor riesgo máximo con y sin aleatorizar.

Experimentos sugeridos:

1. Comprobar en las lecturas que la minimax aleatorizada tiene menor riesgo máximo que cualquier regla pura.
2. Mover la previa del lote bueno hacia 0.9: la recta de Bayes se inclina y toca la frontera en una regla que rechaza menos.
3. Subir el número de piezas a 30: los puntos se acercan a la esquina inferior izquierda y los dos errores pueden ser pequeños a la vez.

## Ejemplo

Con $n = 10$, $p_0 = 0.1$ y $p_1 = 0.3$, para las reglas "rechazar si $X \ge 2$" y "$X \ge 3$":

1. $X \ge 2$: rechazar un lote bueno, $P(X \ge 2 \mid 0.1) = 0.264$; aceptar uno malo, $P(X \le 1 \mid 0.3) = 0.149$. Riesgo máximo 0.264.
2. $X \ge 3$: $P(X \ge 3 \mid 0.1) = 0.070$ y $P(X \le 2 \mid 0.3) = 0.383$. Riesgo máximo 0.383.
3. La mezcla con probabilidad $\lambda$ para la primera tiene riesgos $0.070 + 0.194\lambda$ y $0.383 - 0.234\lambda$; se igualan en $\lambda = 0.313/0.428 = 0.731$.
4. Riesgo común: $0.070 + 0.194 \times 0.731 = 0.212$, menor que 0.264, el mejor riesgo máximo de una regla pura. En la práctica: rechazar con 3 o más defectuosas y, si salen exactamente 2, rechazar con probabilidad 0.731.

:::figura[La previa del lote bueno en 0.9: la recta de Bayes es casi vertical y toca la frontera en una regla que rara vez rechaza lotes buenos.]{componente="DecisionRiskViz"}
```yaml
modo: aleatorizadas
n: 10
p0: 0.1
p1: 0.3
previa: 0.9
```
:::

## Propiedades

- **Convexidad:** el conjunto de riesgo de las reglas aleatorizadas es convexo.
- **Minimax:** en problemas con datos discretos suele requerir aleatorizar entre dos reglas vecinas.
- **Bayes no necesita aleatorizar:** el mínimo de una función lineal sobre un conjunto convexo se alcanza en un vértice, que es una regla pura.
- **Lema de Neyman-Pearson:** la prueba más potente de tamaño exacto $\alpha$ con datos discretos aleatoriza en la frontera de la región de rechazo.
- **Pérdida convexa:** con pérdidas convexas (como la cuadrática) aleatorizar nunca ayuda, porque promediar las decisiones es al menos tan bueno como sortearlas.

:::figura[Treinta piezas inspeccionadas: las reglas se acercan a la esquina de riesgo cero y el riesgo minimax baja mucho respecto al de 10 piezas.]{componente="DecisionRiskViz"}
```yaml
modo: aleatorizadas
n: 30
p0: 0.1
p1: 0.3
previa: 0.5
```
:::

## Errores comunes

- **Pensar que aleatorizar es "decidir a la suerte" sin razón.** Es una forma de alcanzar riesgos intermedios que ninguna regla pura alcanza.
- **Aleatorizar con pérdida convexa.** Promediar las decisiones da menos riesgo que sortearlas.
- **Creer que la regla de Bayes requiere aleatorizar.** Siempre existe una regla de Bayes pura.

:::figura[Lotes más parecidos (8 % contra 15 % de defectos): todos los puntos quedan cerca de la diagonal opuesta y ninguna regla, pura o aleatorizada, logra errores pequeños con 10 piezas.]{componente="DecisionRiskViz"}
```yaml
modo: aleatorizadas
n: 10
p0: 0.08
p1: 0.15
previa: 0.5
```
:::

## Conexiones

Completa la teoría del [[estimador-minimax]] y de la [[admisibilidad]] con el conjunto de riesgo convexo. Aparece en el [[lema-de-neyman-pearson]] para datos discretos, donde los riesgos son los [[error-tipo-i-y-error-tipo-ii|errores de tipo I y II]].

## Formulario

:::formula[Riesgo de una regla aleatorizada]
$$
R(\theta, \delta_{\boldsymbol{\lambda}}) = \sum_{j=1}^{k} \lambda_j R(\theta, \delta_j)
$$

- $\lambda_j$: probabilidad de usar la regla pura $\delta_j$; $R$: riesgo.
:::

:::formula[Mezcla minimax entre dos reglas]
$$
\lambda^{*} = \frac{R_1(\delta_2) - R_0(\delta_2)}{\big(R_0(\delta_1) - R_0(\delta_2)\big) - \big(R_1(\delta_1) - R_1(\delta_2)\big)}
$$

- $R_0(\delta)$, $R_1(\delta)$: riesgos de $\delta$ en cada estado; $\lambda^{*}$: probabilidad de $\delta_1$ que iguala los dos riesgos.
:::

:::formula[Riesgo de Bayes en un problema de dos estados]
$$
r(\pi_0, \delta) = \pi_0 R_0(\delta) + (1 - \pi_0) R_1(\delta)
$$

- $\pi_0$: probabilidad previa del primer estado; las rectas de riesgo de Bayes constante tienen pendiente $-\pi_0/(1 - \pi_0)$.
:::

:::formula[Riesgos de la prueba por umbral]
$$
R_0(c) = P(X \ge c \mid p_0),\qquad R_1(c) = P(X \le c - 1 \mid p_1)
$$

- $c$: número mínimo de piezas defectuosas para rechazar; $X \sim \text{Bin}(n, p)$; $p_0$, $p_1$: tasas de defectos de lote bueno y malo.
:::
